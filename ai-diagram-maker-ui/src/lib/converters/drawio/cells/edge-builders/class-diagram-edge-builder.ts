/**
 * Class diagram edge builder for Draw.io
 */

import { EDGE_STYLE_CONSTANTS } from '@/lib/constants/drawio-constants';
import { MxGeometry } from '../../xml/xml-elements';
import { StylePresets } from '../../xml/style-builder';
import { pickRouteAnchors, simplifyWaypoints, computePortFromAnchor } from '../../geometry/geometry-utils';
import type { ArrowConfiguration, ConnectionPorts, EdgeContext } from '../cell-builder-types';
import { EdgeBuilder } from './edge-builder-base';

/**
 * Builds class diagram edges with orthogonal routing
 */
export class ClassDiagramEdgeBuilder extends EdgeBuilder {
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

export type { EdgeContext };
