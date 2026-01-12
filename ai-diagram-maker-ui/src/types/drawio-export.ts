/**
 * Types for Draw.io (.drawio) XML export
 * Defines intermediate JSON models for converting D2 diagrams to mxGraph format
 */

/**
 * Position information for diagram elements
 */
export interface DiagramPosition {
    x: number;
    y: number;
}

/**
 * Size dimensions for diagram elements
 */
export interface DiagramSize {
    width: number;
    height: number;
}

/**
 * Geometry for diagram elements
 */
export interface DiagramGeometry extends DiagramPosition, DiagramSize { }

/**
 * Style properties for diagram elements
 */
export interface DiagramStyle {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    opacity?: number;
    fontSize?: number;
    fontColor?: string;
    fontStyle?: 'bold' | 'italic' | 'bold-italic' | 'normal';
    shape?: string;
    rounded?: boolean;
    dashed?: boolean;
    [key: string]: string | number | boolean | undefined;
}

/**
 * Node in the intermediate diagram model
 */
export interface DiagramNode {
    id: string;
    label: string;
    geometry: DiagramGeometry;
    style: DiagramStyle;
    shape?: string;
    isContainer?: boolean;
    parentId?: string;
}

/**
 * Edge connection in the intermediate diagram model
 */
export interface DiagramEdge {
    id: string;
    source: string;
    target: string;
    label?: string;
    style: DiagramStyle;
    sourcePoint?: DiagramPosition;
    targetPoint?: DiagramPosition;
}

/**
 * Intermediate diagram model (parsed from D2/SVG)
 */
export interface IntermediateDiagramModel {
    nodes: DiagramNode[];
    edges: DiagramEdge[];
    canvasSize: DiagramSize;
}

/**
 * mxGraph cell geometry
 */
export interface MxGeometry {
    x: number;
    y: number;
    width: number;
    height: number;
    relative?: number;
    sourcePoint?: DiagramPosition;
    targetPoint?: DiagramPosition;
}

/**
 * mxGraph cell (vertex or edge)
 */
export interface MxCell {
    id: string;
    value: string;
    style: string;
    vertex?: number;
    edge?: number;
    parent: string;
    source?: string;
    target?: string;
    geometry?: MxGeometry;
}

/**
 * mxGraph model
 */
export interface MxGraphModel {
    root: MxCell[];
    dx?: number;
    dy?: number;
    grid?: number;
    gridSize?: number;
    guides?: number;
    tooltips?: number;
    connect?: number;
    arrows?: number;
    fold?: number;
    page?: number;
    pageScale?: number;
    pageWidth?: number;
    pageHeight?: number;
}
