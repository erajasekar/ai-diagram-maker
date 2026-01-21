/**
 * Cell builder utilities for Draw.io vertices and edges
 * Simplified orchestrator that delegates to specialized modules
 */

import type { D2Node, D2Edge, D2ToDrawioConfig } from '@/types/drawio';
import type { BoundingBox } from './cell-builder-types';

// Import specialized builders
import { createVertexCell as buildVertex } from './vertex-cell-builder';
import { createEdgeCell as buildEdge } from './edge-cell-builder';

// ============================================================================
// PUBLIC API - VERTEX CELLS
// ============================================================================

/**
 * Creates a vertex cell for a D2 node
 * Delegates to vertex-cell-builder module
 */
export function createVertexCell(
    node: D2Node,
    cellId: string,
    config: D2ToDrawioConfig,
    nextCellId: number,
    isContainer: boolean = false
): string | string[] {
    return buildVertex(node, cellId, config, nextCellId, isContainer);
}

// ============================================================================
// PUBLIC API - EDGE CELLS
// ============================================================================

/**
 * Creates an edge cell for a D2 edge
 * Delegates to edge-cell-builder module
 */
export function createEdgeCell(
    edge: D2Edge,
    cellId: string,
    sourceCellId: string,
    targetCellId: string,
    isBidirectional: boolean = false,
    isReturnEdge: boolean = false,
    isERD: boolean = false,
    isClassDiagram: boolean = false,
    outgoingIndex: number = 0,
    classExitX: number = 1,
    classEntryX: number = 0,
    classEntryY: number = 0.5,
    sourceBox?: BoundingBox,
    targetBox?: BoundingBox,
    edgeIndex: number = 0,
    totalEdges: number = 1
): string {
    return buildEdge(
        edge,
        cellId,
        sourceCellId,
        targetCellId,
        isBidirectional,
        isReturnEdge,
        isERD,
        isClassDiagram,
        outgoingIndex,
        classExitX,
        classEntryX,
        classEntryY,
        sourceBox,
        targetBox,
        edgeIndex,
        totalEdges
    );
}

// ============================================================================
// RE-EXPORTS
// ============================================================================

// Re-export commonly used functions for backward compatibility
export { createTextCell } from './vertex-cell-builder';

