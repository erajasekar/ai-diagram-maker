export const D2_SHAPES = [
    'rectangle',
    'square',
    'page',
    'parallelogram',
    'document',
    'cylinder',
    'queue',
    'package',
    'step',
    'callout',
    'stored_data',
    'person',
    'diamond',
    'oval',
    'circle',
    'hexagon',
    'cloud',
    'sql_table',
    'class',
    'text',
    'code',
    'image',
    'c4-person',
] as const;

export const D2_CONNECTION_TYPES = [
    '--',
    '->',
    '<-',
    '<->',
] as const;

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
 * Connection type identifiers for font-size UI
 */
export const CONNECTION_TYPE_KEYS = {
    FORWARD: 'forward',
    BACKWARD: 'backward',
    UNDIRECTED: 'undirected',
    BIDIRECTIONAL: 'bidirectional',
} as const;

export type D2Shape = typeof D2_SHAPES[number];
export type D2ConnectionType = typeof D2_CONNECTION_TYPES[number];
export type ConnectionTypeKey = typeof CONNECTION_TYPE_KEYS[keyof typeof CONNECTION_TYPE_KEYS];

// Re-export shared defaults from centralized file
export { DEFAULT_D2_STYLES } from './default-styles';

// Common parser string constants
export const STYLE_PREFIX = 'style.';
export const SHAPE_PREFIX = 'shape:';
export const LABEL_PREFIX = 'label:';
export const NEAR_PREFIX = 'near:';
export const MD_TOKEN = '|md';
export const MD_END = '|';
export const COMMENT_HASH = '#';
export const COMMENT_SLASH = '//';

// Common constraint presets used in UI dropdowns
export const D2_CONSTRAINTS = [
    'primary key',
    'unique',
    'not null',
    'nullable',
    'index',
    'foreign key'
] as const;

export type D2Constraint = typeof D2_CONSTRAINTS[number];
