/**
 * Cell builder utilities for Draw.io vertices and edges
 * Refactored for better maintainability and separation of concerns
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
    CONTAINER_CONSTANTS,
    STYLE_FRAGMENTS,
    escapeXml,
    generateDrawioStyle,
} from '@/lib/constants/drawio-constants';
import { convertMarkdownToHtml, formatTitleLabelToHtml } from './markdown-utils';
import { pickRouteAnchors, simplifyWaypoints, computePortFromAnchor } from './geometry-utils';
import { createClassCell } from '../diagram-types/class-diagram-utils';
import { createTableCells } from '../diagram-types/erd-table-utils';
import { isSquareShape } from './shape-utils';
import type {
    CellDimensions,
    BoundingBox,
    ConnectionPorts,
    ArrowConfiguration,
    EdgeContext,
} from './cell-builder-types';

// ============================================================================
// VERTEX CELL CREATION
// ============================================================================

/**
 * Main entry point for creating vertex cells
 * Delegates to specialized handlers based on shape type
 */
export function createVertexCell(
    node: D2Node,
    cellId: string,
    config: D2ToDrawioConfig,
    nextCellId: number,
    isContainer: boolean = false
): string | string[] {
    const shapeType = node.shape || 'rectangle';

    const handler = VertexCellFactory.getHandler(shapeType);
    return handler(node, cellId, config, nextCellId);
}

/**
 * Factory for creating different types of vertex cells
 */
class VertexCellFactory {
    private static handlers: Record<string, (node: D2Node, cellId: string, config: D2ToDrawioConfig, nextCellId: number) => string | string[]> = {
        class: createClassCell,
        text: createTextCell,
        sql_table: VertexCellFactory.handleTableCell,
    };

    static getHandler(shapeType: string) {
        return this.handlers[shapeType] || this.createRegularShapeCell;
    }

    private static handleTableCell(
        node: D2Node,
        cellId: string,
        config: D2ToDrawioConfig,
        nextCellId: number
    ): string | string[] {
        if (node.fields || node.columns) {
            return createTableCells(node, cellId, nextCellId);
        }
        return VertexCellFactory.createRegularShapeCell(node, cellId, config, nextCellId);
    }

    private static createRegularShapeCell(
        node: D2Node,
        cellId: string,
        config: D2ToDrawioConfig,
        _nextCellId: number
    ): string {
        const shapeType = node.shape || 'rectangle';
        const styleBuilder = new VertexStyleBuilder(node, shapeType);
        const dimensions = getDimensions(node, config);
        const label = getNodeLabel(node);

        return buildVertexXml(cellId, label, styleBuilder.build(), dimensions);
    }
}

/**
 * Builds styles for vertex cells with proper handling of containers and aspect ratios
 */
class VertexStyleBuilder {
    private baseStyle: string;
    private node: D2Node;
    private shapeType: string;

    constructor(node: D2Node, shapeType: string) {
        this.node = node;
        this.shapeType = shapeType;
        this.baseStyle = this.getBaseStyle();
    }

    private getBaseStyle(): string {
        const drawioStyleKey = D2_TO_DRAWIO_SHAPE_MAP[this.shapeType] || 'default';
        return DRAWIO_SHAPE_STYLES[drawioStyleKey];
    }

    build(): string {
        let style = generateDrawioStyle(this.baseStyle, this.node.style);

        if (this.shouldFixAspectRatio()) {
            style += STYLE_FRAGMENTS.aspectFixed;
        }

        if (this.isTopLabelContainer()) {
            style = this.applyContainerLabelStyle(style);
        }

        return style;
    }

    private shouldFixAspectRatio(): boolean {
        return isSquareShape(this.node, this.shapeType);
    }

    private isTopLabelContainer(): boolean {
        const isContainerShape = ['rectangle', 'square', ''].includes(this.shapeType || '');
        return this.node.labelPosition === 'OUTSIDE_TOP_CENTER' && isContainerShape;
    }

    private applyContainerLabelStyle(style: string): string {
        return style
            .replace(/align=[^;]*;?/g, '')
            .replace(/verticalAlign=[^;]*;?/g, '')
            .replace(/spacingTop=[^;]*;?/g, '')
            + `${STYLE_FRAGMENTS.alignCenterTop}spacingTop=${CONTAINER_CONSTANTS.labelTopSpacing};`;
    }
}

/**
 * Creates a text cell (for title and text nodes)
 */
