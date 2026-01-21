/**
 * Route processing utilities for edge waypoints
 */

import type { Point } from './validators';
import { PointValidator } from './validators';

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
        inner: Point[];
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
