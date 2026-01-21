/**
 * Cell Factory
 * Responsible for creating vertex and edge cells from D2 diagram data
 */

import type { D2Node, D2Edge, D2ToDrawioConfig } from '@/types/drawio';
import { createVertexCell, createEdgeCell } from './cell-builders';
import { calculateClassDiagramEntryPoints, createBoundingBox } from '../geometry/edge-geometry-calculator';

/**
 * Result of vertex cell building process
 */
export interface VertexCellsResult {
    /** Array of XML cell strings for vertices */
    vertexCells: string[];
    /** Map from D2 node ID to Draw.io cell ID */
    nodeIdMap: Map<string, string>;
    /** Next available cell ID for subsequent cell creation */
    nextCellId: number;
}

/**
 * Build vertex cells from D2 shapes
 * 
 * Creates Draw.io cell XML for each shape, handling containers and
 * special shapes like sql_table that may generate multiple cells.
 * 
 * @param shapes - Array of D2 nodes to convert
 * @param config - Configuration for cell creation
 * @param containerIds - Set of node IDs that are containers
 * @param startCellId - Starting cell ID for numbering
 * @returns Object containing vertex cells, node ID mapping, and next cell ID
 */
export function buildVertexCells(
    shapes: D2Node[],
    config: Required<D2ToDrawioConfig>,
    containerIds: Set<string>,
    startCellId: number
): VertexCellsResult {
    const vertexCells: string[] = [];
    const nodeIdMap = new Map<string, string>();
    let cellIdCounter = startCellId;

    shapes.forEach((node) => {
        const cellId = String(cellIdCounter++);
        nodeIdMap.set(node.id, cellId);

        const isContainer = containerIds.has(node.id);
        const cell = createVertexCell(node, cellId, config, cellIdCounter, isContainer);

        // For sql_table shapes, cell returns array of cells (parent + children)
        if (Array.isArray(cell)) {
            vertexCells.push(...cell);
            cellIdCounter += cell.length - 1;
        } else {
            vertexCells.push(cell);
        }
    });

    return { vertexCells, nodeIdMap, nextCellId: cellIdCounter };
}

/**
 * Edge building context for tracking edge relationships
 */
class EdgeBuildingContext {
    private edgePairs = new Map<string, number>();
    private outgoingEdgeIndexBySource = new Map<string, number>();

    /**
     * Check if this edge is part of a bidirectional pair
     * @returns True if this is the second edge of a bidirectional pair
     */
    isBidirectionalEdge(edge: D2Edge): boolean {
        const pairKey = this.createPairKey(edge);
        const pairCount = this.edgePairs.get(pairKey) || 0;
        this.edgePairs.set(pairKey, pairCount + 1);
        return pairCount > 0;
    }

    /**
     * Determine if this is the return edge in a bidirectional pair
     */
    isReturnEdge(edge: D2Edge): boolean {
        return edge.source > edge.target;
    }

    /**
     * Get and increment the outgoing edge index for a source node
     */
    getOutgoingIndex(sourceId: string): number {
        const currentIndex = this.outgoingEdgeIndexBySource.get(sourceId) ?? 0;
        this.outgoingEdgeIndexBySource.set(sourceId, currentIndex + 1);
        return currentIndex;
    }

    /**
     * Create a unique key for an edge pair (order-independent)
     */
    private createPairKey(edge: D2Edge): string {
        return [edge.source, edge.target].sort().join('||');
    }
}

/**
 * Build edge cells from D2 connections
 * 
 * Creates Draw.io edge cells with proper connection points, handling
 * bidirectional edges, class diagrams, and ERD-specific styling.
 * 
 * @param edges - Array of D2 edges to convert
 * @param nodeById - Map of node IDs to node objects
 * @param nodeIdMap - Map of D2 node IDs to Draw.io cell IDs
 * @param isERD - Whether this is an ERD diagram
 * @param isClassDiagram - Whether this is a class diagram
 * @param startCellId - Starting cell ID for edge numbering
 * @returns Array of edge cell XML strings
 */
export function buildEdgeCells(
    edges: D2Edge[],
    nodeById: Map<string, D2Node>,
    nodeIdMap: Map<string, string>,
    isERD: boolean,
    isClassDiagram: boolean,
    startCellId: number
): string[] {
    const edgeCells: string[] = [];
    const context = new EdgeBuildingContext();
    let cellIdCounter = startCellId;

    edges.forEach((edge, edgeIndex) => {
        const edgeCell = createSingleEdgeCell(
            edge,
            edgeIndex,
            edges.length,
            cellIdCounter++,
            nodeById,
            nodeIdMap,
            context,
            isERD,
            isClassDiagram
        );

        if (edgeCell) {
            edgeCells.push(edgeCell);
        }
    });

    return edgeCells;
}

/**
 * Create a single edge cell with all necessary styling and connections
 */
function createSingleEdgeCell(
    edge: D2Edge,
    edgeIndex: number,
    totalEdges: number,
    cellId: number,
    nodeById: Map<string, D2Node>,
    nodeIdMap: Map<string, string>,
    context: EdgeBuildingContext,
    isERD: boolean,
    isClassDiagram: boolean
): string | null {
    const sourceCellId = nodeIdMap.get(edge.source);
    const targetCellId = nodeIdMap.get(edge.target);

    if (!sourceCellId || !targetCellId) {
        console.warn(`Skipping edge ${edge.id}: source or target not found`);
        return null;
    }

    // Analyze edge relationships
    const isBidirectional = context.isBidirectionalEdge(edge);
    const isReturnEdge = context.isReturnEdge(edge);
    const outgoingIndex = context.getOutgoingIndex(edge.source);

    // Get node data for geometry calculations
    const sourceNode = nodeById.get(edge.source);
    const targetNode = nodeById.get(edge.target);

    // Calculate connection points for class diagrams
    const connectionPoints = sourceNode && targetNode
        ? calculateClassDiagramEntryPoints(sourceNode, targetNode)
        : { classExitX: 1, classEntryX: 0, classEntryY: 0.5 };

    // Create bounding boxes for nodes
    const sourceBox = createBoundingBox(sourceNode);
    const targetBox = createBoundingBox(targetNode);

    return createEdgeCell(
        edge,
        String(cellId),
        sourceCellId,
        targetCellId,
        isBidirectional,
        isReturnEdge,
        isERD,
        isClassDiagram,
        outgoingIndex,
        connectionPoints.classExitX,
        connectionPoints.classEntryX,
        connectionPoints.classEntryY,
        sourceBox,
        targetBox,
        edgeIndex,
        totalEdges
    );
}
