/**
 * Shape utility functions for diagram conversion
 */

import type { D2Node } from '@/types/drawio';

/**
 * Detect if a shape is a square
 * D2 compiles "square" to "rectangle" with equal width/height
 * 
 * @param node - D2 node to check
 * @param shapeName - Optional explicit shape name (defaults to node.shape)
 * @returns true if the shape should render as a square
 */
export function isSquareShape(node: D2Node, shapeName?: string): boolean {
    const d2ShapeName = shapeName || node.shape || 'rectangle';

    // Either explicit shape name OR rectangle with equal dimensions
    return d2ShapeName === 'square' ||
        (d2ShapeName === 'rectangle' && node.width === node.height);
}
