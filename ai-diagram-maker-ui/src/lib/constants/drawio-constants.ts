/**
 * Constants for Draw.io (.drawio) export
 * Default styles, shapes, and configuration for mxGraph format
 */

/**
 * Default mxGraph model properties
 */
export const MX_GRAPH_DEFAULTS = {
    dx: 0,
    dy: 0,
    grid: 1,
    gridSize: 10,
    guides: 1,
    tooltips: 1,
    connect: 1,
    arrows: 1,
    fold: 1,
    page: 1,
    pageScale: 1,
    pageWidth: 827,
    pageHeight: 1169,
} as const;

/**
 * Default node dimensions
 */
export const DEFAULT_NODE_SIZE = {
    width: 120,
    height: 60,
    minWidth: 80,
    minHeight: 40,
    maxWidth: 300,
    maxHeight: 200,
} as const;

/**
 * Spacing and layout constants
 */
export const LAYOUT_CONSTANTS = {
    horizontalSpacing: 100,
    verticalSpacing: 80,
    padding: 20,
    gridSize: 10,
} as const;

/**
 * D2 shape to mxGraph shape mapping
 */
export const D2_TO_MX_SHAPE_MAP: Record<string, string> = {
    rectangle: 'rectangle',
    square: 'square',
    circle: 'ellipse',
    oval: 'ellipse',
    diamond: 'rhombus',
    parallelogram: 'parallelogram',
    hexagon: 'hexagon',
    cylinder: 'cylinder',
    cloud: 'cloud',
    document: 'document',
    queue: 'cylinder',
    package: 'folder',
    step: 'step',
    callout: 'callout',
    person: 'actor',
    actor: 'actor',
    sql_table: 'table',
    table: 'table',
    class: 'swimlane',
} as const;

/**
 * Default mxGraph style for nodes
 */
export const DEFAULT_MX_NODE_STYLE = {
    shape: 'rectangle',
    rounded: 1,
    whiteSpace: 'wrap',
    html: 1,
    fillColor: '#dae8fc',
    strokeColor: '#6c8ebf',
    strokeWidth: 1,
    fontSize: 12,
    fontColor: '#000000',
    align: 'center',
    verticalAlign: 'middle',
} as const;

/**
 * Default mxGraph style for edges
 */
export const DEFAULT_MX_EDGE_STYLE = {
    edgeStyle: 'orthogonalEdgeStyle',
    rounded: 0,
    orthogonalLoop: 1,
    jettySize: 'auto',
    html: 1,
    strokeColor: '#6c8ebf',
    strokeWidth: 1,
    fontSize: 11,
    fontColor: '#000000',
    endArrow: 'classic',
    endFill: 1,
} as const;

/**
 * D2 connection type to mxGraph arrow mapping
 */
export const D2_CONNECTION_TO_ARROW_MAP: Record<string, string> = {
    '->': 'classic',
    '<-': 'classicReverse',
    '<->': 'classicBoth',
    '--': 'none',
} as const;

/**
 * Color palette for nodes if no color specified
 */
export const DEFAULT_COLOR_PALETTE = [
    { fill: '#dae8fc', stroke: '#6c8ebf' },
    { fill: '#d5e8d4', stroke: '#82b366' },
    { fill: '#fff2cc', stroke: '#d6b656' },
    { fill: '#f8cecc', stroke: '#b85450' },
    { fill: '#e1d5e7', stroke: '#9673a6' },
    { fill: '#ffe6cc', stroke: '#d79b00' },
] as const;

/**
 * Style property conversion from D2/CSS to mxGraph
 */
export const STYLE_PROPERTY_MAP: Record<string, string> = {
    fill: 'fillColor',
    stroke: 'strokeColor',
    'stroke-width': 'strokeWidth',
    'font-size': 'fontSize',
    'font-color': 'fontColor',
    opacity: 'opacity',
} as const;

/**
 * mxFile metadata
 */
export const MX_FILE_METADATA = {
    host: 'app.diagrams.net',
    agent: 'ai-diagram-maker',
    version: '15.8.7',
    type: 'device',
} as const;
