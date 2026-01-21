/**
 * Types for D2 to Draw.io conversion
 * This file contains type definitions for D2 diagram structures and Draw.io XML elements
 */

/**
 * D2 Diagram Node/Shape Structure
 * Based on the compiled D2 JSON output
 */
export interface D2Node {
    id: string;
    label?: string;
    shape?: string;
    style?: D2Style;
    position?: D2Position;
    width?: number;
    height?: number;
    parent?: string;
    fields?: Array<D2ClassField> | Array<{ name: string; type: string; constraint?: string }>;
    methods?: D2ClassMethod[];
    columns?: Array<any>;
    markdownContent?: string;
    labelPosition?: string; // D2's label positioning (OUTSIDE_TOP_CENTER, INSIDE_MIDDLE_CENTER, etc.)
}

/**
 * D2 visibility modifier to UML prefix symbol mapping
 */
export const D2_VISIBILITY = {
    public: '+',
    private: '-',
    protected: '#',
    package: '~',
} as const;

export type D2Visibility = keyof typeof D2_VISIBILITY;

export interface D2ClassField {
    name: string;
    type: string;
    visibility?: D2Visibility;
    underline?: boolean;
}

export interface D2ClassMethod {
    name: string;
    return?: string;
    visibility?: D2Visibility;
    underline?: boolean;
}

/**
 * D2 Edge/Connection Structure
 */
export interface D2Edge {
    id: string;
    source: string;
    target: string;
    label?: string;
    isCurve?: boolean;
    borderRadius?: number;
    route?: Array<{ x: number; y: number }>;
    srcArrow?: string;
    dstArrow?: string;
    style?: D2Style;
    points?: D2Point[];
}

/**
 * D2 Position
 */
export interface D2Position {
    x: number;
    y: number;
}

/**
 * D2 Point for edge routing
 */
export interface D2Point {
    x: number;
    y: number;
}

/**
 * D2 Style properties
 */
export interface D2Style {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    fontSize?: number;
    fontFamily?: string;
    opacity?: number;
    'stroke-dash'?: number | string;
    [key: string]: string | number | undefined;
}

/**
 * D2 Diagram structure (from d2.compile result)
 */
export interface D2Diagram {
    shapes?: D2Node[];
    edges?: D2Edge[];
    root?: D2DiagramRoot;
    [key: string]: unknown;
}

/**
 * D2 Diagram Root (may contain shapes and edges)
 */
export interface D2DiagramRoot {
    shapes?: D2Node[];
    edges?: D2Edge[];
    children?: D2DiagramRoot[];
    label?: string;
    id?: string;
    position?: D2Position;
    width?: number;
    height?: number;
    [key: string]: unknown;
}

/**
 * Draw.io mxCell for vertices (shapes)
 */
export interface DrawioVertex {
    id: string;
    value: string;
    style: string;
    vertex: '1';
    parent: string;
    geometry: DrawioGeometry;
}

/**
 * Draw.io mxCell for edges (connections)
 */
export interface DrawioEdge {
    id: string;
    value?: string;
    style: string;
    edge: '1';
    parent: string;
    source: string;
    target: string;
    geometry: DrawioGeometry;
}

/**
 * Draw.io Geometry
 */
export interface DrawioGeometry {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    relative?: '0' | '1';
    as?: 'geometry';
}

/**
 * Draw.io mxCell (can be vertex, edge, or root)
 */
export type DrawioCell = DrawioVertex | DrawioEdge | DrawioRootCell;

/**
 * Draw.io root cells (id 0 and 1)
 */
export interface DrawioRootCell {
    id: string;
    parent?: string;
}

/**
 * Configuration for D2 to Draw.io conversion
 */
export interface D2ToDrawioConfig {
    // Default dimensions for shapes without explicit sizes
    defaultWidth?: number;
    defaultHeight?: number;
    // Spacing multipliers for layout
    horizontalSpacing?: number;
    verticalSpacing?: number;
    // Style mappings
    shapeStyleMap?: Record<string, string>;
    edgeStyleMap?: Record<string, string>;
}
