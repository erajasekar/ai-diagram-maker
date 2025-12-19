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

export type D2Shape = typeof D2_SHAPES[number];
export type D2ConnectionType = typeof D2_CONNECTION_TYPES[number];

// Re-export shared defaults from centralized file
export { DEFAULT_D2_STYLES } from './default-styles';
