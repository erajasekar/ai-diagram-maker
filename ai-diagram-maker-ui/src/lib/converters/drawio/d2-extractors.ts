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
 * D2 color converter - handles color code to hex conversion
 */
export class D2ColorConverter {
    private static readonly DEFAULT_EDGE_COLORS = ['#0d47a1', 'B1', '#1976d2', 'B2', '#000000'];

    /**
     * Convert D2 color to hex color for Draw.io
     * D2 uses color codes like "B1" or direct hex colors like "#4caf50"
     */
    public convert(color: string | undefined, defaultColor: string): string {
        if (!color) return defaultColor;

        // If it's already a hex color, return it
        if (color.startsWith('#')) return color;

        // Look up D2 color code in palette
        return D2_COLOR_PALETTE[color] || defaultColor;
    }

    /**
     * Check if edge has a custom stroke color (not D2's default)
     */
    public isCustomStrokeColor(stroke: string | undefined): boolean {
        if (!stroke) return false;
        return !D2ColorConverter.DEFAULT_EDGE_COLORS.includes(stroke);
    }
}

/**
 * Style builder for D2 shapes
 */
class ShapeStyleBuilder {
    constructor(private readonly colorConverter: D2ColorConverter) { }

    public build(shape: any): D2Node['style'] {
        return {
            fill: this.colorConverter.convert(shape.fill, '#dae8fc'),
            stroke: this.colorConverter.convert(shape.stroke, '#6c8ebf'),
            strokeWidth: shape.strokeWidth || shape['stroke-width'] || 2,
            opacity: shape.opacity || 1,
            'stroke-dash': shape.strokeDash || shape['stroke-dash'],
        };
    }
}

/**
 * Style builder for D2 edges
 */
class EdgeStyleBuilder {
    constructor(private readonly colorConverter: D2ColorConverter) { }

    public build(conn: any): D2Edge['style'] {
        const hasCustomStroke = this.colorConverter.isCustomStrokeColor(conn.stroke);

        return {
            ...(hasCustomStroke ? {
                stroke: conn.stroke.startsWith('#') ? conn.stroke : this.colorConverter.convert(conn.stroke, conn.stroke)
            } : {}),
            strokeWidth: conn.strokeWidth || conn['stroke-width'] || 2,
            opacity: conn.opacity || 1,
            'stroke-dash': conn.strokeDash || conn['stroke-dash'],
        };
    }
}

/**
 * Extracts shape nodes from D2 shape data
 */
export class ShapeNodeExtractor {
    private readonly shapeStyleBuilder: ShapeStyleBuilder;

    constructor(colorConverter: D2ColorConverter) {
        this.shapeStyleBuilder = new ShapeStyleBuilder(colorConverter);
    }

    /**
     * Extract a single shape node from D2 shape data
     */
    public extract(shape: any): D2Node | null {
        if (!shape || !shape.id) return null;

        // Check for markdown content (D2 uses language: "markdown")
        const language = typeof shape.language === 'string' ? shape.language.toLowerCase() : '';
        const isMarkdown = language === 'markdown' || language === 'md';
        const labelText = shape.label || shape.id;

        const node: D2Node = {
            id: shape.id,
            label: labelText,
            shape: shape.type || 'rectangle',
            style: this.shapeStyleBuilder.build(shape),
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
     * Extract multiple shape nodes from array
     */
    public extractAll(shapes: any[]): D2Node[] {
        return shapes
            .map(shape => this.extract(shape))
            .filter((node): node is D2Node => node !== null);
    }
}

/**
 * Extracts edge connections from D2 connection data
 */
export class EdgeConnectionExtractor {
    private readonly edgeStyleBuilder: EdgeStyleBuilder;

    constructor(colorConverter: D2ColorConverter) {
        this.edgeStyleBuilder = new EdgeStyleBuilder(colorConverter);
    }

    /**
     * Extract a single edge connection from D2 connection data
     */
    public extract(conn: any): D2Edge | null {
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
            style: this.edgeStyleBuilder.build(conn),
        };
    }

    /**
     * Extract multiple edge connections from array
     */
    public extractAll(connections: any[]): D2Edge[] {
        return connections
            .map(conn => this.extract(conn))
            .filter((edge): edge is D2Edge => edge !== null);
    }
}

/**
 * Main extractor for D2 diagram data
 */
export class DiagramDataExtractor {
    private readonly shapeExtractor: ShapeNodeExtractor;
    private readonly edgeExtractor: EdgeConnectionExtractor;

    constructor() {
        const colorConverter = new D2ColorConverter();
        this.shapeExtractor = new ShapeNodeExtractor(colorConverter);
        this.edgeExtractor = new EdgeConnectionExtractor(colorConverter);
    }

    /**
     * Extract shapes and edges from D2 diagram structure
     * D2 stores shapes in a 'shapes' array and connections in a 'connections' array
     */
    public extract(d2Diagram: D2Diagram): { shapes: D2Node[]; edges: D2Edge[] } {
        const diagramData: any = d2Diagram;

        const shapes = Array.isArray(diagramData.shapes)
            ? this.shapeExtractor.extractAll(diagramData.shapes)
            : [];

        const edges = Array.isArray(diagramData.connections)
            ? this.edgeExtractor.extractAll(diagramData.connections)
            : [];

        return { shapes, edges };
    }
}

/**
 * Legacy function for backward compatibility
 * @deprecated Use DiagramDataExtractor class instead
 */
export function extractShapesAndEdges(d2Diagram: D2Diagram): {
    shapes: D2Node[];
    edges: D2Edge[];
} {
    const extractor = new DiagramDataExtractor();
    return extractor.extract(d2Diagram);
}

/**
 * Legacy function for backward compatibility
 * @deprecated Use D2ColorConverter class instead
 */
export function convertD2Color(color: string | undefined, defaultColor: string): string {
    const converter = new D2ColorConverter();
    return converter.convert(color, defaultColor);
}
