/**
 * Flowchart edge builder for Draw.io
 */

import { EDGE_STYLE_CONSTANTS } from '@/lib/constants/drawio-constants';
import { MxGeometry } from '../../xml/xml-elements';
import { StyleBuilder, StylePresets } from '../../xml/style-builder';
import { simplifyWaypoints } from '../../geometry/geometry-utils';
import type { ArrowConfiguration, EdgeContext } from '../cell-builder-types';
import { EdgeBuilder } from './edge-builder-base';

/**
 * Builds flowchart edges with support for curved and straight lines
 */
export class FlowchartEdgeBuilder extends EdgeBuilder {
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

export type { EdgeContext };
