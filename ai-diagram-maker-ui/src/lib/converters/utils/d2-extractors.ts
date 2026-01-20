/**
 * D2 diagram extraction utilities
 * Extract shapes and edges from D2 compiled JSON structure
 */

import type { D2Diagram, D2Node, D2Edge } from '@/types/drawio';
import { DEFAULT_DRAWIO_CONFIG } from '@/lib/constants/drawio-constants';

/**
 * Convert D2 color to hex color for Draw.io
 * D2 uses color codes like "B1" or direct hex colors like "#4caf50"
 */
export function convertD2Color(color: string | undefined, defaultColor: string): string {
    if (!color) return defaultColor;

    // If it's already a hex color, return it
    if (color.startsWith('#')) return color;

    // D2 color palette mapping (simplified - these are approximations)
    const d2ColorMap: Record<string, string> = {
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
    };

    return d2ColorMap[color] || defaultColor;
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

    console.log('D2 Diagram structure:', JSON.stringify(d2Diagram, null, 2));

    // D2 diagram structure (actual format from @terrastruct/d2):
    // - shapes: array of shape objects with id, type, pos, width, height, label, fill, stroke, etc.
    // - connections: array of connection objects with src, dst, label, stroke, etc.

    const diagramData: any = d2Diagram;

    // Extract shapes from D2's shapes array
    if (Array.isArray(diagramData.shapes)) {
        diagramData.shapes.forEach((shape: any) => {
            if (shape && shape.id) {
                // Check for markdown content in the shape's attributes or label
                // D2 uses language: "markdown" to indicate markdown content
                const isMarkdown = shape.language === 'markdown';
                const labelText = shape.label || shape.id;

                const node: D2Node = {
                    id: shape.id,
                    label: labelText,
                    shape: shape.type || 'rectangle', // D2 uses 'type' for shape
                    style: {
                        fill: convertD2Color(shape.fill, '#dae8fc'),
                        stroke: convertD2Color(shape.stroke, '#6c8ebf'),
                        strokeWidth: shape.strokeWidth || shape['stroke-width'] || 2,
                        opacity: shape.opacity || 1,
                        'stroke-dash': shape.strokeDash || shape['stroke-dash'],
                    },
                    position: shape.pos || { x: 0, y: 0 },
                    width: shape.width || DEFAULT_DRAWIO_CONFIG.defaultWidth,
                    height: shape.height || DEFAULT_DRAWIO_CONFIG.defaultHeight,
                    fields: shape.fields || [],
                    methods: shape.methods || [],
                    columns: shape.columns || [],
                    labelPosition: shape.labelPosition, // Capture D2's label position
                };

                // Preserve markdown content if present (when language is markdown)
                if (isMarkdown && labelText) {
                    node.markdownContent = labelText;
                }

                shapes.push(node);
            }
        });
    }

    // Extract connections from D2's connections array
    if (Array.isArray(diagramData.connections)) {
        diagramData.connections.forEach((conn: any) => {
            if (conn && conn.src && conn.dst) {
                // D2 uses snake_case for arrow properties
                const srcArrow = conn.src_arrow || conn.srcArrow;
                const dstArrow = conn.dst_arrow || conn.dstArrow;

                // Build style object - only include stroke if it's NOT D2's default color
                // D2 default edge colors: #0d47a1 (blue), #1976d2 (lighter blue), #000000 (black)
                const hasCustomStroke = conn.stroke &&
                    conn.stroke !== '#0d47a1' &&
                    conn.stroke !== 'B1' &&
                    conn.stroke !== '#1976d2' &&
                    conn.stroke !== 'B2' &&
                    conn.stroke !== '#000000';

                const edge: D2Edge = {
                    id: conn.id || `${conn.src}-${conn.dst}`,
                    source: conn.src,
                    target: conn.dst,
                    label: conn.label || '',
                    isCurve: conn.isCurve ?? false,
                    borderRadius: conn.borderRadius,
                    route: conn.route || [],
                    // D2 provides src_arrow/dst_arrow as empty string for undirected, or arrow type for directed
                    // Store exactly what D2 provides (don't default to 'none')
                    srcArrow: srcArrow,
                    dstArrow: dstArrow,
                    style: {
                        // Only include stroke if it's a custom color (not D2's default)
                        ...(hasCustomStroke ? {
                            stroke: conn.stroke.startsWith('#') ? conn.stroke : convertD2Color(conn.stroke, conn.stroke)
                        } : {}),
                        strokeWidth: conn.strokeWidth || conn['stroke-width'] || 2,
                        opacity: conn.opacity || 1,
                        'stroke-dash': conn.strokeDash || conn['stroke-dash'],
                    },
                };
                edges.push(edge);
            }
        });
    }

    console.log(`Extracted ${shapes.length} shapes and ${edges.length} edges from D2 diagram`);
    console.log('Shapes:', shapes);
    console.log('Edges:', edges);

    return { shapes, edges };
}
