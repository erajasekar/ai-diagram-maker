/**
 * Edge cell builder for Draw.io
 * Handles creation of all edge/connection types
 */

import type { D2Edge } from '@/types/drawio';
import type { BoundingBox, EdgeContext } from './cell-builder-types';
import { ERDEdgeBuilder } from './edge-builders/erd-edge-builder';
import { ClassDiagramEdgeBuilder } from './edge-builders/class-diagram-edge-builder';
import { FlowchartEdgeBuilder } from './edge-builders/flowchart-edge-builder';

// ============================================================================
// EDGE CELL FACTORY
// ============================================================================

/**
 * Main entry point for creating edge cells
 * Delegates to specialized handlers based on diagram type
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
    const context: EdgeContext = {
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
        totalEdges,
    };

    if (isERD) {
        return new ERDEdgeBuilder(context).build();
    }

    if (isClassDiagram) {
        return new ClassDiagramEdgeBuilder(context).build();
    }

    return new FlowchartEdgeBuilder(context).build();
}
