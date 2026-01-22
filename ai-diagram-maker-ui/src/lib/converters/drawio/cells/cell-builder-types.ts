/**
 * Type definitions for Draw.io cell builders
 * Contains interfaces and types used across vertex and edge cell creation
 */

import type { D2Edge } from '@/types/drawio';
import type { DrawioArrowType, DrawioArrowFill } from '@/lib/constants/drawio-constants';

/**
 * Cell position and dimensions in Draw.io coordinate space
 */
export interface CellDimensions {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Bounding box for shape positioning and port calculations
 */
export interface BoundingBox {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Connection port coordinates (normalized 0-1) for edge endpoints
 */
export interface ConnectionPorts {
    exitX: number;
    exitY: number;
    entryX: number;
    entryY: number;
}

/**
 * Arrow configuration for edge styling
 * Uses typed constants to ensure valid arrow types and fill values
 */
export interface ArrowConfiguration {
    startArrowType: DrawioArrowType;
    endArrowType: DrawioArrowType;
    startFill: DrawioArrowFill;
    endFill: DrawioArrowFill;
}

/**
 * Complete context for edge cell creation
 * Contains all parameters needed by edge builders
 */
export interface EdgeContext {
    edge: D2Edge;
    cellId: string;
    sourceCellId: string;
    targetCellId: string;
    isBidirectional: boolean;
    isReturnEdge: boolean;
    isERD: boolean;
    isClassDiagram: boolean;
    outgoingIndex: number;
    classExitX: number;
    classEntryX: number;
    classEntryY: number;
    sourceBox?: BoundingBox;
    targetBox?: BoundingBox;
    edgeIndex: number;
    totalEdges: number;
}
