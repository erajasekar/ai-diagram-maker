/**
 * Geometry calculation utilities for diagrams
 */

import type { Point } from './validators';
import { NumberValidator } from './validators';

export type BoundingBox = { x: number; y: number; width: number; height: number };

/**
 * Port calculator - computes connection points on boxes
 */
export class PortCalculator {
    /**
     * Compute connection port coordinates from anchor point relative to a box
     * Returns normalized coordinates (0-1) for Draw.io connection points
     */
    public computeFromAnchor(box: BoundingBox, anchor: Point, fallback: Point): Point {
        const left = box.x;
        const right = box.x + box.width;
        const top = box.y;
        const bottom = box.y + box.height;

        const distances = {
            left: Math.abs(anchor.x - left),
            right: Math.abs(anchor.x - right),
            top: Math.abs(anchor.y - top),
            bottom: Math.abs(anchor.y - bottom),
        };

        const min = Math.min(distances.left, distances.right, distances.top, distances.bottom);
        if (!isFinite(min)) return fallback;

        // Snap to the nearest side, then normalize the other coordinate.
        if (min === distances.left) {
            return {
                x: 0,
                y: NumberValidator.clamp((anchor.y - top) / Math.max(1, box.height), 0, 1),
            };
        }
        if (min === distances.right) {
            return {
                x: 1,
                y: NumberValidator.clamp((anchor.y - top) / Math.max(1, box.height), 0, 1),
            };
        }
        if (min === distances.top) {
            return {
                x: NumberValidator.clamp((anchor.x - left) / Math.max(1, box.width), 0, 1),
                y: 0,
            };
        }
        return {
            x: NumberValidator.clamp((anchor.x - left) / Math.max(1, box.width), 0, 1),
            y: 1,
        };
    }
}

/**
 * Diagram bounds calculator - extracts dimensions from XML cells
 */
export class DiagramBoundsCalculator {
    private static readonly DEFAULT_A4_WIDTH = 827;
    private static readonly DEFAULT_A4_HEIGHT = 1169;
    private static readonly GEOMETRY_REGEX =
        /x="([\d.]+)"\s+y="([\d.]+)"\s+width="([\d.]+)"\s+height="([\d.]+)"/;

    /**
     * Calculate diagram bounds from cell geometries
     * Used for dynamic page sizing
     */
    public calculate(cells: string[]): { maxX: number; maxY: number } {
        let maxX = DiagramBoundsCalculator.DEFAULT_A4_WIDTH;
        let maxY = DiagramBoundsCalculator.DEFAULT_A4_HEIGHT;

        cells.forEach((cell) => {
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
            maxY: y + height,
        };
    }
}
