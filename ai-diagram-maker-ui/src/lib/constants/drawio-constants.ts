/**
 * Constants for Draw.io export
 * Contains default styles, shapes, and XML templates for mxGraph format
 */

import { MxCellVertex, MxCellEdge, MxGeometry } from '../converters/drawio/xml/xml-elements';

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
 * Draw.io XML metadata constants
 */
export const DRAWIO_XML_METADATA = {
    host: 'app.diagrams.net',
    agent: 'D2 Diagram Maker',
    version: '24.0.0',
    diagramName: 'Page-1',
    diagramId: 'page-1',
} as const;

/**
 * Draw.io canvas/viewport settings
 */
export const DRAWIO_CANVAS_SETTINGS = {
    dx: 1434,
    dy: 844,
    grid: 1,
    gridSize: 10,
    pageWidth: 827,  // A4 width
    pageHeight: 1169, // A4 height
} as const;

/**
 * Common color constants
 */
export const DRAWIO_COLORS = {
    white: '#FFFFFF',
    black: '#000000',
    lightGray: '#E0E0E0',
    darkGray: '#666666',
    lightYellow: '#FFFFCC',
    classHeaderBg: '#1B2A41',
    sequenceParticipantBg: '#C5CAE9',
    sequenceTitleBg: '#FFF9C4',
} as const;

/**
 * Font size constants
 */
export const DRAWIO_FONT_SIZES = {
    title: 13,
    normal: 11,
    tableHeader: 13,
    tableField: 11,
    classBox: 11,
} as const;

/**
 * ERD table constants
 */
export const ERD_TABLE_CONSTANTS = {
    defaultWidth: 300,
    rowHeight: 24,
    headerHeight: 26,
    fieldLabelPadding: 60,
    defaultFillColor: '#000000',
    defaultStrokeColor: '#000000',
    rowStrokeColor: '#E0E0E0',
    headerFontColor: '#FFFFFF',
    fieldFontColor: '#000000',
    spacingLeft: 10,
    spacingRight: 10,
} as const;

export const ERD_TABLE_WIDTH_CONSTANTS = {
    // Approximate Draw.io font metrics similar to the legacy converter.
    charWidth: 6.6,
    padding: 110,
    minWidth: 260,
    maxWidth: 560,
    minChars: 12,
} as const;

/**
 * Class diagram constants
 */
export const CLASS_DIAGRAM_CONSTANTS = {
    minWidth: 150,
    maxWidth: 220,
    charWidth: 6.2,
    padding: 26,
    headerHeight: 26,
    rowHeight: 18,
    hrHeight: 10,
    marginX: 70,
    marginY: 110,
    scaleMin: 0.25,
    scaleMax: 0.9,
    titleWidth: 360,
    titleHeight: 40,
    minHeight: 90,
    maxHeight: 320,
} as const;

/**
 * Sequence diagram constants
 */
export const SEQUENCE_DIAGRAM_CONSTANTS = {
    participantSpacing: 150,
    participantWidth: 80,
    participantHeight: 50,
    startX: 40,
    startY: 145,
    messageStartY: 260,
    messageSpacing: 70,
    titleHeight: 110,
    lifelineBottomPadding: 10,
    // Layout offsets
    titleXOffset: 25,
    titleWidthAdjustment: 25,
    titleToParticipantsSpacing: 15,
    participantsToMessagesSpacing: 65,
    lifelineEndpointRadius: 5,
    lifelineEndpointSize: 10,
    messageGeometrySize: 50,
} as const;

/**
 * Geometry normalization constants
 */
export const GEOMETRY_CONSTANTS = {
    minMargin: 20,
} as const;

export const EDGE_GEOMETRY_CONSTANTS = {
    defaultWaypointLimit: 3,
    defaultExitDx: 0,
    defaultExitDy: 0,
    defaultEntryDx: 0,
    defaultEntryDy: 0,
} as const;

export const ERD_EDGE_CONSTANTS = {
    fallbackExit: { x: 1, y: 0.25 },
    fallbackEntry: { x: 0, y: 0.25 },
} as const;

/**
 * Container/Layer diagram constants
 */
export const CONTAINER_CONSTANTS = {
    labelTopSpacing: 2,
} as const;

/**
 * Reusable style fragments for Draw.io XML
 */
export const STYLE_FRAGMENTS = {
    aspectFixed: 'aspect=fixed;',
    alignCenterTop: 'align=center;verticalAlign=top;',
    alignCenterMiddle: 'align=center;verticalAlign=middle;',
    alignLeftTop: 'align=left;verticalAlign=top;',
    withSpacingLeftTop: (left: number = 10, top: number = 10) => `spacingLeft=${left};spacingTop=${top};`,
} as const;

/**
 * D2 compiler constants
 */
export const D2_COMPILER_CONSTANTS = {
    defaultDebounceMs: 300,
} as const;

/**
 * Edge styling constants
 */
export const EDGE_STYLE_CONSTANTS = {
    defaultStrokeWidth: 2,
    fontSize: 11,
    fontStyle: 0,
    spreadYValues: [0.2, 0.5, 0.8, 0.35, 0.65],
} as const;

/**
 * Draw.io arrow types
 * Defines all supported arrow head styles for edges
 */
export const DRAWIO_ARROW_TYPES = {
    NONE: 'none',
    CLASSIC: 'classic',
    OPEN: 'open',
    BLOCK: 'block',
    DIAMOND: 'diamond',
    OVAL: 'oval',
} as const;

export type DrawioArrowType = typeof DRAWIO_ARROW_TYPES[keyof typeof DRAWIO_ARROW_TYPES];

/**
 * Draw.io arrow fill values
 * Controls whether arrow heads are filled or hollow
 */
export const DRAWIO_ARROW_FILL = {
    HOLLOW: '0',
    FILLED: '1',
} as const;

export type DrawioArrowFill = typeof DRAWIO_ARROW_FILL[keyof typeof DRAWIO_ARROW_FILL];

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

/**
 * Build mxCell geometry XML string
 * @deprecated Use MxGeometry class instead
 */
export function buildGeometryXml(x: number, y: number, width: number, height: number): string {
    return new MxGeometry().absolute(x, y, width, height).build();
}

/**
 * Build basic mxCell vertex XML
 * @deprecated Use MxCellVertex class instead
 */
export function buildVertexCellXml(
    id: string,
    value: string,
    style: string,
    x: number,
    y: number,
    width: number,
    height: number,
    parent: string = '1'
): string {
    return new MxCellVertex()
        .id(id)
        .value(escapeXml(value))
        .style(style)
        .parent(parent)
        .withGeometry(x, y, width, height)
        .build();
}

/**
 * Build basic mxCell edge XML
 * @deprecated Use MxCellEdge class instead
 */
export function buildEdgeCellXml(
    id: string,
    value: string,
    style: string,
    source: string,
    target: string,
    geometryContent: string = '<mxGeometry relative="1" as="geometry"/>'
): string {
    // For backward compatibility, if geometry is provided as string and is not the default,
    // we need to build the XML manually
    if (geometryContent !== '<mxGeometry relative="1" as="geometry"/>') {
        // Custom geometry string provided - use manual XML construction
        const escapedValue = escapeXml(value);
        return `        <mxCell id="${id}" value="${escapedValue}" style="${style}" edge="1" parent="1" source="${source}" target="${target}">
          ${geometryContent}
        </mxCell>`;
    }

    // Use the new builder for default case
    return new MxCellEdge()
        .id(id)
        .value(escapeXml(value))
        .style(style)
        .source(source)
        .target(target)
        .withGeometry(new MxGeometry().relative())
        .build();
}
