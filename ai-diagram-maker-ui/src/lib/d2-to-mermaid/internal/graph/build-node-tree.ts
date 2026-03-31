import { getDirectChildNodeIds, getTopLevelNodeIds } from '@/lib/diagram-edit-utils';
import { parseNode } from '@/lib/d2-parser/parser';
import { findNodeRange } from '@/lib/d2-document/line-scanner';
import { leafId } from '../utils/id-utils';

export interface NodeMeta {
    fullId: string;
    label: string;
    shape: string;
    parentFullId: string | null;
    depth: number;
    isContainer: boolean;
    style: { fill?: string; stroke?: string; fontColor?: string };
}

export function buildNodeTree(d2Code: string, diagramType: string | undefined, lines: string[]): {
    nodeTree: Map<string, NodeMeta>;
    containersFull: Set<string>;
    childrenOfFull: Map<string, string[]>;
    sqlTableRootFullIds: string[];
    classRootFullIds: string[];
    topLevelDiagramIds: string[];
} {
    const nodeTree = new Map<string, NodeMeta>();
    const containersFull = new Set<string>();
    const childrenOfFull = new Map<string, string[]>();

    const parseNodeMeta = (fullId: string, parentFullId: string | null, depth: number) => {
        const rawChildren = getDirectChildNodeIds(d2Code, fullId);
        childrenOfFull.set(fullId, rawChildren);

        const fallbackLeaf = leafId(fullId);
        let label = fallbackLeaf;
        let shape = 'rectangle';
        let style: { fill?: string; stroke?: string; fontColor?: string } = {};

        const range = findNodeRange(lines, fullId);
        if (range) {
            const elementLines = lines.slice(range.startLine, range.endLine + 1);
            const elementCode = elementLines.join('\n');
            const parsed = parseNode(elementCode, 0, elementLines.length - 1, fullId, diagramType);
            if (parsed && parsed.type === 'node') {
                if ('name' in parsed.data || 'source' in parsed.data || 'content' in parsed.data) {
                    // Defensive narrowing: D2Element.data is a union without type correlation.
                } else {
                    const node = parsed.data as any;
                    label = node.markdownContent ?? node.label ?? fallbackLeaf;
                    shape = node.shape ?? 'rectangle';
                    if (node.style?.fill || node.style?.stroke || node.style?.['font-color']) {
                        style = {
                            fill: typeof node.style.fill === 'string' ? node.style.fill : undefined,
                            stroke: typeof node.style.stroke === 'string' ? node.style.stroke : undefined,
                            fontColor: typeof node.style['font-color'] === 'string' ? node.style['font-color'] : undefined,
                        };
                    }
                }
            }
        }

        const isSqlTable = shape === 'sql_table';
        const childrenForWalk = isSqlTable ? [] : rawChildren;
        const isContainer = !isSqlTable && rawChildren.length > 0;
        if (isContainer) containersFull.add(fullId);

        if (isSqlTable && rawChildren.length > 0) {
            const colNames = rawChildren.map((c) => leafId(c));
            label = `${fallbackLeaf} DB\n${colNames.join(' · ')}`;
        }

        nodeTree.set(fullId, { fullId, label, shape, parentFullId, depth, isContainer, style });
        return { childrenForWalk };
    };

    const visited = new Set<string>();
    const walk = (fullId: string, parentFullId: string | null, depth: number) => {
        if (visited.has(fullId)) return;
        visited.add(fullId);
        const { childrenForWalk } = parseNodeMeta(fullId, parentFullId, depth);
        for (const childFull of childrenForWalk) walk(childFull, fullId, depth + 1);
    };

    const TOP_LEVEL_EXCLUDE = new Set(['title', 'direction']);
    const sqlTableRootFullIds: string[] = [];
    const classRootFullIds: string[] = [];
    const topLevelDiagramIds: string[] = [];

    for (const { id } of getTopLevelNodeIds(d2Code)) {
        if (TOP_LEVEL_EXCLUDE.has(id)) continue;
        topLevelDiagramIds.push(id);
        walk(id, null, 0);
    }
    for (const { id } of getTopLevelNodeIds(d2Code)) {
        if (TOP_LEVEL_EXCLUDE.has(id)) continue;
        const meta = nodeTree.get(id);
        if (meta?.shape === 'sql_table') sqlTableRootFullIds.push(id);
        if (meta?.shape === 'class') classRootFullIds.push(id);
    }

    return {
        nodeTree,
        containersFull,
        childrenOfFull,
        sqlTableRootFullIds,
        classRootFullIds,
        topLevelDiagramIds,
    };
}
