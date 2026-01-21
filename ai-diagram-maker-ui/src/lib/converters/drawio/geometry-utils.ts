/**
 * Geometry utilities for diagram layout and positioning
 * Simplified facade that re-exports from specialized modules
 */

import type { D2Node, D2Edge } from '@/types/drawio';

// Re-export types
export type { Point } from './validators';
export type { BoundingBox } from './geometry-calculators';

// Re-export classes
export { NumberValidator, PointValidator } from './validators';
export { GeometryNormalizer } from './diagram-normalizer';
export { RouteProcessor } from './route-processor';
export { PortCalculator, DiagramBoundsCalculator } from './geometry-calculators';

// Import for deprecated functions
import type { Point } from './validators';
import { NumberValidator, PointValidator } from './validators';
import { GeometryNormalizer } from './diagram-normalizer';
import { RouteProcessor } from './route-processor';
import { PortCalculator, DiagramBoundsCalculator } from './geometry-calculators';
import type { BoundingBox } from './geometry-calculators';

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
export function normalizeDiagramGeometry(
    shapes: D2Node[],
    edges: D2Edge[]
): { shapes: D2Node[]; edges: D2Edge[] } {
    const normalizer = new GeometryNormalizer();
    return normalizer.normalize(shapes, edges);
}

/**
 * @deprecated Use RouteProcessor class instead
 */
export function pickRouteAnchors(route: unknown): {
    source?: Point;
    target?: Point;
    inner: Point[];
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
