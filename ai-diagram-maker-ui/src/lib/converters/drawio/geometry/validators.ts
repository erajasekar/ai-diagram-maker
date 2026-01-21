/**
 * Validation utilities for geometry operations
 */

export type Point = { x: number; y: number };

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
