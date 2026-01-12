'use client';

import type {
    IntermediateDiagramModel,
    DiagramNode,
    DiagramEdge,
    MxGraphModel,
    MxCell,
    MxGeometry,
} from '@/types/drawio-export';
import {
    MX_GRAPH_DEFAULTS,
    DEFAULT_MX_NODE_STYLE,
    DEFAULT_MX_EDGE_STYLE,
    D2_TO_MX_SHAPE_MAP,
    D2_CONNECTION_TO_ARROW_MAP,
    STYLE_PROPERTY_MAP,
} from '@/lib/constants/drawio-constants';

/**
 * Escape XML special characters
 */
function escapeXml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

/**
 * Convert style object to mxGraph style string
 */
function convertStyleToMxString(style: Record<string, string | number | boolean | undefined>): string {
    const styleParts: string[] = [];

    for (const [key, value] of Object.entries(style)) {
        if (value !== undefined && value !== null) {
            styleParts.push(`${key}=${value}`);
        }
    }

    return styleParts.join(';');
}

/**
 * Map diagram style to mxGraph style properties
 */
function mapDiagramStyleToMx(diagramStyle: any, isEdge = false): Record<string, string | number> {
    const baseStyle: Record<string, string | number> = isEdge ? { ...DEFAULT_MX_EDGE_STYLE } : { ...DEFAULT_MX_NODE_STYLE };

    // Map style properties
    for (const [key, value] of Object.entries(diagramStyle)) {
        if (value === undefined || value === null) continue;

        const mxKey = STYLE_PROPERTY_MAP[key] || key;
        baseStyle[mxKey] = value as string | number;
    }

    // Map shape
    if (!isEdge && diagramStyle.shape) {
        const mappedShape = D2_TO_MX_SHAPE_MAP[diagramStyle.shape];
        if (mappedShape) {
            baseStyle.shape = mappedShape;
        }
    }

    // Handle dashed lines
    if (diagramStyle.dashed) {
        baseStyle.dashed = 1;
        baseStyle.dashPattern = '8 8';
    }

    return baseStyle;
}

/**
 * Create mxCell for a node (vertex)
 */
function createNodeCell(node: DiagramNode, cellIdCounter: number): MxCell {
    const mxStyle = mapDiagramStyleToMx(node.style, false);
    const styleString = convertStyleToMxString(mxStyle);

    const geometry: MxGeometry = {
        x: node.geometry.x,
        y: node.geometry.y,
        width: node.geometry.width,
        height: node.geometry.height,
    };

    return {
        id: String(cellIdCounter),
        value: escapeXml(node.label),
        style: styleString,
        vertex: 1,
        parent: '1',
        geometry,
    };
}

/**
 * Create mxCell for an edge
 */
function createEdgeCell(edge: DiagramEdge, cellIdCounter: number, nodeIdMap: Map<string, string>): MxCell {
    const mxStyle = mapDiagramStyleToMx(edge.style, true);
    const styleString = convertStyleToMxString(mxStyle);

    const sourceId = nodeIdMap.get(edge.source) || '2';
    const targetId = nodeIdMap.get(edge.target) || '3';

    const geometry: MxGeometry = {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        relative: 1,
    };

    if (edge.sourcePoint) {
        geometry.sourcePoint = edge.sourcePoint;
    }

    if (edge.targetPoint) {
        geometry.targetPoint = edge.targetPoint;
    }

    return {
        id: String(cellIdCounter),
        value: edge.label ? escapeXml(edge.label) : '',
        style: styleString,
        edge: 1,
        parent: '1',
        source: sourceId,
        target: targetId,
        geometry,
    };
}

/**
 * Convert intermediate diagram model to mxGraphModel
 */
