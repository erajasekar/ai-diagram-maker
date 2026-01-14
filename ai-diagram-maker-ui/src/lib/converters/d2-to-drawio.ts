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

    // Track bidirectional edges (edges between same pair of nodes)
    const edgePairs = new Map<string, number>();

    edges.forEach((edge) => {
        const cellId = String(cellIdCounter++);
        const sourceCellId = nodeIdMap.get(edge.source);
        const targetCellId = nodeIdMap.get(edge.target);

        // Only create edge if both source and target exist
        if (sourceCellId && targetCellId) {
            // Check for bidirectional edges by creating a sorted key
            const pairKey = [edge.source, edge.target].sort().join('||');
            const pairCount = edgePairs.get(pairKey) || 0;
            edgePairs.set(pairKey, pairCount + 1);

            // Determine if this is part of a bidirectional pair
            const isBidirectional = pairCount > 0;
            const isReturnEdge = edge.source > edge.target; // Reverse alphabetical order

            const cell = createEdgeCell(
                edge,
                cellId,
                sourceCellId,
                targetCellId,
                isBidirectional,
                isReturnEdge
            );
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
 * Convert D2 color to hex color for Draw.io
 * D2 uses color codes like "B1" or direct hex colors like "#4caf50"
 */
function convertD2Color(color: string | undefined, defaultColor: string): string {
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
function extractShapesAndEdges(d2Diagram: D2Diagram): {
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
                const node: D2Node = {
                    id: shape.id,
                    label: shape.label || shape.id,
                    shape: shape.type || 'rectangle', // D2 uses 'type' for shape
                    style: {
                        fill: convertD2Color(shape.fill, '#dae8fc'),
                        stroke: convertD2Color(shape.stroke, '#6c8ebf'),
                        strokeWidth: shape.strokeWidth || 2,
                        opacity: shape.opacity || 1,
                    },
                    position: shape.pos || { x: 0, y: 0 },
                    width: shape.width || DEFAULT_DRAWIO_CONFIG.defaultWidth,
                    height: shape.height || DEFAULT_DRAWIO_CONFIG.defaultHeight,
                };
                shapes.push(node);
            }
        });
    }

    // Extract connections from D2's connections array
    if (Array.isArray(diagramData.connections)) {
        diagramData.connections.forEach((conn: any) => {
            if (conn && conn.src && conn.dst) {
                const edge: D2Edge = {
                    id: conn.id || `${conn.src}-${conn.dst}`,
                    source: conn.src,
                    target: conn.dst,
                    label: conn.label || '',
                    isCurve: conn.isCurve ?? false,
                    borderRadius: conn.borderRadius,
                    route: conn.route || [],
                    style: {
                        stroke: convertD2Color(conn.stroke, '#000000'),
                        strokeWidth: conn.strokeWidth || 2,
                        opacity: conn.opacity || 1,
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
    targetCellId: string,
    isBidirectional: boolean = false,
    isReturnEdge: boolean = false
): string {
    // Choose edge style based on whether the edge is curved
    let baseStyle: string;
    if (edge.isCurve) {
        // Use edgeStyle=none for curved edges (Draw.io standard for custom curves)
        baseStyle = 'edgeStyle=none;rounded=1;html=1;curved=1;endArrow=classic;endFill=1;strokeWidth=2;labelBackgroundColor=none;';
    } else {
        // Use straight orthogonal edge style
        baseStyle = 'edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;endArrow=classic;endFill=1;strokeWidth=2;';
    }

    const finalStyle = generateDrawioStyle(baseStyle, edge.style);

    // Escape the label
    const escapedLabel = escapeXml(edge.label || '');

    // Build geometry with route waypoints if available
    let geometryContent = '<mxGeometry relative="1" as="geometry"/>';

    if (edge.route && edge.route.length > 0) {
        // Use D2's route waypoints for accurate curved paths
        // For Draw.io, we typically need just one or two key waypoints for curves
        const waypoints = edge.route.slice(1, -1); // Skip first and last (source/target)

        if (waypoints.length > 0) {
            // Use middle waypoint(s) to control curve direction
            // For bidirectional edges, this naturally separates them left/right
            const keyWaypoints = waypoints.length > 2
                ? [waypoints[Math.floor(waypoints.length / 2)]] // Use middle point
                : waypoints.slice(0, 2); // Use first one or two points

            const waypointElements = keyWaypoints
                .map(point => `              <mxPoint x="${point.x}" y="${point.y}"/>`)
                .join('\n');

            geometryContent = `<mxGeometry relative="1" as="geometry">
            <Array as="points">
${waypointElements}
            </Array>
            <mxPoint x="0" y="0" as="offset"/>
          </mxGeometry>`;
        } else {
            geometryContent = '<mxGeometry relative="1" as="geometry"><Array as="points"/></mxGeometry>';
        }
    } else if (isBidirectional) {
        // Fallback: Add exit and entry points to offset the edges for bidirectional
        const exitX = isReturnEdge ? 1 : 0;
        const exitY = 0.5;
        const entryX = isReturnEdge ? 0 : 1;
        const entryY = 0.5;

        geometryContent = `<mxGeometry relative="1" as="geometry">
            <Array as="points"/>
          </mxGeometry>`;

        const exitEntryStyle = `exitX=${exitX};exitY=${exitY};exitDx=0;exitDy=0;entryX=${entryX};entryY=${entryY};entryDx=0;entryDy=0;`;
        return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${finalStyle}${exitEntryStyle}" edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
          ${geometryContent}
        </mxCell>`;
    }

    return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${finalStyle}" edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
          ${geometryContent}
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
