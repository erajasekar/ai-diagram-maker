/**
 * D2 to Draw.io Converter
 * Converts D2 compiled JSON diagram to Draw.io XML format (mxGraphModel)
 */

import type { D2Diagram, D2Node, D2Edge, D2ToDrawioConfig } from '@/types/drawio';
import {
    DEFAULT_DRAWIO_CONFIG,
    DRAWIO_SHAPE_STYLES,
    DRAWIO_EDGE_STYLES,
    D2_TO_DRAWIO_SHAPE_MAP,
    DRAWIO_XML_HEADER,
    escapeXml,
    generateDrawioStyle,
} from '@/lib/constants/drawio-constants';

/**
 * Convert D2 diagram JSON to Draw.io XML
 * 
 * @param d2Diagram - The compiled D2 diagram JSON
 * @param config - Optional configuration for conversion
 * @returns Draw.io XML string (mxGraphModel format)
 */
export function convertD2ToDrawio(
    d2Diagram: D2Diagram,
    config: D2ToDrawioConfig = {}
): string {
    const finalConfig: Required<D2ToDrawioConfig> = {
        ...DEFAULT_DRAWIO_CONFIG,
        shapeStyleMap: {},
        edgeStyleMap: {},
        ...config
    };

    // Extract shapes and edges from D2 diagram structure
    const { shapes, edges } = extractShapesAndEdges(d2Diagram);

    // Generate unique IDs for cells
    let cellIdCounter = 2; // Start from 2 (0 and 1 are reserved for root cells)
    const nodeIdMap = new Map<string, string>(); // Map D2 node IDs to mxCell IDs

    // Build mxCells for shapes (vertices)
    const vertexCells: string[] = [];
    shapes.forEach((node) => {
        const cellId = String(cellIdCounter++);
        nodeIdMap.set(node.id, cellId);

        const cell = createVertexCell(node, cellId, finalConfig);
        vertexCells.push(cell);
    });

    // Build mxCells for edges (connections)
    const edgeCells: string[] = [];
    edges.forEach((edge) => {
        const cellId = String(cellIdCounter++);
        const sourceCellId = nodeIdMap.get(edge.source);
        const targetCellId = nodeIdMap.get(edge.target);

        // Only create edge if both source and target exist
        if (sourceCellId && targetCellId) {
            const cell = createEdgeCell(edge, cellId, sourceCellId, targetCellId);
            edgeCells.push(cell);
        } else {
            console.warn(`Skipping edge ${edge.id}: source or target not found`, {
                source: edge.source,
                target: edge.target,
                sourceCellId,
                targetCellId,
            });
        }
    });

    // Build the complete mxGraphModel XML
    return buildDrawioXml(vertexCells, edgeCells);
}

/**
 * Extract shapes and edges from D2 diagram structure
 * D2 can have different structures, so we need to handle various cases
 */
function extractShapesAndEdges(d2Diagram: D2Diagram): {
    shapes: D2Node[];
    edges: D2Edge[];
} {
    const shapes: D2Node[] = [];
    const edges: D2Edge[] = [];

    // Try to extract from root if it exists
    if (d2Diagram.root) {
        if (d2Diagram.root.shapes) {
            shapes.push(...extractNodes(d2Diagram.root.shapes));
        }
        if (d2Diagram.root.edges) {
            edges.push(...extractEdges(d2Diagram.root.edges));
        }

        // Recursively extract from children
        if (d2Diagram.root.children) {
            d2Diagram.root.children.forEach((child) => {
                if (child.shapes) shapes.push(...extractNodes(child.shapes));
                if (child.edges) edges.push(...extractEdges(child.edges));
            });
        }
    }

    // Also check top-level shapes and edges
    if (d2Diagram.shapes) {
        shapes.push(...extractNodes(d2Diagram.shapes));
    }
    if (d2Diagram.edges) {
        edges.push(...extractEdges(d2Diagram.edges));
    }

    console.log(`Extracted ${shapes.length} shapes and ${edges.length} edges from D2 diagram`);

    return { shapes, edges };
}

/**
 * Extract nodes from various D2 structures
 */
function extractNodes(nodes: D2Node[]): D2Node[] {
    return nodes.map((node, index) => ({
        id: node.id || `node-${index}`,
        label: node.label || '',
        shape: node.shape || 'rectangle',
        style: node.style,
        position: node.position || { x: index * 150, y: 100 },
        width: node.width || DEFAULT_DRAWIO_CONFIG.defaultWidth,
        height: node.height || DEFAULT_DRAWIO_CONFIG.defaultHeight,
    }));
}

/**
 * Extract edges from various D2 structures
 */
function extractEdges(edges: D2Edge[]): D2Edge[] {
    return edges.map((edge, index) => ({
        id: edge.id || `edge-${index}`,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        style: edge.style,
    }));
}

/**
 * Create a vertex (shape) mxCell XML string
 */
function createVertexCell(
    node: D2Node,
    cellId: string,
    config: D2ToDrawioConfig
): string {
    // Map D2 shape to Draw.io style
    const d2ShapeName = node.shape || 'rectangle';
    const drawioStyleKey = D2_TO_DRAWIO_SHAPE_MAP[d2ShapeName] || 'default';
    const baseStyle = DRAWIO_SHAPE_STYLES[drawioStyleKey];

    // Apply custom styles from D2
    const finalStyle = generateDrawioStyle(baseStyle, node.style);

    // Get position and dimensions
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? (config.defaultWidth || DEFAULT_DRAWIO_CONFIG.defaultWidth);
    const height = node.height ?? (config.defaultHeight || DEFAULT_DRAWIO_CONFIG.defaultHeight);

    // Escape the label
    const escapedLabel = escapeXml(node.label || '');

    return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${finalStyle}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${width}" height="${height}" as="geometry"/>
        </mxCell>`;
}

/**
 * Create an edge (connection) mxCell XML string
 */
function createEdgeCell(
    edge: D2Edge,
    cellId: string,
    sourceCellId: string,
    targetCellId: string
): string {
    // Get edge style
    const baseStyle = DRAWIO_EDGE_STYLES.default;
    const finalStyle = generateDrawioStyle(baseStyle, edge.style);

    // Escape the label
    const escapedLabel = escapeXml(edge.label || '');

    return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${finalStyle}" edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
          <mxGeometry relative="1" as="geometry"/>
        </mxCell>`;
}

/**
 * Build the complete Draw.io XML document
 */
function buildDrawioXml(vertexCells: string[], edgeCells: string[]): string {
    const allCells = [
        '        <mxCell id="0"/>',
        '        <mxCell id="1" parent="0"/>',
        ...vertexCells,
        ...edgeCells,
    ].join('\n');

    return `${DRAWIO_XML_HEADER}
<mxfile host="app.diagrams.net" modified="${new Date().toISOString()}" agent="D2 Diagram Maker" version="24.0.0">
  <diagram name="Page-1" id="page-1">
    <mxGraphModel dx="1434" dy="844" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="827" pageHeight="1169" math="0" shadow="0">
      <root>
${allCells}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>`;
}

/**
 * Validate if a D2 diagram has content that can be converted
 */
export function canConvertToDrawio(d2Diagram: D2Diagram | null | undefined): boolean {
    if (!d2Diagram) return false;

    const { shapes, edges } = extractShapesAndEdges(d2Diagram);
    return shapes.length > 0 || edges.length > 0;
}
