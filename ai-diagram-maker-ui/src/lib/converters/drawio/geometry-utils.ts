/**
 * Geometry utilities for diagram layout and positioning
 */

import type { D2Node, D2Edge } from '@/types/drawio';
import { GEOMETRY_CONSTANTS } from '@/lib/constants/drawio-constants';

/**
 * Clamp a number between min and max values
 */
export function clampNumber(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

/**
 * Check if value is a finite number
 */
export function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Check if value is a valid point with x and y coordinates
 */
export function isPoint(value: unknown): value is { x: number; y: number } {
    if (!value || typeof value !== 'object') return false;
    const v = value as { x?: unknown; y?: unknown };
    return isFiniteNumber(v.x) && isFiniteNumber(v.y);
}

/**
 * Normalize diagram geometry by shifting all coordinates into positive space
 * This ensures the diagram fits within the Draw.io canvas
 */
export function normalizeDiagramGeometry(shapes: D2Node[], edges: D2Edge[]): { shapes: D2Node[]; edges: D2Edge[] } {
    if (shapes.length === 0 && edges.length === 0) {
        return { shapes, edges };
    }

    // Shift everything into positive space (Draw.io page) if D2 coordinates are negative.
    const xs = [
        ...shapes.map(s => s.position?.x ?? 0),
        ...edges.flatMap(e => (e.route ?? []).map((p: { x: number; y: number }) => p.x))
    ];
    const ys = [
        ...shapes.map(s => s.position?.y ?? 0),
        ...edges.flatMap(e => (e.route ?? []).map((p: { x: number; y: number }) => p.y))
    ];

    const minX = xs.length ? Math.min(...xs) : 0;
    const minY = ys.length ? Math.min(...ys) : 0;

    const margin = GEOMETRY_CONSTANTS.minMargin;
    const offsetX = minX < margin ? (margin - minX) : 0;
    const offsetY = minY < margin ? (margin - minY) : 0;

    if (offsetX === 0 && offsetY === 0) {
        return { shapes, edges };
    }

    const shiftedShapes = shapes.map(s => ({
        ...s,
        position: {
            x: (s.position?.x ?? 0) + offsetX,
            y: (s.position?.y ?? 0) + offsetY,
        }
    }));

    const shiftedEdges = edges.map(e => ({
        ...e,
        route: (e.route ?? []).map((p: { x: number; y: number }) => ({ x: p.x + offsetX, y: p.y + offsetY }))
    }));

    return { shapes: shiftedShapes, edges: shiftedEdges };
}

/**
 * Pick route anchors from edge route (source, target, and inner waypoints)
 */
export function pickRouteAnchors(route: unknown): {
    source?: { x: number; y: number };
    target?: { x: number; y: number };
    inner: Array<{ x: number; y: number }>
} {
    const points = Array.isArray(route) ? route.filter(isPoint) : [];
    if (points.length === 0) return { inner: [] };

    const first = points[0];
    const last = points[points.length - 1];
    const inner = points.slice(1, -1);
    return { source: first, target: last, inner };
}

/**
 * Remove consecutive duplicate points from an array
 * Preserves the first point and removes duplicates that match the previous point
 */
function removeDuplicatePoints(points: Array<{ x: number; y: number }>): Array<{ x: number; y: number }> {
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
export function simplifyWaypoints(points: Array<{ x: number; y: number }>, maxPoints: number): Array<{ x: number; y: number }> {
    if (points.length <= maxPoints) return points;

    // Keep first, middle(s), last to preserve general path.
    const result: Array<{ x: number; y: number }> = [];
    result.push(points[0]);
    if (maxPoints > 2) {
        const step = (points.length - 1) / (maxPoints - 1);
        for (let i = 1; i < maxPoints - 1; i++) {
            result.push(points[Math.round(i * step)]);
        }
    }
    result.push(points[points.length - 1]);

    // Remove consecutive duplicates
    return removeDuplicatePoints(result);
}

/**
 * Compute connection port coordinates from anchor point relative to a box
 * Returns normalized coordinates (0-1) for Draw.io connection points
 */
export function computePortFromAnchor(
    box: { x: number; y: number; width: number; height: number },
    anchor: { x: number; y: number },
    fallback: { x: number; y: number }
): { x: number; y: number } {
    const left = box.x;
    const right = box.x + box.width;
    const top = box.y;
    const bottom = box.y + box.height;

    const dxLeft = Math.abs(anchor.x - left);
    const dxRight = Math.abs(anchor.x - right);
    const dyTop = Math.abs(anchor.y - top);
    const dyBottom = Math.abs(anchor.y - bottom);

    const min = Math.min(dxLeft, dxRight, dyTop, dyBottom);
    if (!isFinite(min)) return fallback;

    // Snap to the nearest side, then normalize the other coordinate.
    if (min === dxLeft) {
        return { x: 0, y: clampNumber((anchor.y - top) / Math.max(1, box.height), 0, 1) };
    }
    if (min === dxRight) {
        return { x: 1, y: clampNumber((anchor.y - top) / Math.max(1, box.height), 0, 1) };
    }
    if (min === dyTop) {
        return { x: clampNumber((anchor.x - left) / Math.max(1, box.width), 0, 1), y: 0 };
    }
    return { x: clampNumber((anchor.x - left) / Math.max(1, box.width), 0, 1), y: 1 };
}

/**
 * Calculate diagram bounds from cell geometries
 * Used for dynamic page sizing
 */
export function calculateDiagramBounds(cells: string[]): { maxX: number; maxY: number } {
    let maxX = 827; // Default A4 width
    let maxY = 1169; // Default A4 height

    cells.forEach(cell => {
        const geometryMatch = cell.match(/x="([\d.]+)"\s+y="([\d.]+)"\s+width="([\d.]+)"\s+height="([\d.]+)"/);
        if (geometryMatch) {
            const x = parseFloat(geometryMatch[1]);
            const y = parseFloat(geometryMatch[2]);
            const width = parseFloat(geometryMatch[3]);
            const height = parseFloat(geometryMatch[4]);

            maxX = Math.max(maxX, x + width);
            maxY = Math.max(maxY, y + height);
        }
    });

    return { maxX, maxY };
}
