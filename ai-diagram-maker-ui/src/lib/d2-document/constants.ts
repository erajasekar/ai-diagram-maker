/**
 * Constants for D2 document operations
 */

/** Default content indentation (2 spaces) */
export const DEFAULT_CONTENT_INDENT = '  ';

/** Markdown block start delimiter */
export const MD_BLOCK_START = '|md';

/** Markdown block end delimiter (also used for code blocks) */
export const MD_BLOCK_END = '|';

/** Prefix for style properties in D2 */
export const STYLE_PROPERTY_PREFIX = 'style.';

/** Property keys that require quoted values in D2 output */
export const QUOTED_PROPERTIES = ['icon', 'label'] as const;

/** Top-level color property names (non-style) */
export const COLOR_PROPERTY_NAMES = ['fill', 'stroke', 'font-color', 'color'] as const;

/** Style property prefixes for color values */
export const STYLE_COLOR_PREFIXES = [
  'style.fill',
  'style.stroke',
  'style.font-color',
  'style.color',
] as const;
