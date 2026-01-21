/**
 * Geometry utilities for diagram layout and positioning
 */

import type { D2Node, D2Edge } from '@/types/drawio';
import { GEOMETRY_CONSTANTS } from '@/lib/constants/drawio-constants';

/**
 * Type definitions for geometry operations
 */
export type Point = { x: number; y: number };
export type BoundingBox = { x: number; y: number; width: number; height: number };

/**
 * Number validation utilities
 */
export class NumberValidator {
    /**
     * Clamp a number between min and max values
     */
    public static clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, value));
    }

    /**
     * Check if value is a finite number
     */
    public static isFinite(value: unknown): value is number {
        return typeof value === 'number' && Number.isFinite(value);
    }
}

/**
 * Point validation and operations
 */
export class PointValidator {
    /**
     * Check if value is a valid point with x and y coordinates
     */
    public static isValid(value: unknown): value is Point {
        if (!value || typeof value !== 'object') return false;
        const v = value as { x?: unknown; y?: unknown };
        return NumberValidator.isFinite(v.x) && NumberValidator.isFinite(v.y);
    }

    /**
     * Filter array to only include valid points
     */
    public static filterValid(points: unknown[]): Point[] {
        return points.filter(this.isValid);
    }
}

/**
 * Coordinate offset calculator for diagram normalization
 */
class CoordinateOffsetCalculator {
    /**
     * Calculate required offset to shift coordinates into positive space
     */
    public calculate(shapes: D2Node[], edges: D2Edge[]): { offsetX: number; offsetY: number } {
        const xs = [
            ...shapes.map(s => s.position?.x ?? 0),
            ...edges.flatMap(e => (e.route ?? []).map((p: Point) => p.x))
        ];
        const ys = [
            ...shapes.map(s => s.position?.y ?? 0),
            ...edges.flatMap(e => (e.route ?? []).map((p: Point) => p.y))
        ];

        const minX = xs.length ? Math.min(...xs) : 0;
        const minY = ys.length ? Math.min(...ys) : 0;

        const margin = GEOMETRY_CONSTANTS.minMargin;
        const offsetX = minX < margin ? (margin - minX) : 0;
        const offsetY = minY < margin ? (margin - minY) : 0;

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
            edges: this.shiftEdges(edges, offsetX, offsetY)
        };
    }

    private shiftShapes(shapes: D2Node[], offsetX: number, offsetY: number): D2Node[] {
        return shapes.map(s => ({
            ...s,
            position: {
                x: (s.position?.x ?? 0) + offsetX,
                y: (s.position?.y ?? 0) + offsetY,
            }
        }));
    }

    private shiftEdges(edges: D2Edge[], offsetX: number, offsetY: number): D2Edge[] {
        return edges.map(e => ({
            ...e,
            route: (e.route ?? []).map((p: Point) => ({
                x: p.x + offsetX,
                y: p.y + offsetY
            }))
        }));
    }
}

/**
 * Route processor - handles edge route operations
 */
export class RouteProcessor {
    /**
     * Pick route anchors from edge route (source, target, and inner waypoints)
     */
    public pickAnchors(route: unknown): {
        source?: Point;
        target?: Point;
        inner: Point[]
    } {
        const points = Array.isArray(route) ? PointValidator.filterValid(route) : [];
        if (points.length === 0) return { inner: [] };

        const first = points[0];
        const last = points[points.length - 1];
        const inner = points.slice(1, -1);
        return { source: first, target: last, inner };
    }

    /**
     * Remove consecutive duplicate points from an array
     */
    private removeDuplicates(points: Point[]): Point[] {
        return points.filter((point, index, array) => {
            // Always keep the first point
            if (index === 0) return true;

            // Keep point if it differs from the previous point
            const previousPoint = array[index - 1];
            return point.x !== previousPoint.x || point.y !== previousPoint.y;
        });
    }

    /**
     * Simplify waypoints by keeping only a maximum number of points
     * Preserves first, last, and evenly distributed middle points
     */
    public simplifyWaypoints(points: Point[], maxPoints: number): Point[] {
        if (points.length <= maxPoints) return points;

        // Keep first, middle(s), last to preserve general path.
        const result: Point[] = [];
        result.push(points[0]);
        if (maxPoints > 2) {
            const step = (points.length - 1) / (maxPoints - 1);
            for (let i = 1; i < maxPoints - 1; i++) {
                result.push(points[Math.round(i * step)]);
            }
        }
        result.push(points[points.length - 1]);

        // Remove consecutive duplicates
        return this.removeDuplicates(result);
    }
}

/**
 * Port calculator - computes connection points on boxes
 */
