/**
 * Edge cell builder for Draw.io
 * Handles creation of all edge/connection types
 */

import type { D2Edge } from '@/types/drawio';
import {
    DRAWIO_COLORS,
    EDGE_STYLE_CONSTANTS,
    EDGE_GEOMETRY_CONSTANTS,
    ERD_EDGE_CONSTANTS,
    escapeXml,
    generateDrawioStyle,
} from '@/lib/constants/drawio-constants';
import { MxCellEdge, MxGeometry } from '../xml/xml-elements';
import { StyleBuilder, StylePresets } from '../xml/style-builder';
import { pickRouteAnchors, simplifyWaypoints, computePortFromAnchor } from '../geometry/geometry-utils';
import type { BoundingBox, ConnectionPorts, ArrowConfiguration, EdgeContext } from './cell-builder-types';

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
            startFill: isClassDiagram ? '0' : hasStartArrow ? '1' : '0',
            endFill: isClassDiagram ? '0' : hasEndArrow ? '1' : '0',
        };
    }

    protected getLabel(): string {
        return escapeXml(this.context.edge.label || '');
    }

    protected buildMxCellXml(style: string, geometry: MxGeometry): string {
        const { cellId, sourceCellId, targetCellId } = this.context;
        const label = this.getLabel();

        return new MxCellEdge()
            .id(cellId)
            .value(label)
            .style(style)
            .source(sourceCellId)
            .target(targetCellId)
            .withGeometry(geometry)
            .build();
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
        const { sourceBox, targetBox, edge } = this.context;
        const { source: routeSource, target: routeTarget } = pickRouteAnchors(edge.route);
        const { fallbackExit, fallbackEntry } = ERD_EDGE_CONSTANTS;

        const exit = sourceBox && routeSource
            ? computePortFromAnchor(sourceBox, routeSource, fallbackExit)
            : fallbackExit;
        const entry = targetBox && routeTarget
            ? computePortFromAnchor(targetBox, routeTarget, fallbackEntry)
            : fallbackEntry;

        return StylePresets.orthogonalEdge()
            .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth)
            .startArrow(arrows.startArrowType)
            .endArrow(arrows.endArrowType)
            .startFill(arrows.startFill as '0' | '1')
            .endFill(arrows.endFill as '0' | '1')
            .fontSize(EDGE_STYLE_CONSTANTS.fontSize)
            .fontStyle(EDGE_STYLE_CONSTANTS.fontStyle)
            .exitX(exit.x)
            .exitY(exit.y)
            .exitDx(EDGE_GEOMETRY_CONSTANTS.defaultExitDx)
            .exitDy(EDGE_GEOMETRY_CONSTANTS.defaultExitDy)
            .entryX(entry.x)
            .entryY(entry.y)
            .entryDx(EDGE_GEOMETRY_CONSTANTS.defaultEntryDx)
            .entryDy(EDGE_GEOMETRY_CONSTANTS.defaultEntryDy)
            .setProperties(this.getCustomStyleProperties())
            .build();
    }

    private getCustomStyleProperties(): Record<string, string | undefined> {
        const d2Style = this.context.edge.style;
        if (!d2Style) return {};

        const strokeDash = d2Style['stroke-dash'] || (d2Style as any).strokeDash;

        return {
            fillColor: d2Style.fill,
            strokeColor: d2Style.stroke,
            strokeWidth: d2Style.strokeWidth?.toString(),
            opacity: d2Style.opacity ? String(Math.round(d2Style.opacity * 100)) : undefined,
            dashed: strokeDash ? '1' : undefined,
            dashPattern: strokeDash ? `${strokeDash} ${strokeDash}` : undefined,
        };
    }



    private buildGeometry(): MxGeometry {
        const { sourceBox, targetBox, edge } = this.context;
        const geometry = new MxGeometry().relative();

        // Prefer route-defined geometry when available.
        if (edge.route && edge.route.length >= 2) {
            const sourcePoint = edge.route[0];
            const targetPoint = edge.route[edge.route.length - 1];
            const waypoints = edge.route.slice(1, -1);

            const keyWaypoints = waypoints.length > 0
                ? simplifyWaypoints(
                    waypoints,
                    Math.min(EDGE_GEOMETRY_CONSTANTS.defaultWaypointLimit, waypoints.length)
                )
                : [];

            geometry
                .sourcePoint(sourcePoint.x, sourcePoint.y)
                .waypoints(keyWaypoints)
                .targetPoint(targetPoint.x, targetPoint.y);

            return geometry;
        }

        if (!sourceBox || !targetBox) {
            return geometry;
        }

        // Fallback: explicit source/target points derived from ports.
        const { source: routeSource, target: routeTarget } = pickRouteAnchors(edge.route);
        const { fallbackExit, fallbackEntry } = ERD_EDGE_CONSTANTS;
        const exit = routeSource ? computePortFromAnchor(sourceBox, routeSource, fallbackExit) : fallbackExit;
        const entry = routeTarget ? computePortFromAnchor(targetBox, routeTarget, fallbackEntry) : fallbackEntry;

        const sourcePoint = {
            x: sourceBox.x + exit.x * sourceBox.width,
            y: sourceBox.y + exit.y * sourceBox.height,
        };
        const targetPoint = {
            x: targetBox.x + entry.x * targetBox.width,
            y: targetBox.y + entry.y * targetBox.height,
        };

        geometry
            .sourcePoint(sourcePoint.x, sourcePoint.y)
            .targetPoint(targetPoint.x, targetPoint.y);

        return geometry;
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
        const ports = this.computePorts();

        return StylePresets.orthogonalEdge()
            .startArrow(arrows.startArrowType)
            .startFill(arrows.startFill as '0' | '1')
            .endArrow(arrows.endArrowType)
            .endFill(arrows.endFill as '0' | '1')
            .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth)
            .fontSize(EDGE_STYLE_CONSTANTS.fontSize)
            .labelBackgroundColor('none')
            .exitX(ports.exitX)
            .exitY(ports.exitY)
            .exitDx(0)
            .exitDy(0)
            .entryX(ports.entryX)
            .entryY(ports.entryY)
            .entryDx(0)
            .entryDy(0)
            .setProperties(this.getCustomStyleProperties())
            .build();
    }

    private getCustomStyleProperties(): Record<string, string | undefined> {
        const d2Style = this.context.edge.style;
        if (!d2Style) return {};

        const strokeDash = d2Style['stroke-dash'] || (d2Style as any).strokeDash;

        return {
            fillColor: d2Style.fill,
            strokeColor: d2Style.stroke,
            strokeWidth: d2Style.strokeWidth?.toString(),
            opacity: d2Style.opacity ? String(Math.round(d2Style.opacity * 100)) : undefined,
            dashed: strokeDash ? '1' : undefined,
            dashPattern: strokeDash ? `${strokeDash} ${strokeDash}` : undefined,
        };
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

    private buildGeometry(): MxGeometry {
        const { sourceBox, targetBox, edge } = this.context;
        const geometry = new MxGeometry().relative();

        if (!sourceBox || !targetBox) {
            return geometry;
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

        geometry
            .sourcePoint(sourcePoint.x, sourcePoint.y)
            .waypoints(waypoints)
            .targetPoint(targetPoint.x, targetPoint.y);

        return geometry;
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

        let builder: StyleBuilder;
        // Use orthogonal edges by default to avoid edge intersections
        // Curved edges can cause crossing when connecting distant containers
        if (edge.isCurve && this.shouldUseCurvedEdge()) {
            builder = StylePresets.curvedEdge()
                .startArrow(arrows.startArrowType)
                .endArrow(arrows.endArrowType)
                .startFill(arrows.startFill as '0' | '1')
                .endFill(arrows.endFill as '0' | '1')
                .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth)
                .labelBackgroundColor('none');
        } else {
            builder = StylePresets.orthogonalEdge()
                .startArrow(arrows.startArrowType)
                .endArrow(arrows.endArrowType)
                .startFill(arrows.startFill as '0' | '1')
                .endFill(arrows.endFill as '0' | '1')
                .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth);

            // Only add exit/entry ports for non-curved (orthogonal) edges
            // Curved edges use waypoints for routing and exit/entry disables that
            if (isBidirectional) {
                const exitX = isReturnEdge ? 1 : 0;
                const entryX = isReturnEdge ? 0 : 1;
                builder
                    .exitX(exitX)
                    .exitY(0.5)
                    .exitDx(0)
                    .exitDy(0)
                    .entryX(entryX)
                    .entryY(0.5)
                    .entryDx(0)
                    .entryDy(0);
            }
        }

        return builder
            .setProperties(this.getCustomStyleProperties())
            .build();
    }

    /**
     * Determine if curved edges should be used.
     * Curved edges can cause intersections when connecting distant nodes,
     * so we default to orthogonal routing which handles obstacle avoidance.
     */
    private shouldUseCurvedEdge(): boolean {
        const { edge } = this.context;
        
        // Only use curved edges for short connections (within same container)
        // Check if source and target have similar positions (rough heuristic)
        if (edge.route && edge.route.length >= 2) {
            const start = edge.route[0];
            const end = edge.route[edge.route.length - 1];
            
            // If horizontal or vertical distance is large, use orthogonal
            const horizontalDistance = Math.abs(end.x - start.x);
            const verticalDistance = Math.abs(end.y - start.y);
            
            // Threshold: if distance > 500 units, use orthogonal routing
            const DISTANCE_THRESHOLD = 500;
            if (horizontalDistance > DISTANCE_THRESHOLD || verticalDistance > DISTANCE_THRESHOLD) {
                return false;
            }
        }
        
        // Default to curved for short connections
        return true;
    }

    private getCustomStyleProperties(): Record<string, string | undefined> {
        const d2Style = this.context.edge.style;
        if (!d2Style) return {};

        const strokeDash = d2Style['stroke-dash'] || (d2Style as any).strokeDash;

        return {
            fillColor: d2Style.fill,
            strokeColor: d2Style.stroke,
            strokeWidth: d2Style.strokeWidth?.toString(),
            opacity: d2Style.opacity ? String(Math.round(d2Style.opacity * 100)) : undefined,
            dashed: strokeDash ? '1' : undefined,
            dashPattern: strokeDash ? `${strokeDash} ${strokeDash}` : undefined,
        };
    }



    private buildGeometry(): MxGeometry {
        const { edge, isBidirectional } = this.context;
        const geometry = new MxGeometry().relative();

        if (edge.route && edge.route.length > 0) {
            return this.buildRouteGeometry(geometry);
        }

        if (isBidirectional) {
            // Empty waypoints for bidirectional edges
            geometry.waypoints([]);
        }

        return geometry;
    }

    private buildRouteGeometry(geometry: MxGeometry): MxGeometry {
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

            geometry
                .sourcePoint(sourcePoint.x, sourcePoint.y)
                .waypoints(keyWaypoints)
                .targetPoint(targetPoint.x, targetPoint.y);
        } else {
            // Fallback for empty routes
            geometry.waypoints([]);
        }

        return geometry;
    }
}
