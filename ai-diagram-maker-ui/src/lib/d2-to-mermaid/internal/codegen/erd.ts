import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { FIELD_PATTERN_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { findNodeRange } from '@/lib/d2-document/line-scanner';
import type { IREdge } from '../types';
import type { MermaidIrGraph } from '../graph/build-mermaid-ir-graph';
import { escapeLabelForMermaid, escapeTitleForComment } from '../utils/escape-utils';
import { extractErdTitleComment } from '../utils/title-utils';
import { hashedMermaidIdFallback, leafId } from '../utils/id-utils';
import { stripOuterQuotes } from '../utils/string-utils';
import { braceDepthDelta, collapseWhitespace } from '../shared/mermaid-utils';
import {
    NON_ALPHANUMERIC_UNDERSCORE_REGEX,
    STARTS_WITH_DIGIT_REGEX,
    UNDERSCORE_RUN_REGEX,
    WHITESPACE_RUN_REGEX,
    TRIM_EDGE_UNDERSCORES_REGEX,
    OPEN_BRACE_REGEX,
    CLOSE_BRACE_REGEX,
} from '../shared/mermaid-regex';

function stripLooseOuterQuotes(s: string): string {
    // Be tolerant of mismatched quotes (e.g. int" or "int)
    return s.trim().replace(/^["']/, '').replace(/["']$/, '').trim();
}

function extractConstraintToken(s: string): string | undefined {
    const m = s.match(/constraint:\s*([\w-]+)/i);
    return m?.[1];
}

function mapConstraintToErTags(constraint: string | undefined): string | undefined {
    if (!constraint) return undefined;
    const x = constraint.trim().toLowerCase().replace(/-/g, '_');
    if (x === 'primary_key') return 'PK';
    if (x === 'foreign_key') return 'FK';
    if (x === 'unique') return 'UK';
    return undefined;
}

function simplifyErDisplayType(raw: string): string {
    let t = stripLooseOuterQuotes(raw);
    if (/^enum\b/i.test(t)) return 'enum';
    t = t.replace(/\([^)]*\)/g, '').trim();
    const first = t.split(/\s+/)[0];
    return first || 'unknown';
}

function sanitizeMermaidErAttributeName(raw: string): string {
    const base = stripLooseOuterQuotes(raw);
    let s = base
        .replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_')
        .replace(UNDERSCORE_RUN_REGEX, '_')
        .replace(TRIM_EDGE_UNDERSCORES_REGEX, '');
    if (!s) s = `field_${hashedMermaidIdFallback(raw).slice(0, 8)}`;
    if (STARTS_WITH_DIGIT_REGEX.test(s)) s = `f_${s}`;
    return s;
}

function parseSqlTableColumnLine(
    line: string,
): { name: string; type: string; constraint?: string; isPlaceholder?: boolean } | null {
    const trimmed = line.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('#') || trimmed.startsWith('//')) return null;

    // Exclude common D2 property keys inside blocks; these are not table fields.
    // Note: style.* and tooltip.* often appear in sql_table diagrams.
    // Keep this check early to avoid mis-parsing "style.fill: \"#0A0F25\"" as a column.
    if (/^(?:style|tooltip|link|near|direction|opacity|fill|stroke|font-size|font-color)\b/i.test(trimmed)) {
        return null;
    }

    // Handle ellipsis placeholder lines like "...": "other fields"
    const placeholderToken = stripLooseOuterQuotes(trimmed.replace(/:.*$/, '')).trim();
    if (placeholderToken === '...') {
        const colonIdxSimple = trimmed.indexOf(':');
        if (colonIdxSimple >= 0) {
            const rhsRaw = trimmed.slice(colonIdxSimple + 1).trim();
            const rhs = stripLooseOuterQuotes(rhsRaw);
            const rhsText = rhs.replace(/\{[^}]*\}/g, '').trim();
            if (rhsText && rhsText !== '...') {
                return { name: sanitizeMermaidErAttributeName(rhsText), type: 'string' };
            }
        }
        return { name: '...', type: '...', isPlaceholder: true };
    }

    // Prefer a tolerant parser that supports quoted field names.
    // Example: "Function Id": int {constraint: foreign_key}
    const colonIdx = (() => {
        let inDouble = false;
        let inSingle = false;
        for (let i = 0; i < trimmed.length; i++) {
            const ch = trimmed[i];
            if (ch === '"' && !inSingle) inDouble = !inDouble;
            else if (ch === "'" && !inDouble) inSingle = !inSingle;
            else if (ch === ':' && !inDouble && !inSingle) return i;
        }
        return -1;
    })();

    if (colonIdx < 0) {
        // Fall back to legacy pattern (unquoted ids) if there is no colon.
        const m = trimmed.match(FIELD_PATTERN_REGEX);
        if (!m) return null;
        const name0 = m[2].trim();
        if (['shape', 'label', 'icon', 'style', 'tooltip', 'link'].includes(name0)) return null;
        const typeRaw0 = m[4].trim();
        const inner0 = m[5]?.trim();
        let constraint0: string | undefined;
        if (inner0) {
            const c = inner0.match(/constraint:\s*([\w-]+)/);
            if (c) constraint0 = c[1];
        }
        return { name: name0, type: typeRaw0, constraint: constraint0 };
    }

    const leftRaw = trimmed.slice(0, colonIdx).trim();
    const restRaw = trimmed.slice(colonIdx + 1).trim();

    // Remove leading field markers (+/-/#) often used in D2 lists.
    const left = leftRaw.replace(/^([+\-#])\s+/, '').trim();

    // Unquoted dotted keys are almost always D2 properties (style.fill, tooltip.near, etc.).
    // Treat them as non-columns.
    if (!/^['"]/i.test(left) && left.includes('.')) {
        const prefix = left.split('.')[0]?.trim().toLowerCase();
        if (prefix && ['style', 'tooltip', 'link', 'near'].includes(prefix)) return null;
    }

    const nameRaw = stripLooseOuterQuotes(left);
    const nameKey = nameRaw.trim().toLowerCase();
    if (
        ['shape', 'label', 'icon', 'style', 'tooltip', 'link', 'near', 'direction', 'opacity', 'fill', 'stroke'].includes(
            nameKey,
        )
    ) {
        return null;
    }
    if (nameKey.startsWith('style.') || nameKey.startsWith('tooltip.') || nameKey.startsWith('link.')) return null;

    const valueMatch = restRaw.match(/^(.*?)\s*(?:\{([^}]*)\})?\s*$/);
    const typeRaw = (valueMatch?.[1] ?? '').trim();
    const inner = (valueMatch?.[2] ?? '').trim();
    let constraint: string | undefined;
    if (inner) constraint = extractConstraintToken(inner);
    if (!constraint && typeRaw) {
        // Common pattern in your D2: Id: "int {constraint: primary_key}"
        const unquoted = stripLooseOuterQuotes(typeRaw);
        constraint = extractConstraintToken(unquoted);
    }

    // If there is no explicit type (e.g. "int id": {constraint: primary_key})
    // treat the left as "<type> <name>".
    if (!typeRaw) {
        const parts = nameRaw.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
            const inferredType = parts[0];
            const inferredName = parts.slice(1).join('_');
            if (inferredName === '...') return { name: '...', type: '...', constraint, isPlaceholder: true };
            return { name: sanitizeMermaidErAttributeName(inferredName), type: inferredType, constraint };
        }
        return null;
    }

    if (stripLooseOuterQuotes(typeRaw) === '...') return { name: '...', type: '...', isPlaceholder: true };

    const typeDispCandidate = simplifyErDisplayType(typeRaw);
    // Mermaid ERD types should look like identifiers (int, varchar, json, uuid, timestamp, ...).
    // If we end up with a non-identifier (e.g. "#0A0F25"), this line was likely a D2 property.
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(typeDispCandidate)) return null;

    return { name: sanitizeMermaidErAttributeName(nameRaw), type: typeRaw, constraint };
}

function extractDirectSqlTableFieldLines(srcLines: string[], range: { startLine: number; endLine: number }): string[] {
    if (range.endLine <= range.startLine) return [];
    let braceDepth = 0;
    const out: string[] = [];
    for (let i = range.startLine; i <= range.endLine; i++) {
        const line = srcLines[i] ?? '';
        if (i === range.startLine) {
            braceDepth += braceDepthDelta(line);
            continue;
        }

        // Only consider direct children (depth 1) inside the sql_table block.
        if (braceDepth === 1) {
            const trimmed = line.trim();
            if (trimmed) out.push(line);
        }

        braceDepth += braceDepthDelta(line);
        if (braceDepth <= 0) break;
    }
    return out;
}

function erEntityNameFromTableId(tableFullId: string): string {
    const leaf = leafId(tableFullId);
    return leaf.replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_');
}

function sanitizeMermaidErEntityName(raw: string): string {
    const base = stripOuterQuotes(raw).trim();
    let s = base
        .replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_')
        .replace(UNDERSCORE_RUN_REGEX, '_')
        .replace(TRIM_EDGE_UNDERSCORES_REGEX, '');
    if (!s) s = hashedMermaidIdFallback(raw);
    if (STARTS_WITH_DIGIT_REGEX.test(s)) s = `E_${s}`;
    return s;
}

function extractExplicitNodeLabelFromRange(srcLines: string[], range: { startLine: number; endLine: number }): string | null {
    let braceDepth = 0;
    let inMd = false;
    const md: string[] = [];

    for (let i = range.startLine; i <= range.endLine; i++) {
        const line = srcLines[i] ?? '';
        const trimmed = line.trim();

        const openBraces = (line.match(OPEN_BRACE_REGEX) || []).length;
        const closeBraces = (line.match(CLOSE_BRACE_REGEX) || []).length;

        if (i === range.startLine) {
            braceDepth += openBraces - closeBraces;
            continue;
        }

        if (braceDepth === 1) {
            if (inMd) {
                if (trimmed === '|') {
                    const text = collapseWhitespace(md.join(' ')).trim();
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
    if (title) {
        const cleaned = title.split('—')[0]?.trim() || title;
        out.push('---');
        out.push(`title: ${escapeTitleForComment(cleaned)}`);
        out.push('---');
    }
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
            const fieldLines = extractDirectSqlTableFieldLines(srcLines, range);
            for (const decl of fieldLines) {
                const col = parseSqlTableColumnLine(decl);
                if (!col) continue;
                if (col.isPlaceholder) {
                    out.push('        %% ...');
                    continue;
                }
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
