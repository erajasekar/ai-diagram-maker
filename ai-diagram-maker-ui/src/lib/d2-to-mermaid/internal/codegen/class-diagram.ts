import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { FIELD_PATTERN_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { findNodeRange } from '@/lib/d2-document/line-scanner';
import type { IRDirection } from '../types';
import type { MermaidIrGraph } from '../graph/build-mermaid-ir-graph';
import { escapeLabelForMermaid } from '../utils/escape-utils';
import { hashedMermaidIdFallback, leafId } from '../utils/id-utils';
import { stripOuterQuotes } from '../utils/string-utils';
import { MERMAID_SAFE_RATIO } from '../shared/mermaid-constants';
import { braceDepthDelta, trimTrailingBlankLines } from '../shared/mermaid-utils';
import {
    CLASS_RELATION_CARDINALITY_REGEX,
    COLON_REGEX,
    NON_ALPHANUMERIC_UNDERSCORE_REGEX,
    STARTS_WITH_DIGIT_REGEX,
    TRIM_EDGE_UNDERSCORES_REGEX,
    UNDERSCORE_RUN_REGEX,
    WHITESPACE_RUN_REGEX,
} from '../shared/mermaid-regex';

const CLASS_PROPERTY_NAME_BLOCKLIST = new Set([
    'shape',
    'label',
    'icon',
    'near',
    'tooltip',
    'link',
    'width',
    'height',
    'direction',
]);

function mermaidClassDiagramId(d2NodeId: string): string {
    let s = leafId(d2NodeId).replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_');
    if (STARTS_WITH_DIGIT_REGEX.test(s)) s = `_${s}`;
    return s || 'Class';
}

function sanitizeMermaidClassName(raw: string): string {
    const base = stripOuterQuotes(raw).trim();
    let s = base
        .replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_')
        .replace(UNDERSCORE_RUN_REGEX, '_')
        .replace(TRIM_EDGE_UNDERSCORES_REGEX, '');
    if (!s) s = hashedMermaidIdFallback(raw);
    if (STARTS_WITH_DIGIT_REGEX.test(s)) s = `_${s}`;
    return s;
}

function buildClassDiagramIdMap(graph: MermaidIrGraph, classRootFullIds: string[]): Map<string, string> {
    const byFull = new Map<string, string>();
    const nodeByFull = new Map(graph.nodes.map((n) => [stripOuterQuotes(n.fullId).trim(), n] as const));

    const used = new Set<string>();
    for (const rawFullId of classRootFullIds) {
        const fullId = stripOuterQuotes(rawFullId).trim();
        const node = nodeByFull.get(fullId);
        const preferred = node?.label ? stripOuterQuotes(node.label).trim() : '';
        const fallback = leafId(fullId);

        let id = sanitizeMermaidClassName(preferred || fallback || fullId);
        if (used.has(id)) {
            let n = 2;
            while (used.has(`${id}_${n}`)) n++;
            id = `${id}_${n}`;
        }
        used.add(id);
        byFull.set(rawFullId, id);
    }

    return byFull;
}

function linesInBlockDepthOne(lines: string[], range: { startLine: number; endLine: number }): string[] {
    const out: string[] = [];
    let braceDepth = 0;

    for (let i = range.startLine; i <= range.endLine; i++) {
        const line = lines[i] ?? '';
        if (i === range.startLine) {
            braceDepth += braceDepthDelta(line);
            continue;
        }
        if (i > range.startLine && i < range.endLine && braceDepth === 1) {
            const t = line.trim();
            if (t && !t.startsWith('#') && !t.startsWith('//')) out.push(line);
        }
        if (i !== range.startLine) {
            braceDepth += braceDepthDelta(line);
        }
    }
    return out;
}

function emitMermaidClassMemberLine(line: string): string | null {
    const m = line.match(FIELD_PATTERN_REGEX);
    if (!m) return null;
    const vis = m[1] || '';
    const name = m[2].trim();
    if (CLASS_PROPERTY_NAME_BLOCKLIST.has(name) || name.includes('.')) return null;
    const paren = m[3] || '';
    const typePart = m[4].trim();
    if (!typePart) return null;

    const normalizeType = (t: string) => {
        const tt = t.trim();
        if (!tt) return tt;
        if (/^string$/i.test(tt)) return 'String';
        return tt;
    };

    const normalizedType = normalizeType(typePart);
    if (paren) return `${vis}${name}${paren} ${normalizedType}`.replace(WHITESPACE_RUN_REGEX, ' ').trim();
    return `${vis}${normalizedType} ${name}`.replace(WHITESPACE_RUN_REGEX, ' ').trim();
}

export function shouldUseClassDiagramOutput(d2Code: string, classRootFullIds: string[]): boolean {
    return getDiagramType(d2Code) === 'class' && classRootFullIds.length > 0;
}

function classDiagramLinkOp(direction: IRDirection): string {
    switch (direction) {
        case '<-':
            return '<--';
        case '<->':
            return '<-->';
        case '--':
            return '--';
        case '->':
        default:
            return '-->';
    }
}

function parseClassDiagramCardinalities(label: string): { relationLabel: string; left?: string; right?: string } {
    const raw = stripOuterQuotes(label).trim();
    const m = raw.match(CLASS_RELATION_CARDINALITY_REGEX);
    if (!m) return { relationLabel: raw };
    const relationLabel = (m[1] ?? '').trim();
    const card = (m[2] ?? '').trim();

    const parts = card.split(':').map((p) => p.trim()).filter(Boolean);
    if (parts.length === 2) {
        const [left, right] = parts;
        return { relationLabel: relationLabel || raw, left, right };
    }

    return { relationLabel: raw };
}

function sanitizeClassDiagramRelationLabel(label: string): string {
    return escapeLabelForMermaid(label).replace(COLON_REGEX, MERMAID_SAFE_RATIO);
}

export function codegenMermaidClassDiagram(
    d2Code: string,
    graph: MermaidIrGraph,
    classRootFullIds: string[],
): { mermaid: string; warnings: string[] } {
    const warnings = graph.warnings.filter((w) => w !== 'No edges parsed from D2 input.');
    const classSet = new Set(classRootFullIds);
    const classIdByFullId = buildClassDiagramIdMap(graph, classRootFullIds);
    const srcLines = d2Code.split('\n');
    const out: string[] = [];

    out.push('classDiagram');
    out.push('');

    for (const classFullId of classRootFullIds) {
        const cid = classIdByFullId.get(classFullId) ?? mermaidClassDiagramId(classFullId);
        const range = findNodeRange(srcLines, classFullId);
        out.push(`class ${cid} {`);
        if (range) {
            for (const rawLine of linesInBlockDepthOne(srcLines, range)) {
                const mem = emitMermaidClassMemberLine(rawLine);
                if (mem) out.push(`    ${mem}`);
            }
        }
        out.push('}');
        out.push('');
    }

    for (const e of graph.edges) {
        const from = classIdByFullId.get(e.fromFull) ?? mermaidClassDiagramId(e.fromFull);
        const to = classIdByFullId.get(e.toFull) ?? mermaidClassDiagramId(e.toFull);
        if (!classSet.has(e.fromFull) || !classSet.has(e.toFull)) continue;
        const op = classDiagramLinkOp(e.direction);
        if (e.label) {
            const { relationLabel, left, right } = parseClassDiagramCardinalities(e.label);
            const safeLabel = relationLabel ? sanitizeClassDiagramRelationLabel(relationLabel) : '';
            if (left && right) {
                if (safeLabel) out.push(`${from} "${left}" ${op} "${right}" ${to} : ${safeLabel}`);
                else out.push(`${from} "${left}" ${op} "${right}" ${to}`);
            } else {
                if (safeLabel) out.push(`${from} ${op} ${to} : ${safeLabel}`);
                else out.push(`${from} ${op} ${to}`);
            }
        } else {
            out.push(`${from} ${op} ${to}`);
        }
    }

    return { mermaid: trimTrailingBlankLines(out.join('\n')), warnings };
}
