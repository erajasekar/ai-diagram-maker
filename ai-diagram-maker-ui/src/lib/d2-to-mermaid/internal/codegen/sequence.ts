import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { parseEdge } from '@/lib/d2-parser/parser';
import {
    containsArrow,
    extractEdgeLabel,
    extractEdgePart,
    findBlockRange,
} from '@/lib/d2-document/line-scanner';
import { extractTitleFromD2Code } from '@/lib/d2-parser';
import { buildMermaidIrGraphFromD2 } from '../graph/build-mermaid-ir-graph';
import { escapeTitleForComment } from '../utils/escape-utils';
import { extractErdTitleComment } from '../utils/title-utils';
import { hashedMermaidIdFallback, leafId } from '../utils/id-utils';
import { stripOuterQuotes } from '../utils/string-utils';
import { MERMAID_INDENT } from '../shared/mermaid-constants';
import { collapseWhitespace, trimTrailingBlankLines } from '../shared/mermaid-utils';
import {
    NON_ALPHANUMERIC_UNDERSCORE_REGEX,
    STARTS_WITH_DIGIT_REGEX,
    TRIM_EDGE_UNDERSCORES_REGEX,
    UNDERSCORE_RUN_REGEX,
    WHITESPACE_RUN_REGEX,
} from '../shared/mermaid-regex';

type SequenceArrowToken = '-->' | '->' | '<--' | '<-' | '<->' | '--';

function escapeSequenceMessage(label: string): string {
    return stripOuterQuotes(label)
        // Some labels come through as the literal two-character sequence "\\n"
        // rather than an actual newline character.
        .replace(/\\r\\n/g, '<br/>')
        .replace(/\\n/g, '<br/>')
        .replace(/\r?\n/g, '<br/>')
        .replace(/\s*<br\/>\s*/g, '<br/>')
        .replace(WHITESPACE_RUN_REGEX, ' ')
        .trim()
        .replace(/"/g, '\\"');
}

function quoteIfNeededSequenceLabel(label: string): string {
    return /^[A-Za-z0-9_]+$/.test(label) ? label : `"${label.replace(/"/g, '\\"')}"`;
}

function sanitizeSequenceParticipantId(label: string): string {
    const base = label
        .trim()
        .replace(NON_ALPHANUMERIC_UNDERSCORE_REGEX, '_')
        .replace(UNDERSCORE_RUN_REGEX, '_')
        .replace(TRIM_EDGE_UNDERSCORES_REGEX, '');
    if (!base) return hashedMermaidIdFallback(label);
    if (STARTS_WITH_DIGIT_REGEX.test(base)) return `p_${base}`;
    return base;
}

function normalizeSequenceParticipantLabel(label: string): string {
    return collapseWhitespace(stripOuterQuotes(label).replace(/\r?\n/g, ' ')).trim();
}

function isD2EdgeRuleSelector(edgePart: string): boolean {
    // D2 edge/arrow rule syntax examples:
    //   (* -> *)[*]: { style.font-size: 22 }
    //   (*.* -> *.*)[*]: { ... }
    const t = edgePart.trim();
    if (!t) return false;
    if (t.startsWith('(*') || t.startsWith('(')) {
        if (/[\[\]\*]/.test(t)) return true;
    }
    return false;
}

function normalizeSequenceEndpointToParticipant(fullId: string): string {
    const normalized = stripOuterQuotes(fullId).trim();
    // Prefer top-level container as participant for dotted endpoints like A.method.
    const dot = normalized.indexOf('.');
    if (dot > 0) return normalized.slice(0, dot);
    return normalized;
}

function scanD2SequenceEdges(d2Code: string): {
    edges: { fromFull: string; toFull: string; arrow: SequenceArrowToken; label: string | null }[];
    warnings: string[];
} {
    const lines = d2Code.split('\n');
    const edges: { fromFull: string; toFull: string; arrow: SequenceArrowToken; label: string | null }[] = [];
    const warnings: string[] = [];

    let insideMarkdown = false;
    const diagramType = getDiagramType(d2Code);

    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i]?.trim() ?? '';

        if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

        if (trimmed.includes('|md') || trimmed === '|') {
            insideMarkdown = !insideMarkdown;
            continue;
        }
        if (insideMarkdown) continue;

        if (!containsArrow(trimmed)) continue;
        if (trimmed.startsWith('style.') || trimmed.startsWith('shape:') || trimmed.startsWith('label:')) continue;

        const blockRange = findBlockRange(lines, i);
        const lineForEdge = (lines[i] ?? '').trim();

        const edgePart = extractEdgePart(lineForEdge);
        if (isD2EdgeRuleSelector(edgePart)) {
            i = blockRange.endLine;
            continue;
        }
        const m = edgePart.match(/(.+?)\s*(-->|->|<--|<-|<->|--)\s*(.+)/);
        if (!m) {
            i = blockRange.endLine;
            continue;
        }

        const fromFull = normalizeSequenceEndpointToParticipant(m[1].trim());
        const arrow = m[2] as SequenceArrowToken;
        const toFull = normalizeSequenceEndpointToParticipant(m[3].trim());

        let label: string | null = null;
        try {
            const elementLines = lines.slice(blockRange.startLine, blockRange.endLine + 1);
            const elementCode = elementLines.join('\n');
            const parsed = parseEdge(elementCode, 0, elementLines.length - 1, '', diagramType);
            const parsedLabel = (parsed && parsed.type === 'edge' && 'label' in parsed.data) ? (parsed.data as any).label : null;
            if (typeof parsedLabel === 'string') label = parsedLabel;
            else label = extractEdgeLabel(lineForEdge);
        } catch {
            label = extractEdgeLabel(lineForEdge);
        }

        edges.push({ fromFull, toFull, arrow, label });
        i = blockRange.endLine;
    }

    if (edges.length === 0) warnings.push('No edges parsed from D2 input.');
    return { edges, warnings };
}

