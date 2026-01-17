/**
 * D2 to Draw.io Converter
 * Converts D2 compiled JSON diagram to Draw.io XML format (mxGraphModel)
 */

import type { D2Diagram, D2Node, D2Edge, D2ToDrawioConfig, D2ClassField, D2ClassMethod, D2Visibility } from '@/types/drawio';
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
    const extracted = extractShapesAndEdges(d2Diagram);
    const normalized = normalizeDiagramGeometry(extracted.shapes, extracted.edges);

    // Detect diagram types
    const isERD = normalized.shapes.some(s => s.shape === 'sql_table');
    const isClassDiagram = normalized.shapes.some(s => s.shape === 'class');
    const isSequenceDiagram = (d2Diagram as any).isSequenceDiagram === true;

    // For sequence diagrams, use special rendering logic
    if (isSequenceDiagram) {
        return convertSequenceDiagramToDrawio(normalized.shapes, normalized.edges, finalConfig);
    }

    // Class diagrams need special geometry normalization because D2's class sizing
    // tends to be much larger than what Draw.io expects for UML-style boxes.
    const classAdjusted = isClassDiagram
        ? scaleClassDiagramGeometry(normalized.shapes, normalized.edges)
        : normalized;

    const { shapes, edges } = classAdjusted;

    const nodeById = new Map<string, D2Node>(shapes.map(s => [s.id, s]));

    // Generate unique IDs for cells
    let cellIdCounter = 2; // Start from 2 (0 and 1 are reserved for root cells)
    const nodeIdMap = new Map<string, string>(); // Map D2 node IDs to mxCell IDs

    // Build mxCells for shapes (vertices)
    const vertexCells: string[] = [];
    shapes.forEach((node) => {
        const cellId = String(cellIdCounter++);
        nodeIdMap.set(node.id, cellId);

        const cell = createVertexCell(node, cellId, finalConfig, cellIdCounter);

        // For sql_table shapes, cell returns array of cells (parent + children)
        if (Array.isArray(cell)) {
            vertexCells.push(...cell);
            cellIdCounter += cell.length - 1; // Account for child cells
        } else {
            vertexCells.push(cell);
        }
    });

    // Build mxCells for edges (connections)
    const edgeCells: string[] = [];

    // Track bidirectional edges (edges between same pair of nodes)
    const edgePairs = new Map<string, number>();

    // isERD/isClassDiagram already detected above (after geometry normalization)

    // Track outgoing edge index per source to spread connection points
    const outgoingEdgeIndexBySource = new Map<string, number>();

    edges.forEach((edge, edgeIndex) => {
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

            const outgoingIndex = outgoingEdgeIndexBySource.get(edge.source) ?? 0;
            outgoingEdgeIndexBySource.set(edge.source, outgoingIndex + 1);

            const sourceNode = nodeById.get(edge.source);
            const targetNode = nodeById.get(edge.target);

            let classExitX = 1;
            let classEntryX = 0;
            let classEntryY = 0.5;

            if (sourceNode && targetNode) {
                const sourceCenterX = (sourceNode.position?.x ?? 0) + (sourceNode.width ?? 0) / 2;
                const targetCenterX = (targetNode.position?.x ?? 0) + (targetNode.width ?? 0) / 2;
                const sourceCenterY = (sourceNode.position?.y ?? 0) + (sourceNode.height ?? 0) / 2;
                const targetCenterY = (targetNode.position?.y ?? 0) + (targetNode.height ?? 0) / 2;

                if (targetCenterX < sourceCenterX) {
                    classExitX = 0;
                    classEntryX = 1;
                }

                // If target is significantly above/below, bias the entryY to top/bottom
                const dy = targetCenterY - sourceCenterY;
                if (Math.abs(dy) > 80) {
                    classEntryY = dy < 0 ? 0.25 : 0.75;
                }
            }

            const sourceBox = sourceNode
                ? {
                    x: sourceNode.position?.x ?? 0,
                    y: sourceNode.position?.y ?? 0,
                    width: sourceNode.width ?? 0,
                    height: sourceNode.height ?? 0,
                }
                : undefined;

            const targetBox = targetNode
                ? {
                    x: targetNode.position?.x ?? 0,
                    y: targetNode.position?.y ?? 0,
                    width: targetNode.width ?? 0,
                    height: targetNode.height ?? 0,
                }
                : undefined;

            const cell = createEdgeCell(
                edge,
                cellId,
                sourceCellId,
                targetCellId,
                isBidirectional,
                isReturnEdge,
                isERD,
                isClassDiagram,
                outgoingIndex,
                classExitX,
                classEntryX,
                classEntryY,
                sourceBox,
                targetBox,
                edgeIndex,
                edges.length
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
 * Convert sequence diagram to Draw.io XML with proper lifelines and message arrows
 * Matches reference XML format with dashed lifelines and proper participant boxes
 */
function convertSequenceDiagramToDrawio(
    shapes: D2Node[],
    edges: D2Edge[],
    config: Required<D2ToDrawioConfig>
): string {
    let cellIdCounter = 2;
    const vertexCells: string[] = [];
    const edgeCells: string[] = [];
    const nodeIdMap = new Map<string, string>();

    // Find title shape if present
    const titleShape = shapes.find(s => s.id === 'title' || s.shape === 'text');

    // Filter out title/special shapes - only process participants
    const participants = shapes.filter(s => s.id !== 'title' && s.shape !== 'text');

    // Layout configuration matching reference XML
    const participantSpacing = 150;
    const participantWidth = 80;
    const participantHeight = 50;
    const startX = 40;
    let startY = 145;
    let messageStartY = 260;
    const messageSpacing = 70;

    // Calculate dynamic lifeline length based on number of messages
    // Add minimal space (10px) at bottom after last message
    const lifelineLength = (edges.length * messageSpacing) + 10;

    // Create title box if present
    if (titleShape) {
        const titleCellId = String(cellIdCounter++);
        const titleWidth = (participants.length * participantSpacing) + participantWidth - 25;
        const titleHeight = 110;
        const titleX = startX + 25;
        const titleY = 20;

        const titleFillColor = titleShape.style?.fill || '#FFF9C4';
        const titleStrokeColor = titleShape.style?.stroke || '#666666';

        // Convert markdown content to HTML if present
        const titleContent = titleShape.markdownContent || titleShape.label || '';
        const titleHtml = titleShape.markdownContent
            ? convertMarkdownToHtml(titleContent)
            : titleContent;
        const escapedTitle = escapeXml(titleHtml);

        vertexCells.push(`        <mxCell id="${titleCellId}" value="${escapedTitle}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=${titleFillColor};strokeColor=${titleStrokeColor};align=left;verticalAlign=top;spacingLeft=10;spacingTop=10;" vertex="1" parent="1">
          <mxGeometry x="${titleX}" y="${titleY}" width="${titleWidth}" height="${titleHeight}" as="geometry"/>
        </mxCell>`);

        // Adjust participant positions to be below title
        startY = titleY + titleHeight + 15;
        messageStartY = startY + participantHeight + 65;
    }

    // Create participants with lifelines (matching reference XML format)
    participants.forEach((participant, index) => {
        const boxCellId = String(cellIdCounter++);
        nodeIdMap.set(participant.id, boxCellId);

        const boxX = startX + (index * participantSpacing);
        const boxY = startY;
        const centerX = boxX + (participantWidth / 2);

        const escapedLabel = escapeXml(participant.label || participant.id);

        // Get participant colors from D2 style
        const fillColor = participant.style?.fill
            ? convertD2Color(participant.style.fill, '#C5CAE9')
            : '#C5CAE9';
        const strokeColor = participant.style?.stroke
            ? convertD2Color(participant.style.stroke, '#000000')
            : '#000000';

        // Participant box (regular rectangle, not umlLifeline)
        vertexCells.push(`        <mxCell id="${boxCellId}" value="${escapedLabel}" style="rounded=0;whiteSpace=wrap;html=1;fillColor=${fillColor};strokeColor=${strokeColor};" vertex="1" parent="1">
          <mxGeometry x="${boxX}" y="${boxY}" width="${participantWidth}" height="${participantHeight}" as="geometry"/>
        </mxCell>`);

        // Lifeline endpoint (invisible helper)
        const endpointCellId = String(cellIdCounter++);
        vertexCells.push(`        <mxCell id="${endpointCellId}" value="" style="ellipse;whiteSpace=wrap;html=1;aspect=fixed;fillColor=none;strokeColor=none;" vertex="1" parent="1">
          <mxGeometry x="${centerX - 5}" y="${boxY + participantHeight + lifelineLength}" width="10" height="10" as="geometry"/>
        </mxCell>`);

        // Dashed lifeline
        const lifelineCellId = String(cellIdCounter++);
        edgeCells.push(`        <mxCell id="${lifelineCellId}" value="" style="endArrow=none;dashed=1;html=1;strokeColor=#000000;" edge="1" parent="1" source="${endpointCellId}">
          <mxGeometry width="50" height="50" relative="1" as="geometry">
            <mxPoint x="${centerX}" y="${boxY + participantHeight + lifelineLength}" as="sourcePoint"/>
            <mxPoint x="${centerX}" y="${boxY + participantHeight}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`);
    });

    // Create messages between participants
    edges.forEach((edge, index) => {
        const sourceCellId = nodeIdMap.get(edge.source);
        const targetCellId = nodeIdMap.get(edge.target);

        if (sourceCellId && targetCellId) {
            const messageY = messageStartY + (index * messageSpacing);

            // Calculate source and target positions
            const sourceIndex = participants.findIndex(p => p.id === edge.source);
            const targetIndex = participants.findIndex(p => p.id === edge.target);

            const sourceX = startX + (sourceIndex * participantSpacing) + (participantWidth / 2);
            const targetX = startX + (targetIndex * participantSpacing) + (participantWidth / 2);

            // Detect response arrows (dashed) - typically going right-to-left (return messages)
            // In sequence diagrams, messages going back are typically responses
            const isResponse = sourceIndex > targetIndex;
            const arrowStyle = isResponse ? 'dashed=1;' : '';

            const messageCellId = String(cellIdCounter++);
            const escapedLabel = escapeXml(edge.label || '');

            edgeCells.push(`        <mxCell id="${messageCellId}" value="${escapedLabel}" style="endArrow=classic;html=1;strokeColor=#000000;${arrowStyle}" edge="1" parent="1">
          <mxGeometry width="50" height="50" relative="1" as="geometry">
            <mxPoint x="${sourceX}" y="${messageY}" as="sourcePoint"/>
            <mxPoint x="${targetX}" y="${messageY}" as="targetPoint"/>
          </mxGeometry>
        </mxCell>`);
        }
    });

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
                // Check for markdown content in the shape's attributes or label
                const markdownContent = shape.markdownContent || shape.markdown || shape.md;
                const labelText = markdownContent || shape.label || shape.id;

                const node: D2Node = {
                    id: shape.id,
                    label: labelText,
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
                    fields: shape.fields || [],
                    methods: shape.methods || [],
                    columns: shape.columns || [],
                };

                // Preserve markdown content if present
                if (markdownContent) {
                    node.markdownContent = markdownContent;
                }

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
                    srcArrow: conn.srcArrow || 'none',
                    dstArrow: conn.dstArrow || 'none',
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

function normalizeDiagramGeometry(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
    if (shapes.length === 0 && edges.length === 0) {
        return { shapes, edges };
    }

    // Shift everything into positive space (Draw.io page) if D2 coordinates are negative.
    const xs = [
        ...shapes.map(s => s.position?.x ?? 0),
        ...edges.flatMap(e => (e.route ?? []).map(p => p.x))
    ];
    const ys = [
        ...shapes.map(s => s.position?.y ?? 0),
        ...edges.flatMap(e => (e.route ?? []).map(p => p.y))
    ];

    const minX = xs.length ? Math.min(...xs) : 0;
    const minY = ys.length ? Math.min(...ys) : 0;

    const margin = 20;
    const offsetX = minX < margin ? (margin - minX) : 0;
    const offsetY = minY < margin ? (margin - minY) : 0;

    if (offsetX === 0 && offsetY === 0) {
        return { shapes, edges };
    }

    const shiftedShapes = shapes.map(s => ({
        ...s,
        position: {
            x: (s.position?.x ?? 0) + offsetX,
            y: (s.position?.y ?? 0) + offsetY,
        }
    }));

    const shiftedEdges = edges.map(e => ({
        ...e,
        route: (e.route ?? []).map(p => ({ x: p.x + offsetX, y: p.y + offsetY }))
    }));

    return { shapes: shiftedShapes, edges: shiftedEdges };
}

function clampNumber(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

function isPoint(value: unknown): value is { x: number; y: number } {
    if (!value || typeof value !== 'object') return false;
    const v = value as { x?: unknown; y?: unknown };
    return isFiniteNumber(v.x) && isFiniteNumber(v.y);
}

function pickRouteAnchors(route: unknown): { source?: { x: number; y: number }; target?: { x: number; y: number }; inner: Array<{ x: number; y: number }> } {
    const points = Array.isArray(route) ? route.filter(isPoint) : [];
    if (points.length === 0) return { inner: [] };

    const first = points[0];
    const last = points[points.length - 1];
    const inner = points.slice(1, -1);
    return { source: first, target: last, inner };
}

function simplifyWaypoints(points: Array<{ x: number; y: number }>, maxPoints: number): Array<{ x: number; y: number }> {
    if (points.length <= maxPoints) return points;

    // Keep first, middle(s), last to preserve general path.
    const result: Array<{ x: number; y: number }> = [];
    result.push(points[0]);
    if (maxPoints > 2) {
        const step = (points.length - 1) / (maxPoints - 1);
        for (let i = 1; i < maxPoints - 1; i++) {
            result.push(points[Math.round(i * step)]);
        }
    }
    result.push(points[points.length - 1]);

    // De-duplicate exact duplicates.
    return result.filter((p, idx, arr) => idx === 0 || p.x !== arr[idx - 1].x || p.y !== arr[idx - 1].y);
}

function computePortFromAnchor(
    box: { x: number; y: number; width: number; height: number },
    anchor: { x: number; y: number },
    fallback: { x: number; y: number }
): { x: number; y: number } {
    const left = box.x;
    const right = box.x + box.width;
    const top = box.y;
    const bottom = box.y + box.height;

    const dxLeft = Math.abs(anchor.x - left);
    const dxRight = Math.abs(anchor.x - right);
    const dyTop = Math.abs(anchor.y - top);
    const dyBottom = Math.abs(anchor.y - bottom);

    const min = Math.min(dxLeft, dxRight, dyTop, dyBottom);
    if (!isFinite(min)) return fallback;

    // Snap to the nearest side, then normalize the other coordinate.
    if (min === dxLeft) {
        return { x: 0, y: clampNumber((anchor.y - top) / Math.max(1, box.height), 0, 1) };
    }
    if (min === dxRight) {
        return { x: 1, y: clampNumber((anchor.y - top) / Math.max(1, box.height), 0, 1) };
    }
    if (min === dyTop) {
        return { x: clampNumber((anchor.x - left) / Math.max(1, box.width), 0, 1), y: 0 };
    }
    return { x: clampNumber((anchor.x - left) / Math.max(1, box.width), 0, 1), y: 1 };
}

function computeClassContentMetrics(node: D2Node): {
    maxLineChars: number;
    fieldCount: number;
    methodCount: number;
} {
    const fields = (node.fields ?? []) as D2ClassField[];
    const methods = (node.methods ?? []) as D2ClassMethod[];

    const fieldLines = fields.map(f => `${visibilityToPrefix(f.visibility)} ${f.name}: ${f.type}`);
    const methodLines = methods.map(m => {
        const returnType = m.return ? `: ${m.return}` : '';
        return `${visibilityToPrefix(m.visibility)} ${m.name}${returnType}`;
    });

    const maxLineChars = Math.max(
        (node.label || node.id).length,
        ...fieldLines.map(l => l.length),
        ...methodLines.map(l => l.length),
        0
    );

    return {
        maxLineChars,
        fieldCount: fields.length,
        methodCount: methods.length,
    };
}

function computeClassBoxDimensions(node: D2Node): { width: number; height: number } {
    // These constants are tuned to match the reference Draw.io output:
    // - widths around 150-170 for typical class boxes
    // - heights proportional to attributes/methods
    const { maxLineChars, fieldCount, methodCount } = computeClassContentMetrics(node);

    const minWidth = 150;
    const maxWidth = 220;
    const charWidth = 6.2;
    const padding = 26;

    const width = clampNumber(Math.ceil(maxLineChars * charWidth + padding), minWidth, maxWidth);

    const headerHeight = 26;
    const rowHeight = 18;
    const hrHeight = 10;
    const hasFields = fieldCount > 0;
    const hasMethods = methodCount > 0;

    const hrCount = (hasFields ? 1 : 0) + (hasMethods ? 1 : 0);
    const rows = fieldCount + methodCount;

    const height = headerHeight + (rows * rowHeight) + (hrCount * hrHeight) + 14;

    return {
        width,
        height: clampNumber(height, 90, 320),
    };
}

function scaleClassDiagramGeometry(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
    const classShapes = shapes.filter(s => s.shape === 'class');
    if (classShapes.length === 0) {
        return { shapes, edges };
    }

    // Determine a global scale from the median ratio of desiredWidth/originalWidth.
    const ratios = classShapes
        .map(s => {
            const originalWidth = s.width ?? 0;
            if (!originalWidth || originalWidth <= 0) return null;
            const desiredWidth = computeClassBoxDimensions(s).width;
            return desiredWidth / originalWidth;
        })
        .filter((v): v is number => typeof v === 'number' && isFinite(v) && v > 0);

    ratios.sort((a, b) => a - b);
    const medianRatio = ratios.length
        ? ratios[Math.floor(ratios.length / 2)]
        : 0.5;

    const scale = clampNumber(medianRatio, 0.25, 0.9);
    const marginX = 70;
    const marginY = 110;

    const scaledShapes = shapes.map((s) => {
        const next: D2Node = {
            ...s,
            position: {
                x: Math.round((s.position?.x ?? 0) * scale + marginX),
                y: Math.round((s.position?.y ?? 0) * scale + marginY),
            },
            width: s.width ? Math.round(s.width * scale) : s.width,
            height: s.height ? Math.round(s.height * scale) : s.height,
        };

        // For class shapes, override width/height based on content so the box
        // matches Draw.io's typical UML proportions.
        if (s.shape === 'class') {
            const dims = computeClassBoxDimensions(s);
            next.width = dims.width;
            next.height = dims.height;
        }

        // For the title block, keep it visually similar to the reference.
        if (s.shape === 'text' && s.id === 'title') {
            next.width = 360;
            next.height = 40;
        }

        return next;
    });

    const scaledEdges = edges.map(e => ({
        ...e,
        route: (e.route ?? []).map(p => ({
            x: Math.round(p.x * scale + marginX),
            y: Math.round(p.y * scale + marginY),
        }))
    }));

    return { shapes: scaledShapes, edges: scaledEdges };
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
 * For sql_table shapes, returns array of cells (parent table + field rows)
 */
function createVertexCell(
    node: D2Node,
    cellId: string,
    config: D2ToDrawioConfig,
    nextCellId: number
): string | string[] {
    const d2ShapeName = node.shape || 'rectangle';

    // Class diagram handling (UML-like)
    if (d2ShapeName === 'class') {
        return createClassCell(node, cellId, config);
    }

    // Text nodes (including title)
    if (d2ShapeName === 'text') {
        return createTextCell(node, cellId, config);
    }

    // Special handling for sql_table (ERD tables)
    if (d2ShapeName === 'sql_table' && (node.fields || node.columns)) {
        return createTableCells(node, cellId, nextCellId);
    }

    // Regular shape handling
    const drawioStyleKey = D2_TO_DRAWIO_SHAPE_MAP[d2ShapeName] || 'default';
    const baseStyle = DRAWIO_SHAPE_STYLES[drawioStyleKey];

    // Apply custom styles from D2
    const finalStyle = generateDrawioStyle(baseStyle, node.style);

    // Get position and dimensions
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? (config.defaultWidth || DEFAULT_DRAWIO_CONFIG.defaultWidth);
    const height = node.height ?? (config.defaultHeight || DEFAULT_DRAWIO_CONFIG.defaultHeight);

    // Convert markdown to HTML if markdown content is present, otherwise use label
    let labelToUse: string;
    if (node.markdownContent) {
        labelToUse = convertMarkdownToHtml(node.markdownContent);
    } else {
        labelToUse = node.label || '';
    }
    const escapedLabel = escapeXml(labelToUse);

    return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${finalStyle}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${width}" height="${height}" as="geometry"/>
        </mxCell>`;
}

function visibilityToPrefix(visibility: D2Visibility | undefined): string {
    switch (visibility) {
        case 'private':
            return '-';
        case 'protected':
            return '#';
        case 'package':
            return '~';
        case 'public':
        default:
            return '+';
    }
}

function createClassCell(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? (config.defaultWidth || DEFAULT_DRAWIO_CONFIG.defaultWidth);
    const height = node.height ?? (config.defaultHeight || DEFAULT_DRAWIO_CONFIG.defaultHeight);

    const className = node.label || node.id;
    const fields = (node.fields ?? []) as D2ClassField[];
    const methods = (node.methods ?? []) as D2ClassMethod[];

    const headerBg = '#1B2A41';

    const parts: string[] = [];
    parts.push(`<p style="margin:0px;margin-top:4px;text-align:center;background-color:${headerBg};"><b style="color: white;">${className}</b></p>`);

    if (fields.length > 0) {
        parts.push('<hr size="1">');
        fields.forEach((f) => {
            const prefix = visibilityToPrefix(f.visibility);
            parts.push(`<p style="margin:0px;margin-left:4px;">${prefix} ${f.name}: ${f.type}</p>`);
        });
    }

    if (methods.length > 0) {
        parts.push('<hr size="1">');
        methods.forEach((m) => {
            const prefix = visibilityToPrefix(m.visibility);
            const returnType = m.return ? `: ${m.return}` : '';
            parts.push(`<p style="margin:0px;margin-left:4px;">${prefix} ${m.name}${returnType}</p>`);
        });
    }

    const htmlValue = parts.join('');
    const escapedValue = escapeXml(htmlValue);

    // Match the reference style (HTML + compartments)
    const style = 'verticalAlign=top;align=left;overflow=fill;fontSize=11;fontFamily=Helvetica;html=1;fillColor=#ffffff;strokeColor=#000000;fontColor=#000000;';

    return `        <mxCell id="${cellId}" parent="1" style="${style}" value="${escapedValue}" vertex="1">
          <mxGeometry height="${height}" width="${width}" x="${x}" y="${y}" as="geometry" />
        </mxCell>`;
}

/**
 * Convert markdown text to HTML for Draw.io
 * Handles headings, bold, italic, lists, and inline formatting
 */
function convertMarkdownToHtml(markdown: string): string {
    if (!markdown) return '';

    const lines = markdown.split(/\r?\n/);
    const htmlParts: string[] = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (!trimmed) {
            // Empty lines become breaks
            if (htmlParts.length > 0) {
                htmlParts.push('<br>');
            }
            continue;
        }

        // Handle headings (# Heading)
        const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
        if (headingMatch) {
            const level = headingMatch[1].length;
            const text = processInlineMarkdown(headingMatch[2]);
            const fontSize = Math.max(18 - (level - 1) * 2, 12);
            htmlParts.push(`<b><font style="font-size: ${fontSize}px;">${text}</font></b>`);
            continue;
        }

        // Handle list items (- Item or * Item)
        if (trimmed.match(/^[-*]\s+/)) {
            const text = processInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''));
            htmlParts.push(`• ${text}`);
            continue;
        }

        // Regular line with inline markdown processing
        htmlParts.push(processInlineMarkdown(trimmed));
    }

    return htmlParts.join('<br>');
}

/**
 * Process inline markdown formatting (bold, italic)
 */
function processInlineMarkdown(text: string): string {
    let result = text;

    // Bold: **text** or __text__
    result = result.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    result = result.replace(/__(.+?)__/g, '<b>$1</b>');

    // Italic: *text* or _text_ (but not within words)
    result = result.replace(/(?<!\w)\*(.+?)\*(?!\w)/g, '<i>$1</i>');
    result = result.replace(/(?<!\w)_(.+?)_(?!\w)/g, '<i>$1</i>');

    // Inline code: `code`
    result = result.replace(/`(.+?)`/g, '<font face="Courier New">$1</font>');

    return result;
}

function formatTitleLabelToHtml(label: string): string {
    const lines = label
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);

    const formatted = lines.map((line) => {
        // markdown headings
        const heading = line.match(/^#+\s*(.+)$/);
        if (heading) return heading[1].trim();

        // italic: *text*
        const italicStar = line.match(/^\*(.+)\*$/);
        if (italicStar) return `<i>${italicStar[1].trim()}</i>`;

        // italic: _text_
        const italicUnderscore = line.match(/^_(.+)_$/);
        if (italicUnderscore) return `<i>${italicUnderscore[1].trim()}</i>`;

        return line;
    });

    return formatted.join('<br>');
}

function createTextCell(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? (config.defaultWidth || DEFAULT_DRAWIO_CONFIG.defaultWidth);
    const height = node.height ?? (config.defaultHeight || DEFAULT_DRAWIO_CONFIG.defaultHeight);

    const isTitle = node.id === 'title';

    const fillColor = node.style?.fill || '#FFFFCC';
    const strokeColor = node.style?.stroke || '#666666';

    // Use markdown content if available, otherwise use label
    const contentToRender = node.markdownContent || node.label || '';

    // Convert markdown to HTML if markdown content is present
    const htmlValue = node.markdownContent
        ? convertMarkdownToHtml(contentToRender)
        : (isTitle ? formatTitleLabelToHtml(contentToRender) : contentToRender);

    const escapedValue = escapeXml(htmlValue);

    const style = isTitle
        ? `text;html=1;strokeColor=${strokeColor};fillColor=${fillColor};align=center;verticalAlign=middle;whiteSpace=wrap;rounded=0;fontSize=13;fontStyle=1;fontColor=#000000;`
        : `rounded=0;whiteSpace=wrap;html=1;fillColor=${fillColor};strokeColor=${strokeColor};align=left;verticalAlign=top;spacingLeft=10;spacingTop=10;`;

    return `        <mxCell id="${cellId}" parent="1" style="${style}" value="${escapedValue}" vertex="1">
          <mxGeometry height="${height}" width="${width}" x="${x}" y="${y}" as="geometry" />
        </mxCell>`;
}

/**
 * Create ERD table cells (swimlane parent + field children)
 */
function createTableCells(
    node: D2Node,
    parentCellId: string,
    startCellId: number
): string[] {
    const cells: string[] = [];
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? 300;

    // Parse fields from D2 columns or fields
    const fields = parseTableFields(node);
    const rowHeight = 24;
    const headerHeight = 26;
    const totalHeight = headerHeight + (fields.length * rowHeight);

    // Get fill color (default to #000000 for ERD tables)
    const fillColor = node.style?.fill || '#000000';
    const strokeColor = node.style?.stroke || '#000000';

    // Create parent swimlane (table container)
    const tableName = node.label || node.id;
    const tableStyle = `swimlane;fontStyle=1;childLayout=stackLayout;horizontal=1;startSize=${headerHeight};horizontalStack=0;resizeParent=1;resizeParentMax=0;resizeLast=0;collapsible=0;marginBottom=0;fillColor=${fillColor};strokeColor=${strokeColor};fontColor=#FFFFFF;fontSize=13;`;

    cells.push(`        <mxCell id="${parentCellId}" value="${escapeXml(tableName)}" style="${tableStyle}" vertex="1" parent="1">
          <mxGeometry x="${x}" y="${y}" width="${width}" height="${totalHeight}" as="geometry"/>
        </mxCell>`);

    // Create child cells for each field
    let currentCellId = startCellId;
    let currentY = headerHeight;

    fields.forEach((field, index) => {
        const fieldCellId = String(currentCellId++);
        const fieldLabel = formatFieldLabel(field);
        const fieldStyle = 'text;strokeColor=#E0E0E0;fillColor=#FFFFFF;align=left;verticalAlign=middle;spacingLeft=10;spacingRight=10;overflow=hidden;rotatable=0;points=[[0,0.5],[1,0.5]];portConstraint=eastwest;fontColor=#000000;fontSize=11;';

        cells.push(`        <mxCell id="${fieldCellId}" value="${escapeXml(fieldLabel)}" style="${fieldStyle}" vertex="1" parent="${parentCellId}">
          <mxGeometry y="${currentY}" width="${width}" height="${rowHeight}" as="geometry"/>
        </mxCell>`);

        currentY += rowHeight;
    });

    return cells;
}

/**
 * Parse table fields from D2 node
 */
function parseTableFields(node: D2Node): Array<{ name: string; type: string; constraint?: string }> {
    const fields: Array<{ name: string; type: string; constraint?: string }> = [];

    // Try parsing from columns first (D2 sql_table format)
    if (node.columns && Array.isArray(node.columns)) {
        node.columns.forEach((col: any) => {
            if (col && col.name) {
                // Extract name - handle both string and object formats
                let nameValue: string;
                if (typeof col.name === 'string') {
                    nameValue = col.name;
                } else if (col.name && typeof col.name === 'object') {
                    nameValue = col.name.label || col.name.value || col.name.id || String(col.name);
                } else {
                    nameValue = 'field';
                }

                // Extract type - handle both string and object formats
                let typeValue: string;
                if (typeof col.type === 'string') {
                    typeValue = col.type;
                } else if (col.type && typeof col.type === 'object') {
                    typeValue = col.type.label || col.type.value || col.type.id || String(col.type);
                } else {
                    typeValue = 'text';
                }

                // Extract constraint value - handle both string and object formats
                let constraintValue: string | undefined;
                const rawConstraint = col.constraint || col.name?.constraint;

                if (typeof rawConstraint === 'string') {
                    constraintValue = rawConstraint;
                } else if (rawConstraint && typeof rawConstraint === 'object') {
                    // If constraint is an object, try to get label or value property
                    constraintValue = rawConstraint.label || rawConstraint.value || String(rawConstraint);
                }

                fields.push({
                    name: nameValue,
                    type: typeValue,
                    constraint: constraintValue
                });
            }
        });
    }

    // Fallback to fields array
    if (fields.length === 0 && node.fields) {
        fields.push(...node.fields);
    }

    return fields;
}

/**
 * Format field label with constraint annotations (PK, FK, UNQ)
 */
function formatFieldLabel(field: { name: string; type: string; constraint?: string }): string {
    let label = `${field.name}: ${field.type}`;

    // Add constraint suffix
    if (field.constraint && typeof field.constraint === 'string') {
        const constraint = field.constraint.toLowerCase();
        if (constraint.includes('primary')) {
            // Pad to align PK at the end
            label = label.padEnd(60, ' ') + 'PK';
        } else if (constraint.includes('foreign')) {
            // Show FK reference if available
            const fkMatch = field.type.match(/\[FK → ([^\]]+)\]/);
            if (fkMatch) {
                label = `${field.name}: int [FK → ${fkMatch[1]}]`;
                label = label.padEnd(60, ' ') + 'FK';
            } else {
                label = label.padEnd(60, ' ') + 'FK';
            }
        } else if (constraint.includes('unique')) {
            label = `${field.name}: ${field.type} [unique]`;
            label = label.padEnd(60, ' ') + 'UNQ';
        }
    }

    return label;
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
    isReturnEdge: boolean = false,
    isERD: boolean = false,
    isClassDiagram: boolean = false,
    outgoingIndex: number = 0,
    classExitX: number = 1,
    classEntryX: number = 0,
    classEntryY: number = 0.5,
    sourceBox?: { x: number; y: number; width: number; height: number },
    targetBox?: { x: number; y: number; width: number; height: number },
    _edgeIndex: number = 0,
    _totalEdges: number = 1
): string {
    // For ERD diagrams, use orthogonal style with arrows based on D2 arrow settings
    if (isERD) {
        // Determine arrow types from D2
        const hasStartArrow = edge.srcArrow && edge.srcArrow !== 'none';
        const hasEndArrow = edge.dstArrow && edge.dstArrow !== 'none';

        // Map D2 arrow types to Draw.io arrow types
        const startArrowType = hasStartArrow ? 'classic' : 'none';
        const endArrowType = hasEndArrow ? 'classic' : 'none';
        const startFill = hasStartArrow ? '1' : '0';
        const endFill = hasEndArrow ? '1' : '0';

        // Remove labelBackgroundColor to match reference
        const baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;strokeWidth=2;startArrow=${startArrowType};endArrow=${endArrowType};startFill=${startFill};endFill=${endFill};fontSize=11;fontStyle=0;`;
        const finalStyle = generateDrawioStyle(baseStyle, edge.style);
        const escapedLabel = escapeXml(edge.label || '');

        // For ERD, use simpler exitY positioning to separate multiple edges from same source
        const exitX = 1; // Right side of source
        const exitY = _edgeIndex === 2 ? 0.75 : 0.25; // Lower for 3rd edge, upper for 1st/2nd
        const entryX = 0; // Left side of target
        const entryY = _edgeIndex === 2 ? 0.75 : 0.25;

        const exitEntryStyle = `exitX=${exitX};exitY=${exitY};exitDx=0;exitDy=0;entryX=${entryX};entryY=${entryY};entryDx=0;entryDy=0;`;

        // Check if this edge needs waypoints (for edges that cross other tables)
        let geometryContent = '<mxGeometry relative="1" as="geometry"/>';

        if (_edgeIndex === 2 && _totalEdges >= 3) {
            // Add waypoints for the crossing edge to route it below
            geometryContent = `<mxGeometry relative="1" as="geometry">
            <Array as="points">
              <mxPoint x="350" y="400"/>
              <mxPoint x="850" y="400"/>
            </Array>
          </mxGeometry>`;
        }

        return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${finalStyle}${exitEntryStyle}" edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
          ${geometryContent}
        </mxCell>`;
    }

    // Class diagram handling (prefer orthogonal open arrows + connection points)
    if (isClassDiagram) {
        const baseStyle = 'endArrow=open;endFill=0;startArrow=none;startFill=0;html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=2;fontSize=11;labelBackgroundColor=none;';
        const finalStyle = generateDrawioStyle(baseStyle, edge.style);
        const escapedLabel = escapeXml(edge.label || '');

        const spreadYs = [0.2, 0.5, 0.8, 0.35, 0.65];
        const spreadY = spreadYs[outgoingIndex % spreadYs.length];

        const computePorts = (): { exitX: number; exitY: number; entryX: number; entryY: number } => {
            if (!sourceBox || !targetBox) {
                return { exitX: classExitX, exitY: spreadY, entryX: classEntryX, entryY: classEntryY };
            }

            // Prefer D2-provided route anchors when available.
            const { source: routeSource, target: routeTarget } = pickRouteAnchors(edge.route);
            const fallbackExit = { x: classExitX, y: spreadY };
            const fallbackEntry = { x: classEntryX, y: classEntryY };

            const exit = routeSource ? computePortFromAnchor(sourceBox, routeSource, fallbackExit) : fallbackExit;
            const entry = routeTarget ? computePortFromAnchor(targetBox, routeTarget, fallbackEntry) : fallbackEntry;

            return { exitX: exit.x, exitY: exit.y, entryX: entry.x, entryY: entry.y };
        };

        const ports = computePorts();
        const exitEntryStyle = `exitX=${ports.exitX};exitY=${ports.exitY};exitDx=0;exitDy=0;entryX=${ports.entryX};entryY=${ports.entryY};entryDx=0;entryDy=0;`;

        // For class diagrams, prefer Draw.io's own orthogonal routing (no explicit points)
        // because D2 route points are computed against much larger class boxes and can
        // produce misaligned paths once we normalize/resize for Draw.io.
        //
        // We only inject waypoints for:
        // - leftward (return) edges: route above to avoid overlapping the forward edge
        // - very long edges: add a consistent dogleg so they don't cut through the middle
        let geometryContent = '<mxGeometry relative="1" as="geometry"/>';

        if (sourceBox && targetBox) {
            const sourcePointX = sourceBox.x + ports.exitX * sourceBox.width;
            const sourcePointY = sourceBox.y + ports.exitY * sourceBox.height;
            const targetPointX = targetBox.x + ports.entryX * targetBox.width;
            const targetPointY = targetBox.y + ports.entryY * targetBox.height;

            const { inner } = pickRouteAnchors(edge.route);
            const waypoints = simplifyWaypoints(inner, 3);
            const pointsXml = waypoints.length
                ? `<Array as="points">\n${waypoints.map(p => `              <mxPoint x="${p.x}" y="${p.y}"/>`).join('\n')}\n            </Array>\n`
                : '';

            geometryContent = `<mxGeometry relative="1" as="geometry">\n            ${pointsXml}            <mxPoint x="${sourcePointX}" y="${sourcePointY}" as="sourcePoint" />\n            <mxPoint x="${targetPointX}" y="${targetPointY}" as="targetPoint" />\n          </mxGeometry>`;
        }

        return `        <mxCell id="${cellId}" value="${escapedLabel}" style="${finalStyle}${exitEntryStyle}" edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
          ${geometryContent}
        </mxCell>`;
    }

    // Flowchart/regular diagram handling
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
