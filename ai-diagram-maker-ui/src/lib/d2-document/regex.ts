/**
 * Regex patterns for D2 document operations
 */

/** Matches leading whitespace (captures indent) */
export const LEADING_WHITESPACE_REGEX = /^(\s+)/;

/** Matches optional leading whitespace (captures indent or empty) */
export const LEADING_WHITESPACE_OPTIONAL_REGEX = /^(\s*)/;

/** Strips trailing semicolons, braces, and whitespace from value */
export const TRAILING_SEMICOLON_BRACE_REGEX = /\s*[;}\s]*$/;

/** Strips surrounding quotes from value */
export const QUOTE_STRIP_REGEX = /^["']|["']$/g;
