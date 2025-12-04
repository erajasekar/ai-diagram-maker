/**
 * D2 Constants - Available shapes and connection types
 */

export const D2_SHAPES = [
    // Basic shapes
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

    // Special shapes
    'sql_table',
    'class',
    'text',
    'code',
    'image',

    // Cloud/Architecture shapes
    'cloud',

    // C4 shapes
    'c4-person',
] as const;

export const D2_CONNECTION_TYPES = [
    '--',
    '->',
    '-->',
    '<-',
    '<--',
    '<->',
] as const;

export const D2_CONSTRAINTS = [
    'primary_key',
    'foreign_key',
    'unique',
    'not_null',
    'default',
] as const;

export type D2Shape = typeof D2_SHAPES[number];
export type D2ConnectionType = typeof D2_CONNECTION_TYPES[number];
export type D2Constraint = typeof D2_CONSTRAINTS[number];
