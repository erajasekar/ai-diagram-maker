/**
 * Diagram selection highlight constants
 * Mermaid-style highlighting with theme-aligned colors and thin width
 */

/** Highlight color - green-500, matches editor range highlight and app theme */
export const DIAGRAM_HIGHLIGHT_COLOR = '#22c55e';

/** Highlight stroke/outline width in px - thin, Mermaid-like */
export const DIAGRAM_HIGHLIGHT_WIDTH = 2;

/** Edge/connection highlight stroke width - thicker for visibility */
export const DIAGRAM_EDGE_HIGHLIGHT_WIDTH = 4;

/** Filter for shape glow (drop-shadow) */
export const DIAGRAM_HIGHLIGHT_FILTER = `drop-shadow(0 0 0 ${DIAGRAM_HIGHLIGHT_WIDTH}px ${DIAGRAM_HIGHLIGHT_COLOR}) drop-shadow(0 0 4px ${DIAGRAM_HIGHLIGHT_COLOR})`;
