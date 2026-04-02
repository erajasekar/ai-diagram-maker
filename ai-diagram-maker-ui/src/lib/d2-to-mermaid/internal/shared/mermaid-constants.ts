// Shared non-regex constants for Mermaid generation.

export const MERMAID_INDENT = '    ';

// Mermaid class diagram labels use ':' for cardinalities. If a label itself contains ':',
// Mermaid can misparse it; substitute with a safe ratio-like character.
export const MERMAID_SAFE_RATIO = '\u2236';

export const COMMENT_PREFIXES = ['#', '//'] as const;
