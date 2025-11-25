/**
 * Shared editor configuration constants
 * Used across multiple files for consistency
 */
export const EDITOR_CONFIG = {
    /** Line height in pixels (based on line-height: 1.5 * 14.4px base font) */
    LINE_HEIGHT: 21.6,

    /** Debounce delay for D2 compilation in milliseconds */
    DEBOUNCE_COMPILE_MS: 300,

    /** Minimum length for base64-encoded class names */
    MIN_BASE64_LENGTH: 3,

    /** Delay before scrolling to selected text in milliseconds */
    SELECTION_SCROLL_DELAY_MS: 100,

    /** Maximum levels to search up DOM tree for edge IDs */
    MAX_EDGE_SEARCH_LEVELS: 10,

    /** Maximum levels for aggressive shape search */
    MAX_SHAPE_SEARCH_LEVELS: 8,
} as const;

/**
 * SVG element type constants
 */
export const SVG_ELEMENTS = {
    TEXT_TAGS: ['text', 'TEXT', 'tspan', 'TSPAN'] as const,
    SHAPE_TAGS: ['rect', 'RECT', 'circle', 'CIRCLE', 'ellipse', 'ELLIPSE', 'polygon', 'POLYGON', 'path', 'PATH', 'line', 'LINE'] as const,
    EDGE_TAGS: ['path', 'PATH', 'line', 'LINE', 'polyline', 'POLYLINE'] as const,
} as const;

/**
 * Pattern constants for ID detection and matching
 */
export const PATTERNS = {
    /** Matches base64-encoded strings */
    BASE64: /^[A-Za-z0-9+/]+=*$/,

    /** Matches edge/connection patterns with arrows or array indices */
    EDGE: /(?:->|<-|--)|\[\d+\]$/,
} as const;
