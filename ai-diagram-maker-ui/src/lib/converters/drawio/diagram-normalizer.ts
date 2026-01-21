/**
 * Diagram geometry normalization utilities
 * Ensures all coordinates are in positive space for Draw.io
 */

import type { D2Node, D2Edge } from '@/types/drawio';
import { GEOMETRY_CONSTANTS } from '@/lib/constants/drawio-constants';
import type { Point } from './validators';

/**
 * Coordinate offset calculator for diagram normalization
 */
class CoordinateOffsetCalculator {
    /**
     * Calculate required offset to shift coordinates into positive space
     */
    public calculate(shapes: D2Node[], edges: D2Edge[]): { offsetX: number; offsetY: number } {
        const xs = [
            ...shapes.map((s) => s.position?.x ?? 0),
            ...edges.flatMap((e) => (e.route ?? []).map((p: Point) => p.x)),
        ];
        const ys = [
            ...shapes.map((s) => s.position?.y ?? 0),
            ...edges.flatMap((e) => (e.route ?? []).map((p: Point) => p.y)),
        ];

        const minX = xs.length ? Math.min(...xs) : 0;
        const minY = ys.length ? Math.min(...ys) : 0;

        const margin = GEOMETRY_CONSTANTS.minMargin;
        const offsetX = minX < margin ? margin - minX : 0;
        const offsetY = minY < margin ? margin - minY : 0;

        return { offsetX, offsetY };
    }
}

/**
 * Geometry normalizer - shifts coordinates into positive space
 */
export class GeometryNormalizer {
    private readonly offsetCalculator: CoordinateOffsetCalculator;

    constructor() {
        this.offsetCalculator = new CoordinateOffsetCalculator();
    }

    /**
     * Normalize diagram geometry by shifting all coordinates into positive space
     * This ensures the diagram fits within the Draw.io canvas
     */
    public normalize(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
        if (shapes.length === 0 && edges.length === 0) {
            return { shapes, edges };
        }

        const { offsetX, offsetY } = this.offsetCalculator.calculate(shapes, edges);

        if (offsetX === 0 && offsetY === 0) {
            return { shapes, edges };
        }

        return {
            shapes: this.shiftShapes(shapes, offsetX, offsetY),
            edges: this.shiftEdges(edges, offsetX, offsetY),
        };
    }

    private shiftShapes(shapes: D2Node[], offsetX: number, offsetY: number): D2Node[] {
        return shapes.map((s) => ({
            ...s,
            position: {
                x: (s.position?.x ?? 0) + offsetX,
                y: (s.position?.y ?? 0) + offsetY,
            },
        }));
    }

    private shiftEdges(edges: D2Edge[], offsetX: number, offsetY: number): D2Edge[] {
        return edges.map((e) => ({
            ...e,
            route: (e.route ?? []).map((p: Point) => ({
                x: p.x + offsetX,
                y: p.y + offsetY,
            })),
        }));
    }
}
