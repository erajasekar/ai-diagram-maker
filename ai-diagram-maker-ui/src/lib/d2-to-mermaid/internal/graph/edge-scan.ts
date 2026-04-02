import { parseEdge } from '@/lib/d2-parser/parser';
import { containsArrow, findBlockRange } from '@/lib/d2-document/line-scanner';
import type { D2ConnectionType } from '@/lib/d2-parser/constants';
import type { IRDirection } from '../types';
import { stripOuterQuotes } from '../utils/string-utils';
import { PIPE_BLOCK_END_REGEX, PIPE_BLOCK_START_REGEX } from '../shared/mermaid-regex';

function normalizeEdgeDirection(connectionType: D2ConnectionType): IRDirection {
    if (connectionType === '->' || connectionType === '<-' || connectionType === '<->' || connectionType === '--') {
        return connectionType as IRDirection;
    }
    return '->';
}

function resolvePossiblyRelativeId(rawId: string, scopeFullId: string | null, knownFullIds: Set<string>): string {
    const id = rawId.trim();
    if (!id) return id;
    if (id.includes('.')) return id;
    if (!scopeFullId) return id;
    if (knownFullIds.has(id)) return id;

    const scopeParts = scopeFullId.split('.').filter(Boolean);
    for (let n = scopeParts.length; n >= 1; n--) {
        const prefix = scopeParts.slice(0, n).join('.');
        const candidate = `${prefix}.${id}`;
        if (knownFullIds.has(candidate)) return candidate;
    }
    return id;
}

export function scanD2EdgesScoped(
    d2Code: string,
    diagramType: string | undefined,
    opts: {
        knownFullIds: Set<string>;
        // Returns the innermost container scope for a given line, or null for root scope.
        scopeForLine: (lineIndex: number) => string | null;
    },
): {
    edges: Pick<import('../types').IREdge, 'fromFull' | 'toFull' | 'label' | 'direction'>[];
    warnings: string[];
} {
    const lines = d2Code.split('\n');
    const edges: Pick<import('../types').IREdge, 'fromFull' | 'toFull' | 'label' | 'direction'>[] = [];
    const warnings: string[] = [];

    const emitted = new Set<string>();
    const remember = (fromFull: string, toFull: string, direction: IRDirection, label: string | null) => {
        emitted.add(`${fromFull}|${direction}|${toFull}|${label ?? ''}`);
    };
    const seen = (fromFull: string, toFull: string, direction: IRDirection, label: string | null) =>
        emitted.has(`${fromFull}|${direction}|${toFull}|${label ?? ''}`);

    const allowReferenceEdges =
        diagramType !== 'sequence' && diagramType !== 'erd' && diagramType !== 'class' && diagramType !== 'class_diagram';

    // D2 supports multiline string blocks like:
    //   label: |md
    //     ...
    //     |
    // and also non-md blocks like |json. These blocks can contain ':' and '->'
    // characters that should NOT be treated as structure (nodes/edges).
    // Previously we toggled on any line that equals '|', which broke on |json blocks
    // (closing '|' would flip us into markdown mode and swallow all following edges).
    let insidePipeBlock = false;
    const PIPE_BLOCK_START = PIPE_BLOCK_START_REGEX;
    const PIPE_BLOCK_END = PIPE_BLOCK_END_REGEX;

    for (let i = 0; i < lines.length; i++) {
        const trimmed = lines[i]?.trim() ?? '';

        if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) continue;

        if (!insidePipeBlock && PIPE_BLOCK_START.test(trimmed)) {
            insidePipeBlock = true;
            continue;
        }
        if (insidePipeBlock) {
            if (PIPE_BLOCK_END.test(trimmed)) insidePipeBlock = false;
            continue;
        }

        if (!containsArrow(trimmed)) {
            // Support D2 “reference” lines used for layout/grouping, e.g.
            //   content_type_body.schema_definition
            // These are not true edges in D2, but many AI Mermaid exports add a
            // visual-only parent→child connector to show grouping.
            if (allowReferenceEdges && /^[A-Za-z_][\w.-]*$/.test(trimmed) && trimmed.includes('.')) {
                const full = trimmed;
                if (opts.knownFullIds.has(full)) {
                    const parentFull = full.split('.').slice(0, -1).join('.');
                    if (parentFull && opts.knownFullIds.has(parentFull)) {
                        const direction: IRDirection = '->';
                        const label: string | null = null;
                        if (!seen(parentFull, full, direction, label)) {
                            edges.push({ fromFull: parentFull, toFull: full, label, direction });
                            remember(parentFull, full, direction, label);
                        }
                    }
                }
            }
            continue;
        }
        if (trimmed.startsWith('style.') || trimmed.startsWith('shape:') || trimmed.startsWith('label:')) continue;

        const blockRange = findBlockRange(lines, i);
        const elementLines = lines.slice(blockRange.startLine, blockRange.endLine + 1);
        const elementCode = elementLines.join('\n');
        const parsed = parseEdge(elementCode, 0, elementLines.length - 1, '', diagramType);
        if (!parsed || parsed.type !== 'edge') {
            i = blockRange.endLine;
            continue;
        }

        if (!('source' in parsed.data) || !('target' in parsed.data) || !('connectionType' in parsed.data)) {
            i = blockRange.endLine;
            continue;
        }

        const scope = opts.scopeForLine(i);
        const fromFull = resolvePossiblyRelativeId((parsed.data as any).source, scope, opts.knownFullIds);
        const toFull = resolvePossiblyRelativeId((parsed.data as any).target, scope, opts.knownFullIds);

        const rawLabel = (parsed.data as any).label;
        const label = typeof rawLabel === 'string' ? stripOuterQuotes(rawLabel) : null;

        const direction = normalizeEdgeDirection((parsed.data as any).connectionType as D2ConnectionType);
        if (!seen(fromFull, toFull, direction, label)) {
            edges.push({ fromFull, toFull, label, direction });
            remember(fromFull, toFull, direction, label);
        }

        i = blockRange.endLine;
    }

    if (edges.length === 0) warnings.push('No edges parsed from D2 input.');
    return { edges, warnings };
}
