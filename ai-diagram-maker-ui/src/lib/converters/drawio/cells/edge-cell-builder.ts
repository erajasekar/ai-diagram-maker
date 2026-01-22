/**
 * Edge cell builder for Draw.io
 * Handles creation of all edge/connection types
 */

import type { D2Edge } from '@/types/drawio';
import {
    DRAWIO_COLORS,
    EDGE_STYLE_CONSTANTS,
    DRAWIO_ARROW_TYPES,
    DRAWIO_ARROW_FILL,
    escapeXml,
    generateDrawioStyle,
} from '@/lib/constants/drawio-constants';
import { pickRouteAnchors, simplifyWaypoints, computePortFromAnchor } from '../geometry/geometry-utils';
import type { BoundingBox, ConnectionPorts, ArrowConfiguration, EdgeContext } from './cell-builder-types';
import { ArrowPresenceValidator, ArrowConfigurationBuilder } from '../../diagram-types/sequence-diagram/arrow-types';

// ============================================================================
// EDGE CELL FACTORY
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

// ============================================================================
// BASE EDGE BUILDER
// ============================================================================

/**
 * Base class for building edge cells
 */
abstract class EdgeBuilder {
    protected context: EdgeContext;
    protected readonly arrowValidator: ArrowPresenceValidator;

    constructor(context: EdgeContext) {
        this.context = context;
        this.arrowValidator = new ArrowPresenceValidator();
    }

    abstract build(): string;

    /**
     * Get arrow configuration based on edge and diagram type
     * Uses typed constants for type safety
     */
    protected getArrowConfiguration(): ArrowConfiguration {
        const { edge, isClassDiagram } = this.context;

        const hasStartArrow = this.arrowValidator.isVisible(edge.srcArrow);
        const hasEndArrow = this.arrowValidator.isVisible(edge.dstArrow);

        const builder = new ArrowConfigurationBuilder();

        if (hasStartArrow) {
            const arrowType = isClassDiagram ? DRAWIO_ARROW_TYPES.OPEN : DRAWIO_ARROW_TYPES.CLASSIC;
            const fill = isClassDiagram ? DRAWIO_ARROW_FILL.HOLLOW : DRAWIO_ARROW_FILL.FILLED;
            builder.withStartArrow(arrowType, fill);
        }

        if (hasEndArrow) {
            const arrowType = isClassDiagram ? DRAWIO_ARROW_TYPES.OPEN : DRAWIO_ARROW_TYPES.CLASSIC;
            const fill = isClassDiagram ? DRAWIO_ARROW_FILL.HOLLOW : DRAWIO_ARROW_FILL.FILLED;
            builder.withEndArrow(arrowType, fill);
        }

        return builder.build();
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

// ============================================================================
// ERD EDGE BUILDER
// ============================================================================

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

// ============================================================================
// CLASS DIAGRAM EDGE BUILDER
// ============================================================================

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
        const { sourceBox, targetBox, classExitX, classEntryX, classEntryY, outgoingIndex, edge } =
            this.context;

        if (!sourceBox || !targetBox) {
            const spreadY =
                EDGE_STYLE_CONSTANTS.spreadYValues[
                outgoingIndex % EDGE_STYLE_CONSTANTS.spreadYValues.length
                ];
            return { exitX: classExitX, exitY: spreadY, entryX: classEntryX, entryY: classEntryY };
        }

        const { source: routeSource, target: routeTarget } = pickRouteAnchors(edge.route);
        const spreadY =
            EDGE_STYLE_CONSTANTS.spreadYValues[
            outgoingIndex % EDGE_STYLE_CONSTANTS.spreadYValues.length
            ];

        const fallbackExit = { x: classExitX, y: spreadY };
        const fallbackEntry = { x: classEntryX, y: classEntryY };

        const exit = routeSource
            ? computePortFromAnchor(sourceBox, routeSource, fallbackExit)
            : fallbackExit;
        const entry = routeTarget
            ? computePortFromAnchor(targetBox, routeTarget, fallbackEntry)
            : fallbackEntry;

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
            ? `<Array as="points">\n${waypoints.map((p) => `              <mxPoint x="${p.x}" y="${p.y}"/>`).join('\n')}\n            </Array>\n`
            : '';

        return `<mxGeometry relative="1" as="geometry">\n            ${pointsXml}            <mxPoint x="${sourcePoint.x}" y="${sourcePoint.y}" as="sourcePoint" />\n            <mxPoint x="${targetPoint.x}" y="${targetPoint.y}" as="targetPoint" />\n          </mxGeometry>`;
    }
}

// ============================================================================
// FLOWCHART EDGE BUILDER
// ============================================================================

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
            const keyWaypoints =
                waypoints.length > maxWaypoints
                    ? simplifyWaypoints(waypoints, maxWaypoints)
                    : waypoints;

            const waypointElements =
                keyWaypoints.length > 0
                    ? `<Array as="points">\n${keyWaypoints.map((p) => `              <mxPoint x="${p.x}" y="${p.y}"/>`).join('\n')}\n            </Array>\n            `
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
