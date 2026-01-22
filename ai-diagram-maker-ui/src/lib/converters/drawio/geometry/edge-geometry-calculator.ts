/**
 * Edge Geometry Calculator
 * Utilities for calculating edge connection points and geometry
 */

import type { D2Node } from '@/types/drawio';
import type { BoundingBox } from '../cells/cell-builder-types';

/**
 * Result of edge entry/exit point calculation
 */
export interface EdgeConnectionPoints {
    /** X position on source node (0 = left, 1 = right) */
    classExitX: number;
    /** X position on target node (0 = left, 1 = right) */
    classEntryX: number;
    /** Y position on target node (0 = top, 0.5 = middle, 1 = bottom) */
    classEntryY: number;
}

/**
 * Calculate the center point of a node
 */
function getNodeCenter(node: D2Node): { x: number; y: number } {
    return {
        x: (node.position?.x ?? 0) + (node.width ?? 0) / 2,
        y: (node.position?.y ?? 0) + (node.height ?? 0) / 2
    };
}

/**
 * Determine horizontal entry/exit points based on node positions
 */
function calculateHorizontalPoints(sourceCenterX: number, targetCenterX: number): {
    exitX: number;
    entryX: number;
} {
    // If target is to the left of source, exit left and enter right
    if (targetCenterX < sourceCenterX) {
        return { exitX: 0, entryX: 1 };
    }
    // Otherwise, exit right and enter left
    return { exitX: 1, entryX: 0 };
}

/**
 * Determine vertical entry point based on vertical distance
 * 
 * @param dy - Vertical distance from source to target
 * @returns Y position on target node (0.25 = upper quarter, 0.5 = middle, 0.75 = lower quarter)
 */
function calculateVerticalEntryPoint(dy: number): number {
    const VERTICAL_THRESHOLD = 80;

    if (Math.abs(dy) > VERTICAL_THRESHOLD) {
        // If target is significantly above, enter at upper quarter
        // If target is significantly below, enter at lower quarter
        return dy < 0 ? 0.25 : 0.75;
    }

    // Default to middle
    return 0.5;
}

/**
 * Calculate class diagram entry/exit points based on node positions
 * 
 * This determines where edges should connect to nodes in class diagrams
 * to create visually appealing and clear connections.
 * 
 * @param sourceNode - The source node of the edge
 * @param targetNode - The target node of the edge
 * @returns Object containing exit point on source and entry point on target
 */
export function calculateClassDiagramEntryPoints(
    sourceNode: D2Node,
    targetNode: D2Node
): EdgeConnectionPoints {
    const sourceCenter = getNodeCenter(sourceNode);
    const targetCenter = getNodeCenter(targetNode);

    // Calculate horizontal connection points
    const { exitX, entryX } = calculateHorizontalPoints(
        sourceCenter.x,
        targetCenter.x
    );

    // Calculate vertical entry point
    const dy = targetCenter.y - sourceCenter.y;
    const entryY = calculateVerticalEntryPoint(dy);

    return {
        classExitX: exitX,
        classEntryX: entryX,
        classEntryY: entryY
    };
}

/**
 * Create a bounding box object from a D2Node
 * 
 * @param node - The D2 node to create a bounding box for
 * @returns Bounding box with x, y, width, height, or undefined if node is null
 */
export function createBoundingBox(node: D2Node | undefined): {
    x: number;
    y: number;
    width: number;
    height: number;
} | undefined {
    if (!node) return undefined;

    return {
        x: node.position?.x ?? 0,
        y: node.position?.y ?? 0,
        width: node.width ?? 0,
        height: node.height ?? 0,
    };
}
