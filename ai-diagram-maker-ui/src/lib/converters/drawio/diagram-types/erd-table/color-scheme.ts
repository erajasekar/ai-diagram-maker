/**
 * ERD Table Color Scheme Handler
 * Determines colors for ERD table elements
 */

import { DRAWIO_COLORS, ERD_TABLE_CONSTANTS } from '@/lib/constants/drawio-constants';

/**
 * ERD table color scheme
 */
export interface ErdTableColorScheme {
    fillColor: string;
    strokeColor: string;
    rowFillColor: string;
    headerTextColor: string;
    fieldTextColor: string;
}

/**
 * Checks if a stroke color is a default/standard color
 */
function isDefaultStrokeColor(strokeColor: string): boolean {
    const normalized = strokeColor.toLowerCase();
    return (
        normalized === ERD_TABLE_CONSTANTS.defaultFillColor.toLowerCase() ||
        normalized === DRAWIO_COLORS.lightGray.toLowerCase()
    );
}

/**
 * Determine row fill color based on stroke color
 * Uses stroke color for rows unless it's a default color
 */
export function determineRowFillColor(strokeColor: string): string {
    if (strokeColor && !isDefaultStrokeColor(strokeColor)) {
        return strokeColor;
    }
    return DRAWIO_COLORS.white;
}

/**
 * ERD table color scheme provider
 * Determines appropriate colors for ERD table elements
 */
export class ErdTableColorSchemeProvider {
    /**
     * Get color scheme for an ERD table based on custom styles
     * 
     * ERD tables use an inverted color scheme:
     * - Fill color becomes header background
     * - Stroke color becomes row background and header text
     * - Fill color becomes field text
     */
    public getColorScheme(
        customFillColor?: string,
        customStrokeColor?: string
    ): ErdTableColorScheme {
        const fillColor = customFillColor || ERD_TABLE_CONSTANTS.defaultFillColor;
        const strokeColor = customStrokeColor || ERD_TABLE_CONSTANTS.defaultStrokeColor;
        const rowFillColor = determineRowFillColor(strokeColor);

        return {
            fillColor,
            strokeColor,
            rowFillColor,
            headerTextColor: strokeColor,
            fieldTextColor: fillColor,
        };
    }
}
