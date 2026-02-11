/**
 * Utility functions for icon shape optimization
 * Reusable logic for determining when to show shape hints
 */

import { ICON_SHAPE_CONFIG, type ProtectedShape } from '@/lib/constants/icon-shape-config';
import { isNodeNested, hasChildren } from './icon-shape-optimizer';
import type { D2Node } from '@/lib/d2-parser/types';

/**
 * Determine if the icon shape hint should be shown
 * 
 * NEW Structure-Based Logic:
 * - Show hint ONLY for containers or nested nodes (they need manual control)
 * - Hide hint for standalone/leaf nodes (they auto-apply shape:image)
 * 
 * @param hasIcon - Whether the node has an icon
 * @param currentShape - Current shape of the node
 * @param isContainer - Whether the node is a container (has children)
 * @param isNested - Whether the node is nested (part of parent hierarchy)
 * @returns true if hint should be shown
 */
export function shouldShowIconShapeHint(
    hasIcon: boolean,
    currentShape: string | undefined,
    isContainer: boolean,
    isNested: boolean
): boolean {
    // Show hint only if optimization is enabled
    if (!ICON_SHAPE_CONFIG.ENABLE_EDIT_HINTS) {
        return false;
    }

    // Node must have an icon
    if (!hasIcon) {
        return false;
    }

    // Don't show hint if already using image shape
    if (currentShape === 'image') {
        return false;
    }

    // Don't show hint for protected shapes
    if (currentShape && ICON_SHAPE_CONFIG.PROTECTED_SHAPES.includes(currentShape as ProtectedShape)) {
        return false;
    }

    // Show hint ONLY for nested leaf nodes (not containers)
    // - Nested leaf nodes: Need manual control to decide if they want shape:image
    // - Containers: Should NOT show hint even with icons (icons may be from children)
    // - Standalone/leaf nodes: Auto-apply shape:image (don't need hint)
    return isNested && !isContainer;
}

/**
 * Calculate hint visibility for a node (reusable across components)
 * Analyzes node structure and determines if hint should be shown
 * 
 * @param node - The D2 node to analyze
 * @param d2Code - Full D2 code for structure analysis
 * @returns Object with shouldShowHint flag and analysis details
 */
export function calculateHintVisibility(
    node: D2Node,
    d2Code?: string
): { shouldShowHint: boolean; isContainer: boolean; isNested: boolean } {
    const hasIcon = !!node.icon;
    const currentShape = (node.shape as string) || 'rectangle';
    
    // Determine structure: container (has children) or nested (part of hierarchy)
    const isContainer = !!(node.nestedChildren && node.nestedChildren.length > 0);
    const isNested = d2Code ? isNodeNested(d2Code, node.id) : false;
    
    const shouldShowHint = shouldShowIconShapeHint(
        hasIcon,
        currentShape,
        isContainer,
        isNested
    );
    
    return { shouldShowHint, isContainer, isNested };
}

/**
 * Calculate hint visibility for a child node in accordion (reusable)
 * Uses D2 code analysis for accurate container detection
 * 
 * @param child - The child D2 node
 * @param childId - The ID of the child node
 * @param d2Code - Full D2 code for structure analysis
 * @returns Object with shouldShowHint flag and analysis details
 */
export function calculateChildHintVisibility(
    child: D2Node,
    childId: string,
    d2Code?: string
): { shouldShowHint: boolean; isChildContainer: boolean } {
    const hasIcon = !!child.icon;
    const currentShape = (child.shape as string) || 'rectangle';
    
    // Use D2 code analysis for accurate container detection (nestedChildren may not be populated)
    const isChildContainer = d2Code ? hasChildren(d2Code, childId) : false;
    const isNested = true; // Child nodes are always nested by definition
    
    const shouldShowHint = shouldShowIconShapeHint(
        hasIcon,
        currentShape,
        isChildContainer,
        isNested
    );
    
    return { shouldShowHint, isChildContainer };
}
