/**
 * Class Diagram Color Scheme Handler
 * Determines colors for class diagram elements based on D2 styles
 */

import type { D2Node } from '@/types/drawio';
import { DRAWIO_COLORS } from '@/lib/constants/drawio-constants';

/**
 * Color scheme for a class diagram cell
 */
export interface ClassColorScheme {
    headerBgColor: string;
    headerTextColor: string;
    innerBgColor: string;
    innerTextColor: string;
    borderColor: string;
}

/**
 * D2 default color constants
 */
const D2_DEFAULT_COLORS = {
    FILL: '#212121',
    STROKE: '#e0e0e0',
} as const;

/**
 * Checks if a node has custom fill color
 */
function hasCustomFillColor(node: D2Node): boolean {
    return !!(node.style?.fill && node.style.fill !== D2_DEFAULT_COLORS.FILL);
}

/**
 * Checks if a node has custom stroke color
 */
function hasCustomStrokeColor(node: D2Node): boolean {
    return !!(node.style?.stroke && node.style.stroke !== D2_DEFAULT_COLORS.STROKE);
}

/**
 * Extract fill color from node style, with fallback
 */
function extractFillColor(node: D2Node, hasCustomFill: boolean): string {
    if (hasCustomFill && node.style?.fill) {
        return node.style.fill;
    }
    return DRAWIO_COLORS.white;
}

/**
 * Extract stroke color from node style, with fallback
 */
function extractStrokeColor(node: D2Node, hasCustomStroke: boolean): string {
    if (hasCustomStroke && node.style?.stroke) {
        return node.style.stroke;
    }
    return DRAWIO_COLORS.black;
}

/**
 * Create color scheme for nodes with custom colors
 */
function createCustomColorScheme(node: D2Node, hasCustomFill: boolean, hasCustomStroke: boolean): ClassColorScheme {
    const fillColor = extractFillColor(node, hasCustomFill);
    const strokeColor = extractStrokeColor(node, hasCustomStroke);

    return {
        headerBgColor: fillColor,
        headerTextColor: strokeColor,
        innerBgColor: strokeColor,
        innerTextColor: fillColor,
        borderColor: strokeColor,
    };
}

/**
 * Create default color scheme for Draw.io class diagrams
 */
function createDefaultColorScheme(): ClassColorScheme {
    return {
        headerBgColor: DRAWIO_COLORS.classHeaderBg,
        headerTextColor: 'white',
        innerBgColor: DRAWIO_COLORS.white,
        innerTextColor: DRAWIO_COLORS.black,
        borderColor: DRAWIO_COLORS.black,
    };
}

/**
 * Class color scheme determiner
 * Analyzes D2 node styles and generates appropriate color schemes
 */
export class ClassColorSchemeProvider {
    /**
     * Determine class cell colors based on D2 custom colors or Draw.io defaults
     * 
     * If the node has custom fill or stroke colors, they are used in an inverted
     * scheme (fill becomes header background, stroke becomes inner background).
     * Otherwise, standard Draw.io class diagram colors are used.
     */
    public getColorScheme(node: D2Node): ClassColorScheme {
        const hasCustomFill = hasCustomFillColor(node);
        const hasCustomStroke = hasCustomStrokeColor(node);

        if (hasCustomFill || hasCustomStroke) {
            return createCustomColorScheme(node, hasCustomFill, hasCustomStroke);
        }

        return createDefaultColorScheme();
    }
}
