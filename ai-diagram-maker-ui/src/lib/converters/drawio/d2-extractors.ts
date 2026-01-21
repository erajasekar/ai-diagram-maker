/**
 * D2 diagram extraction utilities
 * Extract shapes and edges from D2 compiled JSON structure
 */

import type { D2Diagram, D2Node, D2Edge } from '@/types/drawio';
import { DEFAULT_DRAWIO_CONFIG } from '@/lib/constants/drawio-constants';

/**
 * D2 color palette mapping to hex colors
 * 
 * These color codes are from D2's standard color palette system.
 * D2 uses shorthand codes for common colors:
 * - B1-B7: Blue shades (from dark to light)
 * - N1-N7: Neutral/grayscale shades (from black to light gray)
 * 
 * Reference: https://d2lang.com/tour/style#colors
 * 
 * Usage in D2:
 *   shape.style.fill: "B3"  # Medium blue
 *   shape.style.stroke: "N2"  # Dark gray
 * 
 * This mapping allows us to convert D2's shorthand color codes to hex values
 * that Draw.io can understand. If a color is already in hex format (e.g., "#4caf50"),
 * it's used directly without conversion.
 */
const D2_COLOR_PALETTE: Record<string, string> = {
    'B1': '#0d47a1', // Blue
    'B2': '#1976d2',
    'B3': '#2196f3',
    'B4': '#42a5f5',
    'B5': '#64b5f6',
    'B6': '#90caf9',
    'B7': '#bbdefb',
    'N1': '#212121', // Neutral/Black
    'N2': '#424242',
    'N3': '#616161',
    'N4': '#757575',
    'N5': '#9e9e9e',
    'N6': '#bdbdbd',
    'N7': '#e0e0e0',
} as const;

/**
 * Convert D2 color to hex color for Draw.io
 * D2 uses color codes like "B1" or direct hex colors like "#4caf50"
 */
export function convertD2Color(color: string | undefined, defaultColor: string): string {
    if (!color) return defaultColor;

    // If it's already a hex color, return it
    if (color.startsWith('#')) return color;

    // Look up D2 color code in palette
    return D2_COLOR_PALETTE[color] || defaultColor;
}

/**
 * Build style object for a D2 shape
 */
function buildShapeStyle(shape: any): D2Node['style'] {
    return {
        fill: convertD2Color(shape.fill, '#dae8fc'),
        stroke: convertD2Color(shape.stroke, '#6c8ebf'),
        strokeWidth: shape.strokeWidth || shape['stroke-width'] || 2,
        opacity: shape.opacity || 1,
        'stroke-dash': shape.strokeDash || shape['stroke-dash'],
    };
}

/**
 * Check if edge has a custom stroke color (not D2's default)
 */
function hasCustomStrokeColor(stroke: string | undefined): boolean {
    if (!stroke) return false;

    // D2 default edge colors that should not be treated as custom
    const d2DefaultColors = ['#0d47a1', 'B1', '#1976d2', 'B2', '#000000'];
    return !d2DefaultColors.includes(stroke);
}

/**
 * Build style object for a D2 edge
 */
function buildEdgeStyle(conn: any): D2Edge['style'] {
    const hasCustomStroke = hasCustomStrokeColor(conn.stroke);

    return {
        ...(hasCustomStroke ? {
            stroke: conn.stroke.startsWith('#') ? conn.stroke : convertD2Color(conn.stroke, conn.stroke)
        } : {}),
        strokeWidth: conn.strokeWidth || conn['stroke-width'] || 2,
        opacity: conn.opacity || 1,
        'stroke-dash': conn.strokeDash || conn['stroke-dash'],
    };
}

/**
 * Extract a single shape node from D2 shape data
 */
function extractShapeNode(shape: any): D2Node | null {
    if (!shape || !shape.id) return null;

    // Check for markdown content (D2 uses language: "markdown")
    const isMarkdown = shape.language === 'markdown';
    const labelText = shape.label || shape.id;

    const node: D2Node = {
        id: shape.id,
        label: labelText,
        shape: shape.type || 'rectangle',
        style: buildShapeStyle(shape),
        position: shape.pos || { x: 0, y: 0 },
        width: shape.width || DEFAULT_DRAWIO_CONFIG.defaultWidth,
        height: shape.height || DEFAULT_DRAWIO_CONFIG.defaultHeight,
        fields: shape.fields || [],
        methods: shape.methods || [],
        columns: shape.columns || [],
        labelPosition: shape.labelPosition,
    };

    // Preserve markdown content if present
    if (isMarkdown && labelText) {
        node.markdownContent = labelText;
    }

    return node;
}

/**
 * Extract a single edge connection from D2 connection data
 */
function extractEdgeConnection(conn: any): D2Edge | null {
    if (!conn || !conn.src || !conn.dst) return null;

    // D2 uses snake_case for arrow properties
    const srcArrow = conn.src_arrow || conn.srcArrow;
    const dstArrow = conn.dst_arrow || conn.dstArrow;

    return {
        id: conn.id || `${conn.src}-${conn.dst}`,
        source: conn.src,
        target: conn.dst,
        label: conn.label || '',
        isCurve: conn.isCurve ?? false,
        borderRadius: conn.borderRadius,
        route: conn.route || [],
        srcArrow: srcArrow,
        dstArrow: dstArrow,
        style: buildEdgeStyle(conn),
    };
}

/**
 * Extract shapes and edges from D2 diagram structure
 * D2 stores shapes in a 'shapes' array and connections in a 'connections' array
 */
export function extractShapesAndEdges(d2Diagram: D2Diagram): {
    shapes: D2Node[];
    edges: D2Edge[];
} {
    const shapes: D2Node[] = [];
    const edges: D2Edge[] = [];
    const diagramData: any = d2Diagram;

    // Extract shapes from D2's shapes array
    if (Array.isArray(diagramData.shapes)) {
        diagramData.shapes.forEach((shape: any) => {
            const node = extractShapeNode(shape);
            if (node) {
                shapes.push(node);
            }
        });
    }

    // Extract connections from D2's connections array
    if (Array.isArray(diagramData.connections)) {
        diagramData.connections.forEach((conn: any) => {
            const edge = extractEdgeConnection(conn);
            if (edge) {
                edges.push(edge);
            }
        });
    }

    return { shapes, edges };
}