export class PortCalculator {
    /**
     * Compute connection port coordinates from anchor point relative to a box
     * Returns normalized coordinates (0-1) for Draw.io connection points
     */
    public computeFromAnchor(
        box: BoundingBox,
        anchor: Point,
        fallback: Point
    ): Point {
        const left = box.x;
        const right = box.x + box.width;
        const top = box.y;
        const bottom = box.y + box.height;

        const distances = {
            left: Math.abs(anchor.x - left),
            right: Math.abs(anchor.x - right),
            top: Math.abs(anchor.y - top),
            bottom: Math.abs(anchor.y - bottom)
        };

        const min = Math.min(distances.left, distances.right, distances.top, distances.bottom);
        if (!isFinite(min)) return fallback;

        // Snap to the nearest side, then normalize the other coordinate.
        if (min === distances.left) {
            return { x: 0, y: NumberValidator.clamp((anchor.y - top) / Math.max(1, box.height), 0, 1) };
        }
        if (min === distances.right) {
            return { x: 1, y: NumberValidator.clamp((anchor.y - top) / Math.max(1, box.height), 0, 1) };
        }
        if (min === distances.top) {
            return { x: NumberValidator.clamp((anchor.x - left) / Math.max(1, box.width), 0, 1), y: 0 };
        }
        return { x: NumberValidator.clamp((anchor.x - left) / Math.max(1, box.width), 0, 1), y: 1 };
    }
}

/**
 * Diagram bounds calculator - extracts dimensions from XML cells
 */
export class DiagramBoundsCalculator {
    private static readonly DEFAULT_A4_WIDTH = 827;
    private static readonly DEFAULT_A4_HEIGHT = 1169;
    private static readonly GEOMETRY_REGEX = /x="([\d.]+)"\s+y="([\d.]+)"\s+width="([\d.]+)"\s+height="([\d.]+)"/;

    /**
     * Calculate diagram bounds from cell geometries
     * Used for dynamic page sizing
     */
    public calculate(cells: string[]): { maxX: number; maxY: number } {
        let maxX = DiagramBoundsCalculator.DEFAULT_A4_WIDTH;
        let maxY = DiagramBoundsCalculator.DEFAULT_A4_HEIGHT;

        cells.forEach(cell => {
            const bounds = this.extractCellBounds(cell);
            if (bounds) {
                maxX = Math.max(maxX, bounds.maxX);
                maxY = Math.max(maxY, bounds.maxY);
            }
        });

        return { maxX, maxY };
    }

    private extractCellBounds(cell: string): { maxX: number; maxY: number } | null {
        const geometryMatch = cell.match(DiagramBoundsCalculator.GEOMETRY_REGEX);
        if (!geometryMatch) return null;

        const x = parseFloat(geometryMatch[1]);
        const y = parseFloat(geometryMatch[2]);
        const width = parseFloat(geometryMatch[3]);
        const height = parseFloat(geometryMatch[4]);

        return {
            maxX: x + width,
            maxY: y + height
        };
    }
}

// ========================================
// Legacy function exports for backward compatibility
// ========================================

/**
 * @deprecated Use NumberValidator.clamp instead
 */
export function clampNumber(value: number, min: number, max: number): number {
    return NumberValidator.clamp(value, min, max);
}

/**
 * @deprecated Use NumberValidator.isFinite instead
 */
export function isFiniteNumber(value: unknown): value is number {
    return NumberValidator.isFinite(value);
}

/**
 * @deprecated Use PointValidator.isValid instead
 */
export function isPoint(value: unknown): value is Point {
    return PointValidator.isValid(value);
}

/**
 * @deprecated Use GeometryNormalizer class instead
 */
export function normalizeDiagramGeometry(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
    const normalizer = new GeometryNormalizer();
    return normalizer.normalize(shapes, edges);
}

/**
 * @deprecated Use RouteProcessor class instead
 */
export function pickRouteAnchors(route: unknown): {
    source?: Point;
    target?: Point;
    inner: Point[]
} {
    const processor = new RouteProcessor();
    return processor.pickAnchors(route);
}

/**
 * @deprecated Use RouteProcessor class instead
 */
export function simplifyWaypoints(points: Point[], maxPoints: number): Point[] {
    const processor = new RouteProcessor();
    return processor.simplifyWaypoints(points, maxPoints);
}

/**
 * @deprecated Use PortCalculator class instead
 */
export function computePortFromAnchor(
    box: BoundingBox,
    anchor: Point,
    fallback: Point
): Point {
    const calculator = new PortCalculator();
    return calculator.computeFromAnchor(box, anchor, fallback);
}

/**
 * @deprecated Use DiagramBoundsCalculator class instead
 */
export function calculateDiagramBounds(cells: string[]): { maxX: number; maxY: number } {
    const calculator = new DiagramBoundsCalculator();
    return calculator.calculate(cells);
}
