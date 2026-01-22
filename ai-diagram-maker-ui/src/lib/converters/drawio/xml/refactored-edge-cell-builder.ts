/**
 * REFACTORED Edge Cell Builder
 * This is an example showing how edge-cell-builder.ts would look after refactoring
 * 
 * DO NOT USE YET - This is a reference implementation for the refactoring
 */

import type { D2Edge } from '@/types/drawio';
import {
    EDGE_STYLE_CONSTANTS,
} from '@/lib/constants/drawio-constants';
import { pickRouteAnchors, simplifyWaypoints, computePortFromAnchor } from '../geometry/geometry-utils';
import type { BoundingBox, ConnectionPorts, ArrowConfiguration, EdgeContext } from '../cells/cell-builder-types';
import { ArrowPresenceValidator, ArrowConfigurationBuilder } from '../../diagram-types/sequence-diagram/arrow-types';
import { MxCellEdge, MxGeometry } from './xml-elements';
import { StyleBuilder, StylePresets } from './style-builder';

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
     */
    protected getArrowConfiguration(): ArrowConfiguration {
        const { edge, isClassDiagram } = this.context;

        const hasStartArrow = this.arrowValidator.isVisible(edge.srcArrow);
        const hasEndArrow = this.arrowValidator.isVisible(edge.dstArrow);

        const builder = new ArrowConfigurationBuilder();

        if (hasStartArrow) {
            const arrowType = isClassDiagram ? 'open' : 'classic';
            const fill = isClassDiagram ? '0' : '1';
            builder.withStartArrow(arrowType, fill);
        }

        if (hasEndArrow) {
            const arrowType = isClassDiagram ? 'open' : 'classic';
            const fill = isClassDiagram ? '0' : '1';
            builder.withEndArrow(arrowType, fill);
        }

        return builder.build();
    }

    protected getLabel(): string {
        return this.context.edge.label || '';
    }

    /**
     * Apply custom D2 style properties to a style builder
     */
    protected applyCustomStyles(builder: StyleBuilder): StyleBuilder {
        const d2Style = this.context.edge.style;
        if (!d2Style) return builder;

        if (d2Style.fill) builder.fillColor(d2Style.fill);
        if (d2Style.stroke) builder.strokeColor(d2Style.stroke);
        if (d2Style.strokeWidth !== undefined) builder.strokeWidth(d2Style.strokeWidth);
        if (d2Style.fontSize !== undefined) builder.fontSize(d2Style.fontSize);
        if (d2Style.opacity !== undefined) builder.set('opacity', Math.round(d2Style.opacity * 100));
        if (d2Style['stroke-dash'] !== undefined) {
            const dashValue = d2Style['stroke-dash'];
            builder.dashed(`${dashValue} ${dashValue}`);
        }

        return builder;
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

        return new MxCellEdge()
            .id(this.context.cellId)
            .value(this.getLabel())
            .style(style)
            .source(this.context.sourceCellId)
            .target(this.context.targetCellId)
            .withGeometry(geometry)
            .build();
    }

    private buildStyle(arrows: ArrowConfiguration): string {
        const { edgeIndex } = this.context;
        const exitY = edgeIndex === 2 ? 0.75 : 0.25;
        const entryY = edgeIndex === 2 ? 0.75 : 0.25;

        const styleBuilder = StylePresets.orthogonalEdge()
            .rounded(false)
            .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth)
            .startArrow(arrows.startArrowType)
            .endArrow(arrows.endArrowType)
            .startFill(arrows.startFill)
            .endFill(arrows.endFill)
            .fontSize(EDGE_STYLE_CONSTANTS.fontSize)
            .fontStyle(EDGE_STYLE_CONSTANTS.fontStyle)
            .exitX(1)
            .exitY(exitY)
            .exitDx(0)
            .exitDy(0)
            .entryX(0)
            .entryY(entryY)
            .entryDx(0)
            .entryDy(0);

        return this.applyCustomStyles(styleBuilder).build();
    }

    private buildGeometry(): MxGeometry {
        const { edgeIndex, totalEdges } = this.context;
        const geometry = new MxGeometry().relative();

        if (edgeIndex === 2 && totalEdges >= 3) {
            geometry.waypoint(350, 400).waypoint(850, 400);
        }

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

        return new MxCellEdge()
            .id(this.context.cellId)
            .value(this.getLabel())
            .style(style)
            .source(this.context.sourceCellId)
            .target(this.context.targetCellId)
            .withGeometry(geometry)
            .build();
    }

    private buildStyle(arrows: ArrowConfiguration): string {
        const ports = this.computePorts();

        const styleBuilder = StylePresets.orthogonalEdge()
            .rounded(false)
            .endArrow(arrows.endArrowType)
            .endFill(arrows.endFill)
            .startArrow(arrows.startArrowType)
            .startFill(arrows.startFill)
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
            .entryDy(0);

        return this.applyCustomStyles(styleBuilder).build();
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
            .waypoints(waypoints)
            .sourcePoint(sourcePoint.x, sourcePoint.y)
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

        return new MxCellEdge()
            .id(this.context.cellId)
            .value(this.getLabel())
            .style(style)
            .source(this.context.sourceCellId)
            .target(this.context.targetCellId)
            .withGeometry(geometry)
            .build();
    }

    private buildStyle(arrows: ArrowConfiguration): string {
        const { edge, isBidirectional, isReturnEdge } = this.context;

        let styleBuilder: StyleBuilder;

        if (edge.isCurve) {
            styleBuilder = StylePresets.curvedEdge()
                .startArrow(arrows.startArrowType)
                .endArrow(arrows.endArrowType)
                .startFill(arrows.startFill)
                .endFill(arrows.endFill)
                .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth)
                .labelBackgroundColor('none');
        } else {
            styleBuilder = StylePresets.orthogonalEdge()
                .startArrow(arrows.startArrowType)
                .endArrow(arrows.endArrowType)
                .startFill(arrows.startFill)
                .endFill(arrows.endFill)
                .strokeWidth(EDGE_STYLE_CONSTANTS.defaultStrokeWidth);

            // Only add exit/entry ports for non-curved (orthogonal) edges
            if (isBidirectional) {
                const exitX = isReturnEdge ? 1 : 0;
                const entryX = isReturnEdge ? 0 : 1;

                styleBuilder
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

        return this.applyCustomStyles(styleBuilder).build();
    }

    private buildGeometry(): MxGeometry {
        const { edge } = this.context;
        const geometry = new MxGeometry().relative();

        if (!edge.route || edge.route.length === 0) {
            return geometry;
        }

        // For routes with 2+ points, use first and last as source/target
        // and middle points as waypoints
        if (edge.route.length >= 2) {
            const sourcePoint = edge.route[0];
            const targetPoint = edge.route[edge.route.length - 1];
            const waypoints = edge.route.slice(1, -1);

            // Simplify waypoints if there are too many
            const maxWaypoints = waypoints.length > 4 ? 3 : waypoints.length;
            const keyWaypoints =
                waypoints.length > maxWaypoints
                    ? simplifyWaypoints(waypoints, maxWaypoints)
                    : waypoints;

            geometry
                .waypoints(keyWaypoints)
                .sourcePoint(sourcePoint.x, sourcePoint.y)
                .targetPoint(targetPoint.x, targetPoint.y);
        }

        return geometry;
    }
}