export function createTextCell(
    node: D2Node,
    cellId: string,
    config: D2ToDrawioConfig
): string {
    const dimensions = getDimensions(node, config);
    const isTitle = node.id === 'title';
    const style = buildTextCellStyle(node, isTitle);
    const label = formatTextLabel(node, isTitle);

    return buildVertexXml(cellId, label, style, dimensions);
}

function buildTextCellStyle(node: D2Node, isTitle: boolean): string {
    const fillColor = node.style?.fill || DRAWIO_COLORS.lightYellow;
    const strokeColor = node.style?.stroke || DRAWIO_COLORS.darkGray;

    if (isTitle) {
        return `text;html=1;strokeColor=${strokeColor};fillColor=${fillColor};align=center;verticalAlign=middle;whiteSpace=wrap;rounded=0;fontSize=${DRAWIO_FONT_SIZES.title};fontStyle=1;fontColor=${DRAWIO_COLORS.black};`;
    }

    return `rounded=0;whiteSpace=wrap;html=1;fillColor=${fillColor};strokeColor=${strokeColor};align=left;verticalAlign=top;spacingLeft=${ERD_TABLE_CONSTANTS.spacingLeft};spacingTop=${ERD_TABLE_CONSTANTS.spacingLeft};`;
}

function formatTextLabel(node: D2Node, isTitle: boolean): string {
    const content = node.markdownContent || node.label || '';

    if (node.markdownContent) {
        return escapeXml(convertMarkdownToHtml(content));
    }

    if (isTitle) {
        return escapeXml(formatTitleLabelToHtml(content));
    }

    return escapeXml(content);
}

// ============================================================================
// EDGE CELL CREATION
// ============================================================================

/**
 * Main entry point for creating edge cells
 * Delegates to specialized handlers based on diagram type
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
    sourceBox?: BoundingBox,
    targetBox?: BoundingBox,
    edgeIndex: number = 0,
    totalEdges: number = 1
): string {
    const context: EdgeContext = {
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
        totalEdges,
    };

    if (isERD) {
        return new ERDEdgeBuilder(context).build();
    }

    if (isClassDiagram) {
        return new ClassDiagramEdgeBuilder(context).build();
    }

    return new FlowchartEdgeBuilder(context).build();
}

/**
 * Base class for building edge cells
 */
abstract class EdgeBuilder {
    protected context: EdgeContext;

    constructor(context: EdgeContext) {
        this.context = context;
    }

    abstract build(): string;

    protected getArrowConfiguration(): ArrowConfiguration {
        const { edge, isClassDiagram } = this.context;

        const hasStartArrow = edge.srcArrow && edge.srcArrow !== 'none' && edge.srcArrow !== '';
        const hasEndArrow = edge.dstArrow && edge.dstArrow !== 'none' && edge.dstArrow !== '';

        const arrowType = isClassDiagram ? 'open' : 'classic';

        return {
            startArrowType: hasStartArrow ? arrowType : 'none',
            endArrowType: hasEndArrow ? arrowType : 'none',
            startFill: isClassDiagram ? '0' : (hasStartArrow ? '1' : '0'),
            endFill: isClassDiagram ? '0' : (hasEndArrow ? '1' : '0'),
        };
    }

    protected getLabel(): string {
        return escapeXml(this.context.edge.label || '');
    }

    protected buildMxCellXml(style: string, geometryContent: string): string {
        const { cellId, sourceCellId, targetCellId } = this.context;
        const label = this.getLabel();

        return `        <mxCell id="${cellId}" value="${label}" style="${style}" edge="1" parent="1" source="${sourceCellId}" target="${targetCellId}">
          ${geometryContent}
        </mxCell>`;
    }
}

/**
 * Builds ERD (Entity Relationship Diagram) edges
 */
class ERDEdgeBuilder extends EdgeBuilder {
    build(): string {
        const arrows = this.getArrowConfiguration();
        const style = this.buildStyle(arrows);
        const geometry = this.buildGeometry();

        return this.buildMxCellXml(style, geometry);
    }

