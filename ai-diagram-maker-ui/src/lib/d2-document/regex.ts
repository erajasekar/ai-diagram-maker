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

/** Regex to find label: |<lang> (code or markdown block start) */
export const LABEL_PIPE_LANG_REGEX = /^\s*label:\s*\|(\w+)\s*$/;

/** Top-level code block: "id: |lang" (e.g. js: |javascript); captures id and lang */
export const TOPLEVEL_PIPE_LANG_REGEX = /^\s*([\w-]+):\s*\|(\w+)\s*$/;

/** Edge ID or edge part: source and target around arrow (-->|->|<--|<-|<->|--) */
export const EDGE_ARROW_PARTS_REGEX = /(.+?)\s*(?:-->|->|<--|<-|<->|--)\s*(.+)/;

/** Quoted label value (single line): "..." or '...'; content may include newlines */
export const QUOTED_LABEL_VALUE_REGEX = /^["']([\s\S]+)["']$/;
