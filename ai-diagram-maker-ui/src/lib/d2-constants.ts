/**
 * D2 diagram language constants and patterns
 */

/**
 * D2 connection types
 */
export const D2_CONNECTION_TYPES = ['->', '--', '<-', '<->'] as const;

/**
 * Patterns for edge font-size rules based on D2 edge connection syntax
 * Supports all 4 connection types: -> (forward), -- (undirected), <- (backward), <-> (bidirectional)
 * Each connection type has 4 patterns for nested/non-nested combinations:
 * - non-nested -> non-nested
 * - non-nested -> nested
 * - nested -> non-nested
 * - nested -> nested
 */
export const EDGE_PATTERNS = [
    // Forward arrows (->)
    '(* -> *)[*]',
    '(* -> *.*)[*]',
    '(*.* -> *)[*]',
    '(*.* -> *.*)[*]',
    // Undirected connections (--)
    '(* -- *)[*]',
    '(* -- *.*)[*]',
    '(*.* -- *)[*]',
    '(*.* -- *.*)[*]',
    // Backward arrows (<-)
    '(* <- *)[*]',
    '(* <- *.*)[*]',
    '(*.* <- *)[*]',
    '(*.* <- *.*)[*]',
    // Bidirectional arrows (<->)
    '(* <-> *)[*]',
    '(* <-> *.*)[*]',
    '(*.* <-> *)[*]',
    '(*.* <-> *.*)[*]',
] as const;

/**
 * Arrow type configuration for pattern detection
 */
export const ARROW_TYPES = [
    { pattern: '->', offset: 2, baseIndex: 0 },      // Forward
    { pattern: '--', offset: 2, baseIndex: 4 },      // Undirected
    { pattern: '<-', offset: 2, baseIndex: 8 },      // Backward
    { pattern: '<->', offset: 3, baseIndex: 12 }     // Bidirectional
] as const;

/**
 * Regular expressions for D2 font-size detection and manipulation
 */
export const D2_REGEX = {
    /** Detects node font-size rules like **: { style.font-size: 20 } */
    NODE_FONT_SIZE: /\*\*:\s*\{[^}]*style\.font-size:/,
    
    /** Detects edge font-size rules like (* -> *)[*]: { style.font-size: 12 } */
    EDGE_FONT_SIZE: /\(\*.*->\s*\*[^)]*\)\[\*\]:\s*\{[^}]*style\.font-size:/,
    
    /** Extracts node font-size value */
    NODE_FONT_SIZE_VALUE: /\*\*:\s*\{\s*style\.font-size:\s*(\d+)/,
    
    /** Extracts edge font-size value */
    EDGE_FONT_SIZE_VALUE: /\(\*.*->\s*\*[^)]*\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/,
    
    /** Removes node font-size blocks */
    REMOVE_NODE_FONT_SIZE: /\*\*:\s*\{[\s\S]*?style\.font-size:[\s\S]*?\}\s*/g,
    
    /** Removes edge font-size blocks */
    REMOVE_EDGE_FONT_SIZE: /\([^\)]*\)\[\*\]:\s*\{[\s\S]*?style\.font-size:[\s\S]*?\}\s*/g,
    
    /** Matches D2 identifier (left side of arrow) */
    LEFT_IDENTIFIER: /([A-Za-z0-9_@\-.$]+(?:\.[A-Za-z0-9_@\-.$]+)*)\s*$/,
    
    /** Matches D2 identifier (right side of arrow) */
    RIGHT_IDENTIFIER: /^\s*([A-Za-z0-9_@\-.$]+(?:\.[A-Za-z0-9_@\-.$]+)*)/,
} as const;
