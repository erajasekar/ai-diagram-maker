/**
 * ERD edge builder for Draw.io
 */

import {
    EDGE_STYLE_CONSTANTS,
    EDGE_GEOMETRY_CONSTANTS,
    ERD_EDGE_CONSTANTS,
} from '@/lib/constants/drawio-constants';
import { MxGeometry } from '../../xml/xml-elements';
import { StylePresets } from '../../xml/style-builder';
import { pickRouteAnchors, computePortFromAnchor } from '../../geometry/geometry-utils';
import type { ArrowConfiguration, EdgeContext } from '../cell-builder-types';
import { EdgeBuilder } from './edge-builder-base';

/**
 * Builds ERD (Entity Relationship Diagram) edges
 */
export class ERDEdgeBuilder extends EdgeBuilder {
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
        // IMPORTANT:
        // D2 provides an auto-routed `edge.route` even when the user didn't specify any routing.
        // When we serialize that route into mxGeometry points, draw.io treats it as an explicit
        // path and creates unnecessary orthogonal turns.
        //
        // For ERD diagrams we already set `exitX/exitY` + `entryX/entryY` in the edge style.
        // Let draw.io auto-route from these ports for cleaner edges.
        return new MxGeometry().relative();
    }
}

export type { EdgeContext };