export function convertToMxGraphModel(model: IntermediateDiagramModel): MxGraphModel {
    const root: MxCell[] = [];

    // Add root cells (required by mxGraph)
    root.push({
        id: '0',
        value: '',
        style: '',
        parent: '',
    });

    root.push({
        id: '1',
        value: '',
        style: '',
        parent: '0',
    });

    let cellIdCounter = 2;
    const nodeIdMap = new Map<string, string>();

    // Add nodes
    model.nodes.forEach((node) => {
        const mxCellId = String(cellIdCounter++);
        nodeIdMap.set(node.id, mxCellId);

        const nodeCell = createNodeCell(node, parseInt(mxCellId));
        root.push(nodeCell);
    });

    // Add edges
    model.edges.forEach((edge) => {
        const edgeCell = createEdgeCell(edge, cellIdCounter++, nodeIdMap);
        root.push(edgeCell);
    });

    return {
        root,
        dx: MX_GRAPH_DEFAULTS.dx,
        dy: MX_GRAPH_DEFAULTS.dy,
        grid: MX_GRAPH_DEFAULTS.grid,
        gridSize: MX_GRAPH_DEFAULTS.gridSize,
        guides: MX_GRAPH_DEFAULTS.guides,
        tooltips: MX_GRAPH_DEFAULTS.tooltips,
        connect: MX_GRAPH_DEFAULTS.connect,
        arrows: MX_GRAPH_DEFAULTS.arrows,
        fold: MX_GRAPH_DEFAULTS.fold,
        page: MX_GRAPH_DEFAULTS.page,
        pageScale: MX_GRAPH_DEFAULTS.pageScale,
        pageWidth: Math.max(model.canvasSize.width, MX_GRAPH_DEFAULTS.pageWidth),
        pageHeight: Math.max(model.canvasSize.height, MX_GRAPH_DEFAULTS.pageHeight),
    };
}

/**
 * Convert mxCell to XML string
 */
function mxCellToXml(cell: MxCell): string {
    const attrs: string[] = [`id="${cell.id}"`];

    if (cell.value) {
        attrs.push(`value="${cell.value}"`);
    }

    if (cell.style) {
        attrs.push(`style="${escapeXml(cell.style)}"`);
    }

    if (cell.vertex) {
        attrs.push(`vertex="${cell.vertex}"`);
    }

    if (cell.edge) {
        attrs.push(`edge="${cell.edge}"`);
    }

    if (cell.parent !== undefined) {
        attrs.push(`parent="${cell.parent}"`);
    }

    if (cell.source) {
        attrs.push(`source="${cell.source}"`);
    }

    if (cell.target) {
        attrs.push(`target="${cell.target}"`);
    }

    let xml = `<mxCell ${attrs.join(' ')}`;

    // Add geometry if present
    if (cell.geometry) {
        const geo = cell.geometry;
        const geoAttrs: string[] = [
            `x="${geo.x}"`,
            `y="${geo.y}"`,
            `width="${geo.width}"`,
            `height="${geo.height}"`,
        ];

        if (geo.relative !== undefined) {
            geoAttrs.push(`relative="${geo.relative}"`);
        }

        xml += `>\n      <mxGeometry ${geoAttrs.join(' ')} as="geometry"`;

        // Add source/target points for edges
        if (geo.sourcePoint || geo.targetPoint) {
            xml += '>';

            if (geo.sourcePoint) {
                xml += `\n        <mxPoint x="${geo.sourcePoint.x}" y="${geo.sourcePoint.y}" as="sourcePoint"/>`;
            }

            if (geo.targetPoint) {
                xml += `\n        <mxPoint x="${geo.targetPoint.x}" y="${geo.targetPoint.y}" as="targetPoint"/>`;
            }

            xml += '\n      </mxGeometry>\n    </mxCell>';
        } else {
            xml += ' />\n    </mxCell>';
        }
    } else {
        xml += ' />';
    }

    return xml;
}

/**
 * Generate complete mxGraphModel XML string
 */
export function generateMxGraphXml(model: MxGraphModel): string {
    const attrs: string[] = [
        `dx="${model.dx}"`,
        `dy="${model.dy}"`,
        `grid="${model.grid}"`,
        `gridSize="${model.gridSize}"`,
        `guides="${model.guides}"`,
        `tooltips="${model.tooltips}"`,
        `connect="${model.connect}"`,
        `arrows="${model.arrows}"`,
        `fold="${model.fold}"`,
        `page="${model.page}"`,
        `pageScale="${model.pageScale}"`,
        `pageWidth="${model.pageWidth}"`,
        `pageHeight="${model.pageHeight}"`,
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<mxGraphModel ${attrs.join(' ')}>\n`;
    xml += `  <root>\n`;

    model.root.forEach((cell) => {
        xml += `    ${mxCellToXml(cell)}\n`;
    });

    xml += `  </root>\n`;
    xml += `</mxGraphModel>`;

    return xml;
}
