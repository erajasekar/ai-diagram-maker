/**
 * Shared regex constants for icon processing
 * Centralizes all regex patterns used across the icon service
 */

/**
 * URL and path manipulation patterns
 */
export const TRAILING_SLASH_REGEX = /\/$/;

/**
 * Filename normalization patterns
 */
export const WHITESPACE_TO_DASH_REGEX = /\s+/g;
export const INVALID_FILENAME_CHARS_REGEX = /[^a-z0-9-_.]/g;
export const DASH_UNDERSCORE_TO_SPACE_REGEX = /[-_]/g;

/**
 * Icon file extension patterns
 */
export const ICON_FILE_EXTENSION_REGEX = /\.(svg|png|jpg|jpeg)$/i;

/**
 * Icon URL validation pattern generator
 * Creates a regex to validate icon URL structure: /icons/{category}/{filename}.{ext}
 */
export function createIconUrlPattern(category: string): RegExp {
  return new RegExp(`^/icons/${category}/.+\\.(svg|png|jpg|jpeg)$`);
}

/**
 * Path validation patterns
 */
export const RELATIVE_PATH_START_REGEX = /^\//;
