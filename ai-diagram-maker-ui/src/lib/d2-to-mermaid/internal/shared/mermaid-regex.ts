// Shared regex constants for Mermaid generation.
// Keep these small and stable to avoid subtle behavior changes.

export const NON_ALPHANUMERIC_UNDERSCORE_REGEX = /[^a-zA-Z0-9_]/g;
export const UNDERSCORE_RUN_REGEX = /_+/g;
export const TRIM_EDGE_UNDERSCORES_REGEX = /^_+|_+$/g;
export const STARTS_WITH_DIGIT_REGEX = /^\d/;

export const OPEN_BRACE_REGEX = /\{/g;
export const CLOSE_BRACE_REGEX = /\}/g;

export const WHITESPACE_RUN_REGEX = /\s+/g;

// Matches: "Label (left:right)" where left/right have no parentheses.
export const CLASS_RELATION_CARDINALITY_REGEX = /^(.*?)(?:\s*\(([^()]+)\))\s*$/;

export const COLON_REGEX = /:/g;
export const TRAILING_BLANK_LINES_REGEX = /\n\n+$/;

// D2 pipe blocks: `label: |md` ... `|`
export const PIPE_BLOCK_START_REGEX = /:\s*\|\s*[A-Za-z][\w-]*\s*$/;
export const PIPE_BLOCK_LANG_CAPTURE_REGEX = /:\s*\|\s*([A-Za-z][\w-]*)\s*$/;
export const PIPE_BLOCK_END_REGEX = /^\|\s*$/;

// Safe subset for unquoted Mermaid edge labels.
export const BARE_MERMAID_EDGE_LABEL_REGEX = /^[A-Za-z0-9_.:/:-]+$/;
