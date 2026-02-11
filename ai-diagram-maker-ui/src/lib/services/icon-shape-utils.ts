/**
 * Utility functions for icon shape optimization
 * Reusable logic for determining when to show shape hints
 */

import { ICON_SHAPE_CONFIG, type ProtectedShape } from '@/lib/constants/icon-shape-config';

/**
 * Determine if the icon shape hint should be shown
 * 
 * @param hasIcon - Whether the node has an icon
 * @param currentShape - Current shape of the node
 * @param isStructuredDiagram - Whether the diagram is structured (nested)
 * @returns true if hint should be shown
 */
export function shouldShowIconShapeHint(
    hasIcon: boolean,
    currentShape: string | undefined,
    isStructuredDiagram: boolean = false
): boolean {
    return (
        ICON_SHAPE_CONFIG.ENABLE_EDIT_HINTS &&
        hasIcon && // Node has icon
        currentShape !== 'image' && // Not already using image shape
        !isStructuredDiagram && // Not in structured diagram
        !(currentShape && ICON_SHAPE_CONFIG.PROTECTED_SHAPES.includes(currentShape as ProtectedShape)) // Not protected shape
    );
}
