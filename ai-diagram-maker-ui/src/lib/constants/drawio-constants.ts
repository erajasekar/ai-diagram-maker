/**
 * Constants for Draw.io export
 * Contains default styles, shapes, and XML templates for mxGraph format
 */

/**
 * Default configuration for D2 to Draw.io conversion
 */
export const DEFAULT_DRAWIO_CONFIG = {
    defaultWidth: 120,
    defaultHeight: 60,
    horizontalSpacing: 80,
    verticalSpacing: 80,
} as const;

/**
 * Draw.io default shape styles
 * Based on mxGraph style format: property=value;property=value;
 */
export const DRAWIO_SHAPE_STYLES = {
    // Rectangle (default)
    rectangle: 'rounded=0;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;',

    // Rounded Rectangle
    roundedRectangle: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;arcSize=10;',

    // Circle/Ellipse
    circle: 'ellipse;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;aspect=fixed;',

    // Diamond (decision)
    diamond: 'rhombus;whiteSpace=wrap;html=1;fillColor=#fff2cc;strokeColor=#d6b656;',

    // Parallelogram
    parallelogram: 'shape=parallelogram;perimeter=parallelogramPerimeter;whiteSpace=wrap;html=1;fillColor=#e1d5e7;strokeColor=#9673a6;',

    // Hexagon
    hexagon: 'shape=hexagon;perimeter=hexagonPerimeter2;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;',

    // Cylinder (database)
    cylinder: 'shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=15;fillColor=#f8cecc;strokeColor=#b85450;',

    // Document
    document: 'shape=document;whiteSpace=wrap;html=1;boundedLbl=1;fillColor=#e1d5e7;strokeColor=#9673a6;',

    // Cloud
    cloud: 'ellipse;shape=cloud;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;',

    // Default/Unknown
    default: 'rounded=1;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;',
} as const;

/**
 * D2 shape to Draw.io shape mapping
 */
export const D2_TO_DRAWIO_SHAPE_MAP: Record<string, keyof typeof DRAWIO_SHAPE_STYLES> = {
    // D2 shape names -> Draw.io style keys
    rectangle: 'rectangle',
    square: 'rectangle',
    page: 'rectangle',
    parallelogram: 'parallelogram',
    document: 'document',
    cylinder: 'cylinder',
    queue: 'cylinder',
    package: 'rectangle',
    step: 'parallelogram',
    callout: 'roundedRectangle',
    stored_data: 'cylinder',
    person: 'roundedRectangle',
    diamond: 'diamond',
    oval: 'circle',
    circle: 'circle',
    hexagon: 'hexagon',
    cloud: 'cloud',
};

/**
 * Draw.io edge styles
 */
export const DRAWIO_EDGE_STYLES = {
    // Straight line (default) - with arrow
    straight: 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=classic;endFill=1;',

    // Curved line with arrow
    curved: 'edgeStyle=orthogonalEdgeStyle;rounded=1;orthogonalLoop=1;jettySize=auto;html=1;curved=1;endArrow=classic;endFill=1;',

    // Dashed line with arrow
    dashed: 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;dashed=1;endArrow=classic;endFill=1;',

    // Dotted line with arrow
    dotted: 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;dashed=1;dashPattern=1 4;endArrow=classic;endFill=1;',

    // Arrow
    arrow: 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=classic;endFill=1;',

    // Default - orthogonal with arrow
    default: 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=classic;endFill=1;strokeWidth=2;',
} as const;

/**
 * XML Header for Draw.io file
 */
export const DRAWIO_XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>';

/**
 * Escape XML special characters
 */
export function escapeXml(text: string): string {
    if (!text) return '';
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

/**
 * Generate Draw.io style string from D2 style properties
 */
export function generateDrawioStyle(
    baseStyle: string,
    d2Style?: {
        fill?: string;
        stroke?: string;
        strokeWidth?: number;
        fontSize?: number;
        opacity?: number;
        'stroke-dash'?: number | string;
        [key: string]: string | number | undefined;
    }
): string {
    let style = baseStyle;

    if (d2Style) {
        if (d2Style.fill) {
            // Remove existing fillColor and add new one
            style = style.replace(/fillColor=[^;]+;/, '');
            style += `fillColor=${d2Style.fill};`;
        }

        if (d2Style.stroke) {
            // Remove existing strokeColor and add new one
            style = style.replace(/strokeColor=[^;]+;/, '');
            style += `strokeColor=${d2Style.stroke};`;
        }

        if (d2Style.strokeWidth !== undefined) {
            style += `strokeWidth=${d2Style.strokeWidth};`;
        }

        if (d2Style.fontSize !== undefined) {
            style += `fontSize=${d2Style.fontSize};`;
        }

        if (d2Style.opacity !== undefined) {
            style += `opacity=${Math.round(d2Style.opacity * 100)};`;
        }

        // Handle stroke-dash property for dashed lines
        if (d2Style['stroke-dash'] !== undefined) {
            const dashValue = d2Style['stroke-dash'];
            style += `dashed=1;dashPattern=${dashValue} ${dashValue};`;
        }
    }

    return style;
}
