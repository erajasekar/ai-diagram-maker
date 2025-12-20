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
