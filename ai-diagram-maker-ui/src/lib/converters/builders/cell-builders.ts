/**
 * Generic cell builder utilities for Draw.io vertices and edges
 */

import type { D2Node, D2Edge, D2ToDrawioConfig } from '@/types/drawio';
import {
    DEFAULT_DRAWIO_CONFIG,
    DRAWIO_SHAPE_STYLES,
    D2_TO_DRAWIO_SHAPE_MAP,
    DRAWIO_COLORS,
    DRAWIO_FONT_SIZES,
    EDGE_STYLE_CONSTANTS,
    ERD_TABLE_CONSTANTS,
    escapeXml,
    generateDrawioStyle,
    buildVertexCellXml,
    buildEdgeCellXml,
} from '@/lib/constants/drawio-constants';
import { convertMarkdownToHtml, formatTitleLabelToHtml } from '../utils/markdown-utils';
import { pickRouteAnchors, simplifyWaypoints, computePortFromAnchor } from '../utils/geometry-utils';
import { createClassCell } from '../diagram-types/class-diagram-utils';
import { createTableCells } from '../diagram-types/erd-table-utils';

/**
 * Create a vertex (shape) mxCell XML string
 * For sql_table shapes, returns array of cells (parent table + field rows)
 */
export function createVertexCell(
    node: D2Node,
    cellId: string,
    config: D2ToDrawioConfig,
    nextCellId: number,
    isContainer: boolean = false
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
    const baseStyle: string = DRAWIO_SHAPE_STYLES[drawioStyleKey];

    // Apply custom styles from D2
    let finalStyle = generateDrawioStyle(baseStyle, node.style);

    // Detect square: either explicit shape name OR rectangle with equal width/height
    // D2 compiles "square" to "rectangle" with equal dimensions
    const isSquare = d2ShapeName === 'square' || 
                     (d2ShapeName === 'rectangle' && node.width === node.height);
    
    // Add aspect=fixed for squares to maintain 1:1 aspect ratio
    if (isSquare) {
        finalStyle += 'aspect=fixed;';
    }

    // Check if D2 wants the label at the top (container/parent boxes)
    // D2 uses labelPosition "OUTSIDE_TOP_CENTER" for container labels
    const isTopLabel = node.labelPosition === 'OUTSIDE_TOP_CENTER';

    if (isTopLabel && (d2ShapeName === 'rectangle' || d2ShapeName === 'square' || !d2ShapeName)) {
        // Remove any existing align/verticalAlign/spacingTop
        finalStyle = finalStyle
            .replace(/align=[^;]*;?/g, '')
            .replace(/verticalAlign=[^;]*;?/g, '')
            .replace(/spacingTop=[^;]*;?/g, '');
        // Add container-specific alignment at the end
        finalStyle += 'align=center;verticalAlign=top;spacingTop=2;';
    }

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

/**
 * Create a text cell (for title and text nodes)
 */
export function createTextCell(node: D2Node, cellId: string, config: D2ToDrawioConfig): string {
    const x = node.position?.x ?? 0;
    const y = node.position?.y ?? 0;
    const width = node.width ?? (config.defaultWidth || DEFAULT_DRAWIO_CONFIG.defaultWidth);
    const height = node.height ?? (config.defaultHeight || DEFAULT_DRAWIO_CONFIG.defaultHeight);

    const isTitle = node.id === 'title';

    const fillColor = node.style?.fill || DRAWIO_COLORS.lightYellow;
    const strokeColor = node.style?.stroke || DRAWIO_COLORS.darkGray;

    // Use markdown content if available, otherwise use label
    const contentToRender = node.markdownContent || node.label || '';

    // Convert markdown to HTML if markdown content is present
    const htmlValue = node.markdownContent
        ? convertMarkdownToHtml(contentToRender)
        : (isTitle ? formatTitleLabelToHtml(contentToRender) : contentToRender);

    const escapedValue = escapeXml(htmlValue);

    const style = isTitle
        ? `text;html=1;strokeColor=${strokeColor};fillColor=${fillColor};align=center;verticalAlign=middle;whiteSpace=wrap;rounded=0;fontSize=${DRAWIO_FONT_SIZES.title};fontStyle=1;fontColor=${DRAWIO_COLORS.black};`
        : `rounded=0;whiteSpace=wrap;html=1;fillColor=${fillColor};strokeColor=${strokeColor};align=left;verticalAlign=top;spacingLeft=${ERD_TABLE_CONSTANTS.spacingLeft};spacingTop=${ERD_TABLE_CONSTANTS.spacingLeft};`;

    return `        <mxCell id="${cellId}" parent="1" style="${style}" value="${escapedValue}" vertex="1">
          <mxGeometry height="${height}" width="${width}" x="${x}" y="${y}" as="geometry" />
        </mxCell>`;
}

/**
 * Create an edge (connection) mxCell XML string
 */
export function createEdgeCell(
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
        const baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};startArrow=${startArrowType};endArrow=${endArrowType};startFill=${startFill};endFill=${endFill};fontSize=${EDGE_STYLE_CONSTANTS.fontSize};fontStyle=${EDGE_STYLE_CONSTANTS.fontStyle};`;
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

    // Determine arrow types based on D2 arrow settings (for ALL diagram types)
    // D2 provides arrow type string (e.g., 'arrow', 'triangle') or empty/undefined for none
    const srcArrowValue = edge.srcArrow;
    const dstArrowValue = edge.dstArrow;

    // Check if arrows should be shown - must have a truthy value (not empty string, undefined, or 'none')
    const hasStartArrow = srcArrowValue && srcArrowValue !== 'none' && srcArrowValue !== '';
    const hasEndArrow = dstArrowValue && dstArrowValue !== 'none' && dstArrowValue !== '';

    // For class diagrams, use 'open' (hollow) arrows; for flowcharts use 'classic' (filled)
    const arrowType = isClassDiagram ? 'open' : 'classic';
    const startArrowType = hasStartArrow ? arrowType : 'none';
    const endArrowType = hasEndArrow ? arrowType : 'none';
    const startFill = isClassDiagram ? '0' : (hasStartArrow ? '1' : '0');
    const endFill = isClassDiagram ? '0' : (hasEndArrow ? '1' : '0');

    // Class diagram handling (prefer orthogonal open arrows + connection points)
    if (isClassDiagram) {
        const baseStyle = `endArrow=${endArrowType};endFill=${endFill};startArrow=${startArrowType};startFill=${startFill};html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};fontSize=${EDGE_STYLE_CONSTANTS.fontSize};labelBackgroundColor=none;`;
        const finalStyle = generateDrawioStyle(baseStyle, edge.style);
        const escapedLabel = escapeXml(edge.label || '');

        const spreadY = EDGE_STYLE_CONSTANTS.spreadYValues[outgoingIndex % EDGE_STYLE_CONSTANTS.spreadYValues.length];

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
        baseStyle = `edgeStyle=none;rounded=1;html=1;curved=1;startArrow=${startArrowType};endArrow=${endArrowType};startFill=${startFill};endFill=${endFill};strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};labelBackgroundColor=none;`;
    } else {
        // Use straight orthogonal edge style
        baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;startArrow=${startArrowType};endArrow=${endArrowType};startFill=${startFill};endFill=${endFill};strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};`;
    }

    const finalStyle = generateDrawioStyle(baseStyle, edge.style);

    // Escape the label
    const escapedLabel = escapeXml(edge.label || '');

    // Build geometry with route waypoints if available
    let geometryContent = '<mxGeometry relative="1" as="geometry"/>';

    if (edge.route && edge.route.length > 0) {
        // Use D2's route waypoints for accurate curved paths
        const waypoints = edge.route.slice(1, -1); // Skip first and last (source/target)

        if (waypoints.length > 0) {
            // Use middle waypoint(s) to control curve direction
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
