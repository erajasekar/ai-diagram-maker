import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { FIELD_PATTERN_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { getDirectChildNodeIds } from '@/lib/diagram-edit-utils';
import { findNodeRange } from '@/lib/d2-document/line-scanner';
import type { IREdge } from '../types';
import type { MermaidIrGraph } from '../graph/build-mermaid-ir-graph';
import { escapeLabelForMermaid, escapeTitleForComment } from '../utils/escape-utils';
import { extractErdTitleComment } from '../utils/title-utils';
import { hashedMermaidIdFallback, leafId } from '../utils/id-utils';
import { stripOuterQuotes } from '../utils/string-utils';

function mapConstraintToErTags(constraint: string | undefined): string | undefined {
    if (!constraint) return undefined;
    const x = constraint.trim().toLowerCase().replace(/-/g, '_');
    if (x === 'primary_key') return 'PK';
    if (x === 'foreign_key') return 'FK';
    if (x === 'unique') return 'UK';
    return undefined;
}

function simplifyErDisplayType(raw: string): string {
    let t = stripOuterQuotes(raw).trim();
    if (/^enum\b/i.test(t)) return 'enum';
    t = t.replace(/\([^)]*\)/g, '').trim();
    const first = t.split(/\s+/)[0];
    return first || 'unknown';
}

function parseSqlTableColumnLine(line: string): { name: string; type: string; constraint?: string } | null {
    const m = line.match(FIELD_PATTERN_REGEX);
    if (!m) return null;
    const name = m[2].trim();
    if (['shape', 'label', 'icon'].includes(name)) return null;
    const typeRaw = m[4].trim();
    const inner = m[5]?.trim();
    let constraint: string | undefined;
    if (inner) {
        const c = inner.match(/constraint:\s*([\w-]+)/);
        if (c) constraint = c[1];
    }
    return { name, type: typeRaw, constraint };
}

function erEntityNameFromTableId(tableFullId: string): string {
    const leaf = leafId(tableFullId);
    return leaf.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
}

function sanitizeMermaidErEntityName(raw: string): string {
    const base = stripOuterQuotes(raw).trim();
    let s = base
        .replace(/[^a-zA-Z0-9_]/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+/, '')
        .replace(/_+$/, '')
        .toUpperCase();
    if (!s) s = hashedMermaidIdFallback(raw).toUpperCase();
    if (/^\d/.test(s)) s = `E_${s}`;
    return s;
}

function extractExplicitNodeLabelFromRange(srcLines: string[], range: { startLine: number; endLine: number }): string | null {
    let braceDepth = 0;
    let inMd = false;
    const md: string[] = [];

    for (let i = range.startLine; i <= range.endLine; i++) {
        const line = srcLines[i] ?? '';
        const trimmed = line.trim();

        const openBraces = (line.match(/\{/g) || []).length;
        const closeBraces = (line.match(/\}/g) || []).length;

        if (i === range.startLine) {
            braceDepth += openBraces - closeBraces;
            continue;
        }

        if (braceDepth === 1) {
            if (inMd) {
                if (trimmed === '|') {
                    const text = md.join(' ').replace(/\s+/g, ' ').trim();
                    return text || null;
                }
                if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith('//')) md.push(trimmed);
            } else {
                if (/^label:\s*\|\s*md\b/i.test(trimmed)) {
                    inMd = true;
                } else {
                    const m = trimmed.match(/^label:\s*(.+?)\s*$/);
                    if (m) {
                        const raw = m[1] ?? '';
                        const val = stripOuterQuotes(raw).trim();
                        return val || null;
                    }
                }
            }
        }

        braceDepth += openBraces - closeBraces;
        if (braceDepth <= 0) break;
    }

    return null;
}

function buildErEntityNameMap(d2Code: string, sqlTableRootFullIds: string[]): Map<string, string> {
    const byFull = new Map<string, string>();
    const srcLines = d2Code.split('\n');

    const used = new Set<string>();
    for (const rawFullId of sqlTableRootFullIds) {
        const fullId = stripOuterQuotes(rawFullId).trim();
        const range = findNodeRange(srcLines, rawFullId);
        const preferred = range ? extractExplicitNodeLabelFromRange(srcLines, range) ?? '' : '';
        const fallback = leafId(fullId);

        let ent = sanitizeMermaidErEntityName(preferred || fallback || fullId);
        if (used.has(ent)) {
            let n = 2;
            while (used.has(`${ent}_${n}`)) n++;
            ent = `${ent}_${n}`;
        }
        used.add(ent);
        byFull.set(rawFullId, ent);
    }

    return byFull;
}

function edgesAreErdColumnStyle(edges: IREdge[]): boolean {
    if (edges.length === 0) return true;
    return edges.every((e) => e.fromFull.includes('.') && e.toFull.includes('.'));
}

export function shouldUseErDiagramOutput(d2Code: string, sqlTableRootFullIds: string[], edges: IREdge[]): boolean {
    return getDiagramType(d2Code) === 'erd' && sqlTableRootFullIds.length > 0 && edgesAreErdColumnStyle(edges);
}

export function codegenMermaidErd(
    d2Code: string,
    graph: MermaidIrGraph,
    sqlTableRootFullIds: string[],
): { mermaid: string; warnings: string[] } {
    const warnings = graph.warnings.filter((w) => w !== 'No edges parsed from D2 input.');
    const out: string[] = [];
    const title = extractErdTitleComment(d2Code);
    if (title) out.push(`%% Title: ${escapeTitleForComment(title)}`);
    out.push('erDiagram');

    const tableSet = new Set(sqlTableRootFullIds);
    const entityNameByTableFullId = buildErEntityNameMap(d2Code, sqlTableRootFullIds);
    const entityName = (tableFullId: string) => entityNameByTableFullId.get(tableFullId) ?? erEntityNameFromTableId(tableFullId);
    const srcLines = d2Code.split('\n');

    for (const tableFullId of sqlTableRootFullIds) {
        const ent = entityName(tableFullId);
        const range = findNodeRange(srcLines, tableFullId);
        out.push('');
        out.push(`    ${ent} {`);
        if (range) {
            const children = getDirectChildNodeIds(d2Code, tableFullId);
            for (const childFull of children) {
                const cr = findNodeRange(srcLines, childFull);
                if (!cr) continue;
                const decl = srcLines[cr.startLine] ?? '';
                const col = parseSqlTableColumnLine(decl);
                if (!col) continue;
                const typeDisp = simplifyErDisplayType(col.type);
                const tag = mapConstraintToErTags(col.constraint);
                const tail = tag ? ` ${tag}` : '';
                out.push(`        ${typeDisp} ${col.name}${tail}`);
            }
        }
        out.push('    }');
    }

    out.push('');
    for (const e of graph.edges) {
        const ff = e.fromFull;
        const tf = e.toFull;
        const fi = ff.lastIndexOf('.');
        const ti = tf.lastIndexOf('.');
        if (fi <= 0 || ti <= 0) continue;
        const fromTable = ff.slice(0, fi);
        const toTable = tf.slice(0, ti);
        if (!tableSet.has(fromTable) || !tableSet.has(toTable)) continue;
        const left = entityName(fromTable);
        const right = entityName(toTable);
        const lab = e.label ? escapeLabelForMermaid(e.label) : '1:N';
        out.push(`    ${left} ||--o{ ${right} : "${lab}"`);
    }

    return { mermaid: out.join('\n'), warnings };
}