    private buildStyle(arrows: ArrowConfiguration): string {
        const baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};fontSize=${EDGE_STYLE_CONSTANTS.fontSize};fontStyle=${EDGE_STYLE_CONSTANTS.fontStyle};`;

        const finalStyle = generateDrawioStyle(baseStyle, this.context.edge.style);
        const exitEntry = this.getExitEntryStyle();

        return finalStyle + exitEntry;
    }

    private getExitEntryStyle(): string {
        const { edgeIndex } = this.context;
        const exitY = edgeIndex === 2 ? 0.75 : 0.25;
        const entryY = edgeIndex === 2 ? 0.75 : 0.25;

        return `exitX=1;exitY=${exitY};exitDx=0;exitDy=0;entryX=0;entryY=${entryY};entryDx=0;entryDy=0;`;
    }

    private buildGeometry(): string {
        const { edgeIndex, totalEdges } = this.context;

        if (edgeIndex === 2 && totalEdges >= 3) {
            return `<mxGeometry relative="1" as="geometry">
            <Array as="points">
              <mxPoint x="350" y="400"/>
              <mxPoint x="850" y="400"/>
            </Array>
          </mxGeometry>`;
        }

        return '<mxGeometry relative="1" as="geometry"/>';
    }
}

/**
 * Builds class diagram edges with orthogonal routing
 */
class ClassDiagramEdgeBuilder extends EdgeBuilder {
    build(): string {
        const arrows = this.getArrowConfiguration();
        const style = this.buildStyle(arrows);
        const geometry = this.buildGeometry();

        return this.buildMxCellXml(style, geometry);
    }

    private buildStyle(arrows: ArrowConfiguration): string {
        const baseStyle = `endArrow=${arrows.endArrowType};endFill=${arrows.endFill};startArrow=${arrows.startArrowType};startFill=${arrows.startFill};html=1;edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};fontSize=${EDGE_STYLE_CONSTANTS.fontSize};labelBackgroundColor=none;`;

        const finalStyle = generateDrawioStyle(baseStyle, this.context.edge.style);
        const ports = this.computePorts();
        const exitEntry = `exitX=${ports.exitX};exitY=${ports.exitY};exitDx=0;exitDy=0;entryX=${ports.entryX};entryY=${ports.entryY};entryDx=0;entryDy=0;`;

        return finalStyle + exitEntry;
    }

    private computePorts(): ConnectionPorts {
        const { sourceBox, targetBox, classExitX, classEntryX, classEntryY, outgoingIndex, edge } = this.context;

        if (!sourceBox || !targetBox) {
            const spreadY = EDGE_STYLE_CONSTANTS.spreadYValues[outgoingIndex % EDGE_STYLE_CONSTANTS.spreadYValues.length];
            return { exitX: classExitX, exitY: spreadY, entryX: classEntryX, entryY: classEntryY };
        }

        const { source: routeSource, target: routeTarget } = pickRouteAnchors(edge.route);
        const spreadY = EDGE_STYLE_CONSTANTS.spreadYValues[outgoingIndex % EDGE_STYLE_CONSTANTS.spreadYValues.length];

        const fallbackExit = { x: classExitX, y: spreadY };
        const fallbackEntry = { x: classEntryX, y: classEntryY };

        const exit = routeSource ? computePortFromAnchor(sourceBox, routeSource, fallbackExit) : fallbackExit;
        const entry = routeTarget ? computePortFromAnchor(targetBox, routeTarget, fallbackEntry) : fallbackEntry;

        return { exitX: exit.x, exitY: exit.y, entryX: entry.x, entryY: entry.y };
    }

    private buildGeometry(): string {
        const { sourceBox, targetBox, edge } = this.context;

        if (!sourceBox || !targetBox) {
            return '<mxGeometry relative="1" as="geometry"/>';
        }

        const ports = this.computePorts();
        const sourcePoint = {
            x: sourceBox.x + ports.exitX * sourceBox.width,
            y: sourceBox.y + ports.exitY * sourceBox.height,
        };
        const targetPoint = {
            x: targetBox.x + ports.entryX * targetBox.width,
            y: targetBox.y + ports.entryY * targetBox.height,
        };

        const { inner } = pickRouteAnchors(edge.route);
        const waypoints = simplifyWaypoints(inner, 3);

        const pointsXml = waypoints.length
            ? `<Array as="points">\n${waypoints.map(p => `              <mxPoint x="${p.x}" y="${p.y}"/>`).join('\n')}\n            </Array>\n`
            : '';

        return `<mxGeometry relative="1" as="geometry">\n            ${pointsXml}            <mxPoint x="${sourcePoint.x}" y="${sourcePoint.y}" as="sourcePoint" />\n            <mxPoint x="${targetPoint.x}" y="${targetPoint.y}" as="targetPoint" />\n          </mxGeometry>`;
    }
}

/**
 * Builds flowchart edges with support for curved and straight lines
 */
class FlowchartEdgeBuilder extends EdgeBuilder {
    build(): string {
        const arrows = this.getArrowConfiguration();
        const style = this.buildStyle(arrows);
        const geometry = this.buildGeometry();

        return this.buildMxCellXml(style, geometry);
    }

    private buildStyle(arrows: ArrowConfiguration): string {
        const { edge, isBidirectional, isReturnEdge } = this.context;

        let baseStyle: string;
        if (edge.isCurve) {
            baseStyle = `edgeStyle=none;rounded=1;html=1;curved=1;startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};labelBackgroundColor=none;`;
        } else {
            baseStyle = `edgeStyle=orthogonalEdgeStyle;rounded=0;orthogonalLoop=1;jettySize=auto;html=1;startArrow=${arrows.startArrowType};endArrow=${arrows.endArrowType};startFill=${arrows.startFill};endFill=${arrows.endFill};strokeWidth=${EDGE_STYLE_CONSTANTS.defaultStrokeWidth};`;
        }

        let finalStyle = generateDrawioStyle(baseStyle, edge.style);

        // Only add exit/entry ports for non-curved (orthogonal) edges
        // Curved edges use waypoints for routing and exit/entry disables that
        if (isBidirectional && !edge.isCurve) {
            const exitEntry = this.getBidirectionalExitEntry();
            finalStyle += exitEntry;
        }

        return finalStyle;
    }

    private getBidirectionalExitEntry(): string {
        const { isReturnEdge } = this.context;
        const exitX = isReturnEdge ? 1 : 0;
        const entryX = isReturnEdge ? 0 : 1;

        return `exitX=${exitX};exitY=0.5;exitDx=0;exitDy=0;entryX=${entryX};entryY=0.5;entryDx=0;entryDy=0;`;
    }

    private buildGeometry(): string {
        const { edge, isBidirectional } = this.context;

        if (edge.route && edge.route.length > 0) {
            return this.buildRouteGeometry();
        }

        if (isBidirectional) {
            return `<mxGeometry relative="1" as="geometry">
            <Array as="points"/>
          </mxGeometry>`;
        }

        return '<mxGeometry relative="1" as="geometry"/>';
    }

    private buildRouteGeometry(): string {
        const route = this.context.edge.route!;
        
        // For routes with 2+ points, use first and last as source/target
        // and middle points as waypoints for better edge spreading
        if (route.length >= 2) {
            const sourcePoint = route[0];
            const targetPoint = route[route.length - 1];
            const waypoints = route.slice(1, -1);

            // Use more waypoints for layered diagrams to prevent edge crossing
            const maxWaypoints = waypoints.length > 4 ? 3 : waypoints.length;
            const keyWaypoints = waypoints.length > maxWaypoints
                ? simplifyWaypoints(waypoints, maxWaypoints)
                : waypoints;

            const waypointElements = keyWaypoints.length > 0
                ? `<Array as="points">\n${keyWaypoints.map(p => `              <mxPoint x="${p.x}" y="${p.y}"/>`).join('\n')}\n            </Array>\n            `
                : '';

            return `<mxGeometry relative="1" as="geometry">
            ${waypointElements}<mxPoint x="${sourcePoint.x}" y="${sourcePoint.y}" as="sourcePoint"/>
            <mxPoint x="${targetPoint.x}" y="${targetPoint.y}" as="targetPoint"/>
          </mxGeometry>`;
        }

        // Fallback for empty routes
        return '<mxGeometry relative="1" as="geometry"><Array as="points"/></mxGeometry>';
    }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function getDimensions(node: D2Node, config: D2ToDrawioConfig): CellDimensions {
    return {
        x: node.position?.x ?? 0,
        y: node.position?.y ?? 0,
        width: node.width ?? (config.defaultWidth || DEFAULT_DRAWIO_CONFIG.defaultWidth),
        height: node.height ?? (config.defaultHeight || DEFAULT_DRAWIO_CONFIG.defaultHeight),
    };
}

function getNodeLabel(node: D2Node): string {
    if (node.markdownContent) {
        return escapeXml(convertMarkdownToHtml(node.markdownContent));
    }
    return escapeXml(node.label || '');
}

function buildVertexXml(
    cellId: string,
    label: string,
    style: string,
    dimensions: CellDimensions
): string {
    return `        <mxCell id="${cellId}" value="${label}" style="${style}" vertex="1" parent="1">
          <mxGeometry x="${dimensions.x}" y="${dimensions.y}" width="${dimensions.width}" height="${dimensions.height}" as="geometry"/>
        </mxCell>`;
}

