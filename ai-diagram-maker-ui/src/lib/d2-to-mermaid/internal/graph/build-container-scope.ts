import { findNodeRange } from '@/lib/d2-document/line-scanner';
import type { NodeMeta } from './build-node-tree';

export function buildScopeForLine(
    lines: string[],
    containersFull: Set<string>,
    nodeTree: Map<string, NodeMeta>,
): (lineIndex: number) => string | null {
    const containerRanges: { fullId: string; startLine: number; endLine: number; depth: number }[] = [];

    for (const containerFullId of containersFull) {
        const range = findNodeRange(lines, containerFullId);
        const meta = nodeTree.get(containerFullId);
        if (!range || !meta) continue;
        containerRanges.push({
            fullId: containerFullId,
            startLine: range.startLine,
            endLine: range.endLine,
            depth: meta.depth,
        });
    }

    // Prefer deepest (most nested) container; tie-break with smallest span.
    containerRanges.sort((a, b) => {
        if (a.depth !== b.depth) return b.depth - a.depth;
        const spanA = a.endLine - a.startLine;
        const spanB = b.endLine - b.startLine;
        return spanA - spanB;
    });

    return (lineIndex: number): string | null => {
        for (const r of containerRanges) {
            if (lineIndex >= r.startLine && lineIndex <= r.endLine) return r.fullId;
        }
        return null;
    };
}
