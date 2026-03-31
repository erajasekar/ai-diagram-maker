import type { IRContainer, IREdge, IRNode } from '../types';
import { buildReadableMermaidIdMap, hashedMermaidIdFallback } from '../utils/id-utils';
import { mapD2ShapeToIR } from '../utils/shape-utils';
import type { NodeMeta } from './build-node-tree';

export function buildFlowchartIr(opts: {
    nodeTree: Map<string, NodeMeta>;
    containersFull: Set<string>;
    childrenOfFull: Map<string, string[]>;
    scannedEdges: Pick<IREdge, 'fromFull' | 'toFull' | 'label' | 'direction'>[];
    sqlTableRootFullIds: string[];
    warnings: string[];
}): { nodes: IRNode[]; containers: IRContainer[]; edges: IREdge[] } {
    const { nodeTree, containersFull, childrenOfFull, scannedEdges, sqlTableRootFullIds, warnings } = opts;
    const knownFullIds = new Set<string>([...nodeTree.keys()]);

    const allFullIds = new Set<string>([...knownFullIds]);
    for (const e of scannedEdges) {
        allFullIds.add(e.fromFull);
        allFullIds.add(e.toFull);
    }

    const sqlSingleton = sqlTableRootFullIds.length === 1 ? sqlTableRootFullIds[0]! : null;
    const mermaidIdByFullId = buildReadableMermaidIdMap([...allFullIds], sqlSingleton);
    const idForNode = (fullId: string) => mermaidIdByFullId.get(fullId) ?? hashedMermaidIdFallback(fullId);

    const edges: IREdge[] = scannedEdges.map((e) => ({
        from: idForNode(e.fromFull),
        to: idForNode(e.toFull),
        fromFull: e.fromFull,
        toFull: e.toFull,
        label: e.label,
        direction: e.direction,
    }));

    const nodes: IRNode[] = [];
    for (const [fullId, meta] of nodeTree.entries()) {
        const nodeId = idForNode(fullId);
        const parentNodeId = meta.parentFullId ? idForNode(meta.parentFullId) : null;
        nodes.push({
            id: nodeId,
            fullId,
            label: meta.label,
            shape: mapD2ShapeToIR(meta.shape),
            parent: parentNodeId,
            depth: meta.depth,
            isContainer: meta.isContainer,
            style: meta.style,
        });
    }

    // Placeholder nodes for edge endpoints missing from our tree.
    for (const edge of edges) {
        const fromExists = nodes.some((n) => n.id === edge.from);
        const toExists = nodes.some((n) => n.id === edge.to);
        if (!fromExists) {
            nodes.push({
                id: edge.from,
                fullId: '',
                label: 'Node',
                shape: 'rectangle',
                parent: null,
                depth: 0,
                isContainer: false,
                style: undefined,
            });
            warnings.push('Edge endpoint missing from node tree (from). Using placeholder.');
        }
        if (!toExists) {
            nodes.push({
                id: edge.to,
                fullId: '',
                label: 'Node',
                shape: 'rectangle',
                parent: null,
                depth: 0,
                isContainer: false,
                style: undefined,
            });
            warnings.push('Edge endpoint missing from node tree (to). Using placeholder.');
        }
    }

    const containers: IRContainer[] = [];
    const isContainerFull = (fullId: string) => containersFull.has(fullId);
    const containerIdForFull = (fullId: string) => idForNode(fullId);

    for (const containerFullId of containersFull) {
        const meta = nodeTree.get(containerFullId);
        if (!meta) continue;
        const containerId = containerIdForFull(containerFullId);

        const parentContainerId =
            meta.parentFullId && isContainerFull(meta.parentFullId) ? containerIdForFull(meta.parentFullId) : null;

        const childrenFull = childrenOfFull.get(containerFullId) ?? [];
        const childrenNodeIds = childrenFull.map(containerIdForFull);

        containers.push({
            id: containerId,
            fullId: containerFullId,
            label: meta.label,
            parent: parentContainerId,
            depth: meta.depth,
            children: childrenNodeIds,
        });
    }

    return { nodes, containers, edges };
}