export function codegenMermaidSequenceDiagram(d2Code: string): { mermaid: string; warnings: string[] } {
    const warnings: string[] = [];
    const title = extractErdTitleComment(d2Code) ?? extractTitleFromD2Code(d2Code);

    const { edges, warnings: edgeWarnings } = scanD2SequenceEdges(d2Code);
    warnings.push(...edgeWarnings);

    const nodeLabelByFullId = new Map<string, string>();
    try {
        const graph = buildMermaidIrGraphFromD2(d2Code);
        for (const n of graph.nodes) {
            nodeLabelByFullId.set(stripOuterQuotes(n.fullId).trim(), normalizeSequenceParticipantLabel(n.label));
        }
    } catch {
        // ignore
    }

    const participantsByFull = new Map<string, { id: string; label: string }>();
    const usedIds = new Set<string>();
    const participantOrder: string[] = [];

    const ensureParticipant = (fullId: string) => {
        if (participantsByFull.has(fullId)) return;
        const normalizedFullId = stripOuterQuotes(fullId).trim();
        const d2IdLeaf = stripOuterQuotes(leafId(normalizedFullId)).trim();
        const label = nodeLabelByFullId.get(normalizedFullId) ?? normalizeSequenceParticipantLabel(d2IdLeaf);
        let id = sanitizeSequenceParticipantId(d2IdLeaf);
        if (usedIds.has(id)) {
            let n = 2;
            while (usedIds.has(`${id}_${n}`)) n++;
            id = `${id}_${n}`;
        }
        usedIds.add(id);
        participantsByFull.set(fullId, { id, label: label || d2IdLeaf || fullId });
        participantOrder.push(fullId);
    };

    for (const e of edges) {
        ensureParticipant(e.fromFull);
        ensureParticipant(e.toFull);
    }

    const out: string[] = [];
    if (title) out.push(`%% Title: ${escapeTitleForComment(title)}`);
    out.push('sequenceDiagram');
    out.push('');

    const indent = MERMAID_INDENT;
    for (const fullId of participantOrder) {
        const p = participantsByFull.get(fullId);
        if (!p) continue;
        const id = p.id;
        const label = p.label;
        if (id === label && /^[A-Za-z_][\w]*$/.test(label)) out.push(`${indent}participant ${id}`);
        else out.push(`${indent}participant ${id} as ${quoteIfNeededSequenceLabel(label)}`);
    }

    out.push('');
    for (const e of edges) {
        const from = participantsByFull.get(e.fromFull);
        const to = participantsByFull.get(e.toFull);
        if (!from || !to) continue;

        let fromId = from.id;
        let toId = to.id;
        let arrowOp: string;

        switch (e.arrow) {
            case '->':
                arrowOp = '->>';
                break;
            case '-->':
                arrowOp = '-->>';
                break;
            case '<-':
                arrowOp = '->>';
                [fromId, toId] = [toId, fromId];
                break;
            case '<--':
                arrowOp = '-->>';
                [fromId, toId] = [toId, fromId];
                break;
            case '<->':
                arrowOp = '->>';
                warnings.push('Bidirectional (<->) edge approximated as a single message.');
                break;
            case '--':
            default:
                arrowOp = '->>';
                warnings.push('Undirected (--) edge approximated as a single message.');
                break;
        }

        if (e.label) out.push(`${indent}${fromId} ${arrowOp} ${toId}: ${escapeSequenceMessage(e.label)}`);
        else out.push(`${indent}${fromId} ${arrowOp} ${toId}`);
    }

    return { mermaid: trimTrailingBlankLines(out.join('\n')), warnings };
}
