/**
 * Shared regex constants used by parser and editor components
 */
export const MD_BLOCK_REGEX = /\|md\s*([\s\S]*?)\s*\|$/;

// Common small helpers
export const QUOTE_CHAR_REGEX = /"/g;
export const QUOTED_TEXT_REGEX = /"([^"]+)"/;
export const NEWLINE_SPLIT_REGEX = /\r?\n/;
export const OCCURRENCE_MARKER_REGEX = /\[(\d+)\]\s*$/;
export const HEX_COLOR_VALUE_REGEX = /^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;
export const CSS_COLOR_FUNCTION_REGEX = /^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(/i;
// Title / label helpers
export const INLINE_TITLE_REGEX = /^title:\s*"([^"]+)"/;
export const QUOTED_LABEL_REGEX = /^label:\s*"([^"]+)"/;
export const PARENTHESES_QUOTES_REGEX = /^\(|\)$|^['"]|['"]$/g;

// Arrow/edge helpers
export const ARROW_SPLIT_REGEX = /->|<-|<->|-->|--/;
export const EDGE_PATTERN_REGEX = /^([\w.()\-]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.()\-]+)(?::\s*"([^"]*)")?/;

// D2-specific parsing helpers
export const PIPE_BLOCK_START_REGEX = /:\s*(\|+)(\w+)?\s*$/;
export const LABEL_PIPE_REGEX = /^\s*label:\s*(\|+)(\w+)?\s*$/;
export const HEADING_REGEX = /^[#\s]+(.*?)$/m;

// Declaration / identifier helpers
export const IDENTIFIER_COLON_REGEX = /^\w+:/;
export const DECLARATION_REGEX = /^([\w-]+):\s*([^\{]+)?\s*(\{|$)/;
export const NODE_DECLARATION_SIMPLE_REGEX = /^[\w-]+:\s*\w+/;
// Relaxed inline label pipe detection (used when scanning lines rather than full-line matching)
export const LABEL_PIPE_INLINE_REGEX = /label:\s*\|+\w*/;

// Markdown cleanup regexes
export const MD_BOLD_STAR = /\*\*([^*]+)\*\*/g;
export const MD_ITALIC_STAR = /\*([^*]+)\*/g;
export const MD_BOLD_UNDER = /__([^_]+)__/g;
export const MD_ITALIC_UNDER = /_([^_]+)_/g;
export const MD_STRIKE = /~~([^~]+)~~/g;
export const MD_CODE = /`([^`]+)`/g;
export const MD_LINK = /\[([^\]]+)\]\([^)]+\)/g;

// SVG manipulation helpers
export const PRESERVE_ASPECT_RATIO_REGEX = /preserveAspectRatio="[^"]*"/g;
export const VIEWBOX_REGEX = /viewBox="([^"]*)"/;
export const SVG_TAG_REGEX = /<svg([^>]*)>/;
export const STYLE_TAG_REGEX = /<style>/;

// Sequence diagram helpers (more permissive for free-form participant names)
export const SEQUENCE_EDGE_REGEX = /(.+?)\s*(?:-->|->|<--|<-|--)\s*(.+)/;
export const SEQUENCE_LINE_EDGE_REGEX = /^(.+?)\s*(?:-->|->|<--|<-|--)\s*(.+?)(?::|$)/;

// Icon shape optimization helpers
export const NESTED_NODE_PATH_REGEX = /\./; // Checks if node ID contains dots (e.g., "vpc.ec2")
export const REGEX_ESCAPE_PATTERN = /[.*+?^${}()|[\]\\]/g; // Pattern for escaping special regex chars

// SVG node mapper helpers
export const SVG_NODE_PREFIX_REGEX = /^(node-|shape-|group-)/; // D2 SVG node ID prefixes
export const SVG_TRAILING_NUMBER_REGEX = /-\d+$/; // Trailing numbers D2 adds for uniqueness
export const SVG_CLASS_NODE_PATTERN_REGEX = /^node-([^\s]+)$/; // Match class patterns like "node-myNode"
export const SVG_BASE64_PATTERN_REGEX = /^[A-Za-z0-9+/]+=*$/; // Base64 encoded class names
export const SVG_VALID_NODE_ID_REGEX = /^[A-Za-z0-9_.\-]+$/; // Valid node ID characters
export const SVG_WHITESPACE_SPLIT_REGEX = /\s+/; // Split class names by whitespace

// Error parsing helpers
export const ORIGINAL_ERROR_REGEX = /Original error: (.+)$/i;
export const ERROR_LOCATION_REGEX = /\w+:\d+:\d+:\s*(.+)/;
export const AFTER_ATTEMPTS_REGEX = /after (\d+) attempts/i;
export const ATTEMPT_SLASH_REGEX = /attempt (\d+)\/(\d+)/i;

// Parenthesized content helper
export const PARENTHESIZED_WRAP_REGEX = /^\((.+?)\)$/;

// Inner-edge / edge arrow helpers used in extraction
export const INNER_EDGE_PATTERN_REGEX = /\(([^)]+)\)/;
export const EDGE_ARROW_PATTERN_REGEX = /(.+?)\s*(?:<->|->|<-|--)\s*(.+)/;

// Node label / declaration helpers (more permissive label capture)
export const NODE_LABEL_PATTERN_REGEX = /^([\w.\-]+):\s*(.+?)\s*(\{|$)/;

// Field / member line regex (for ER table fields and similar)
export const FIELD_LINE_REGEX = /^([+\-#])?([\w-]+)(\([^\)]*\))?:\s*/;
// Complex field pattern capturing type and optional inline block
export const FIELD_PATTERN_REGEX = /^\s*([+\-#])?([\w-]+)(\([^\)]*\))?:\s*([^\{]+)(?:\s*\{([^}]+)\})?/;
export const CONSTRAINT_PATTERN_REGEX = /constraint:\s*([\w-]+)/;
export const STYLE_PROPERTY_REGEX = /style\.([\w-]+):\s*(?:"([^"]+)"|'([^']+)'|([^,}\n]+))/g;
export const STYLE_MATCH_REGEX = /^style\.([\w-]+):\s*(.+)/;
export const NODE_ID_PATTERN_REGEX = /^([\w-]+):\s*([^\{]+)?\s*(\{|$)/;
export const NESTED_BLOCK_PATTERN_REGEX = /\w+:\s*[^\{]*\{[^}]*\w+:\s*[^\{]*\{/;

// Edge / node declaration regexes used by generators/parsers
export const EDGE_DECLARATION_REGEX = /^([\w.]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.]+)(?::\s*"[^"]*")?\s*(\{|$)/;
export const NODE_DECLARATION_REGEX = /^([\w.\-]+):\s*(.+?)\s*(\{|$)/;

// Field extraction regex used in nested child detection
export const FIELD_MATCH_FULL_REGEX = /^([+\-#])?([\w-]+)(\([^\)]*\))?:\s*([^\{]+)(?:\s*\{([^}]+)\})?$/;

// Complex edge match for parseEdge (quoted/unquoted labels, optional trailing {)
// Make the unquoted label capture greedy to ensure full label text is captured
export const EDGE_MATCH_COMPLEX_REGEX = /^([\w.]+)\s*(-->|->|<--|<-|<->|--)\s*([\w.]+)(?::\s*(?:"([^"]*)"|'([^']*)'|([^\{]+)))?(?:\s*\{)?/;
// D2 font-size detection and manipulation regexes
/** Detects node font-size rules like **: { style.font-size: 20 } */
export const NODE_FONT_SIZE_REGEX = /\*\*:\s*\{[^}]*style\.font-size:/;

/** Detects edge font-size rules like (* -> *)[*]: { style.font-size: 12 } */
export const EDGE_FONT_SIZE_REGEX = /\(\*.*->\s*\*[^)]*\)\[\*\]:\s*\{[^}]*style\.font-size:/;

/** Extracts node font-size value */
export const NODE_FONT_SIZE_VALUE_REGEX = /\*\*:\s*\{\s*style\.font-size:\s*(\d+)/;

/** Extracts edge font-size value */
export const EDGE_FONT_SIZE_VALUE_REGEX = /\(\*.*->\s*\*[^)]*\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;

/** Removes node font-size blocks */
export const REMOVE_NODE_FONT_SIZE_REGEX = /\*\*:\s*\{[\s\S]*?style\.font-size:[\s\S]*?\}\s*/g;

/** Removes edge font-size blocks */
export const REMOVE_EDGE_FONT_SIZE_REGEX = /\([^\)]*\)\[\*\]:\s*\{[\s\S]*?style\.font-size:[\s\S]*?\}\s*/g;

/** Matches D2 identifier (left side of arrow) */
export const LEFT_IDENTIFIER_REGEX = /([A-Za-z0-9_@\-.$]+(?:\.[A-Za-z0-9_@\-.$]+)*)\s*$/;

// Block structure and indentation helpers
/** Matches opening braces for counting block depth */
export const OPEN_BRACE_REGEX = /{/g;

/** Matches closing braces for counting block depth */
export const CLOSE_BRACE_REGEX = /}/g;

/** Finds first non-whitespace character position (for indentation detection) */
export const FIRST_NON_WHITESPACE_REGEX = /\S/;

/** Matches and removes leading/trailing quotes */
export const LEADING_TRAILING_QUOTES_REGEX = /^["']|["']$/g;

/** Matches D2 identifier (right side of arrow) */
export const RIGHT_IDENTIFIER_REGEX = /^\s*([A-Za-z0-9_@\-.$$]+(?:\.[A-Za-z0-9_@\-.$$]+)*)/;

/** Extracts font-size for forward arrows (->) - matches all variants */
export const FORWARD_FONT_SIZE_REGEX = /\(\*(?:\.\*)?\s*->\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;

/** Extracts font-size for backward arrows (<-) - matches all variants */
export const BACKWARD_FONT_SIZE_REGEX = /\(\*(?:\.\*)?\s*<-\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;

/** Extracts font-size for undirected connections (--) - matches all variants */
export const UNDIRECTED_FONT_SIZE_REGEX = /\(\*(?:\.\*)?\s*--\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;

/** Extracts font-size for bidirectional arrows (<->) - matches all variants */
export const BIDIRECTIONAL_FONT_SIZE_REGEX = /\(\*(?:\.\*)?\s*<->\s*\*(?:\.\*)?\)\[\*\]:\s*\{\s*style\.font-size:\s*(\d+)/;

/** Extracts connection font-size from D2 code (first matching edge rule, any arrow type) */
export const EDGE_FONT_SIZE_EXTRACT_REGEX = /\(\*\s*(?:<->|->|<-|--)\s*\*[^)]*\)\[\*\]:\s*\{[\s\S]*?style\.font-size:\s*(\d+)/i;

// SVG edge font-size post-processor patterns
/** Matches path element with class="connection" (identifies edge groups in D2 SVG output) */
export const SVG_CONNECTION_PATH_REGEX = /<path[^>]*class="[^"]*connection[^"]*"[^>]*>/i;
/** Matches SVG group elements for iterating (used to find edge groups) */
export const SVG_GROUP_REGEX = /<g\s+class="[^"]+"[^>]*>([\s\S]*?)<\/g>/g;
/** Matches font-size in inline style for replacement */
export const SVG_FONT_SIZE_REPLACE_REGEX = /font-size:\s*\d+px/gi;

// D2 style.shadow and style.animated (node/edge glob rules)
/** Captures arrow from edge id (e.g. "a -> b" or "a --> b") for extractConnectionTypeFromEdgeId */
export const EDGE_ARROW_CAPTURE_REGEX = /(-->|->|<--|<-|<->|--)/;
/** Star pattern for D2 edge selectors: * or *.* */
export const EDGE_STAR_OPTIONAL_DOT = '\\*(?:\\.\\*)?';
/** Suffix for remove-animated regex: block with style.animated */
export const REMOVE_ANIMATED_BLOCK_SUFFIX = ':\\s*\\{[\\s\\S]*?style\\.animated:[\\s\\S]*?\\}\\s*';
/** Suffix for testing if a block has style.animated: true (used in hasAnimatedOnConnectionType) */
export const HAS_ANIMATED_TRUE_SUFFIX = ':\\s*\\{[\\s\\S]*?style\\.animated:\\s*true';
/** Regex that never matches (no-op / impossible match) */
export const REGEX_NEVER_MATCH = /$^/;
/** Selector patterns for each arrow type (for remove-animated-for-arrow) */
export const REMOVE_ANIMATED_SELECTOR_PATTERNS: Record<string, string> = {
    '->': `(${EDGE_STAR_OPTIONAL_DOT}\\s*->\\s*${EDGE_STAR_OPTIONAL_DOT})\\[\\*\\]`,
    '<-': `(${EDGE_STAR_OPTIONAL_DOT}\\s*<-(?!>)\\s*${EDGE_STAR_OPTIONAL_DOT})\\[\\*\\]`,
    '<->': `(${EDGE_STAR_OPTIONAL_DOT}\\s*<->\\s*${EDGE_STAR_OPTIONAL_DOT})\\[\\*\\]`,
    '--': `(${EDGE_STAR_OPTIONAL_DOT}\\s*(?<!<)--(?!>)\\s*${EDGE_STAR_OPTIONAL_DOT})\\[\\*\\]`,
};
/** Removes ** blocks that contain style.shadow (handles multiline) */
export const REMOVE_NODE_SHADOW_REGEX = /\*\*:\s*\{[\s\S]*?style\.shadow:[\s\S]*?\}\s*/g;
/** Removes edge blocks that contain style.animated (handles multiline) */
export const REMOVE_EDGE_ANIMATED_REGEX = /\([^\)]*\)\[\*\]:\s*\{[\s\S]*?style\.animated:[\s\S]*?\}\s*/g;
/** Detects ** block with style.shadow */
export const NODE_SHADOW_REGEX = /\*\*:\s*\{[^}]*style\.shadow:\s*true/;
/** Detects edge block with style.animated */
export const EDGE_ANIMATED_REGEX = /\([^\)]*\)\[\*\]:\s*\{[^}]*style\.animated:\s*true/;

// Icon enrichment regex patterns
/** Matches edge arrows in node extraction (includes all arrow types) */
export const EDGE_ARROW_TYPES_REGEX = /->|<-|-->|<--/;

/** Extracts nodes from edge definitions for icon enrichment */
export const EDGE_NODE_EXTRACTION_REGEX = /^([^-<>]+?)(?:\s*(?:->|<-|-->|<--)\s*([^-<>:]+?)(?::|$))/;

/** Matches node block definition with colon and opening brace */
export const NODE_BLOCK_REGEX = /^([A-Za-z_][\w\-]*)\s*:\s*\{/;

/** Matches icon property line in D2 */
export const ICON_PROPERTY_REGEX = /^\s*icon:/;

/** Extracts icon URL from icon property line */
export const ICON_VALUE_REGEX = /^\s*icon:\s*(?:"([^"]+)"|'([^']+)'|([^\s}]+))/;

/** Extracts node ID and label from block definition (e.g., "nodeId: Label Text {") */
export const NODE_BLOCK_WITH_LABEL_REGEX = /^([^:{]+):\s*(.+?)\s*\{/;

/** Builds pattern to match node block with optional label for a specific node ID */
export const buildNodeBlockPattern = (escapedNodeId: string): RegExp =>
    new RegExp(`^\\s*(${escapedNodeId})\\s*:\\s*[^{]*\\{`);

/** Builds pattern to extract node ID for exact matching */
export const buildNodeIdExtractionPattern = (escapedNodeId: string): RegExp =>
    new RegExp(`^\\s*(${escapedNodeId})\\s*:`);

/** Regex to check if a line contains any edge arrow types */
export const HAS_EDGE_ARROW_REGEX = /->/;

/** Matches edge definition at start of line for validation */
export const EDGE_VALIDATION_REGEX = /^([A-Za-z_][\w\-]*)\s*(->|<-|-->|<--)\s*([A-Za-z_][\w\-]*)/;

// Shape optimizer regex patterns
/** Matches label property line */
export const LABEL_PROPERTY_REGEX = /^label:\s*(.+)$/;

/** Matches shape property line */
export const SHAPE_PROPERTY_REGEX = /^shape:\s*(\w+)$/;

/** Detect common diagram types where icons should generally not be added */
export const CLASS_SHAPE_REGEX = /shape:\s*class\b/i;
export const SQL_TABLE_SHAPE_REGEX = /shape:\s*sql_table\b/i;
export const SEQUENCE_SHAPE_REGEX = /shape:\s*sequence_diagram\b/i;

/** Title-based detection for diagram types */
export const CLASS_TITLE_REGEX = /class\s+diagram/i;
export const ERD_TITLE_REGEX = /\bERD\b|entity\s+relationship/i;

/** 
 * Matches child node definitions (indented node declarations)
 * Excludes D2 reserved property keywords to avoid false positives
 */
export const CHILD_NODE_REGEX = /^(?!(?:shape|icon|label|style|width|height|near|tooltip|link|class|constraint|direction|opacity|fill|stroke|font-size|font-color|bold|italic|underline|border-radius|shadow|multiple|animated|3d|double-border|filled|source-arrowhead|target-arrowhead)\b)[a-zA-Z_][\w\-]*:/;

/** Builds a regex to match node definition with optional label for a specific node ID */
export const buildNodeDefinitionPattern = (escapedNodeId: string): RegExp =>
    new RegExp(`^${escapedNodeId}(?:\\s*:\\s*([^{]+)?)?\\s*({?)$`);

/** 
 * Pattern for matching edges where a specific node is source or target
 * Used for counting connections in shape optimization
 * @param escapedNodeId - Node ID with special regex characters escaped
 * @returns Regex pattern for finding edges connected to the node
 */
export const buildEdgeConnectionPattern = (escapedNodeId: string): RegExp =>
    new RegExp(
        `(^|\\s)${escapedNodeId}\\s*(->|<-|--|<->)\\s*[a-zA-Z_][\\w\\-]*|` +
        `[a-zA-Z_][\\w\\-]*\\s*(->|<-|--|<->)\\s*${escapedNodeId}($|\\s|:)`,
        'gm'
    );

// Icon Picker regex patterns
/** Matches .svg file extension (case-insensitive) */
export const SVG_EXTENSION_REGEX = /\.svg$/i;

/** Matches hyphens and underscores in icon names */
export const ICON_NAME_SEPARATOR_REGEX = /[-_]/g;

/** Matches numeric prefix in icon names (e.g., "001 ", "002-", "003_") */
export const ICON_NUMERIC_PREFIX_REGEX = /^\d+[-_\s]+/;

/** Matches word separators in icon names (spaces, hyphens, underscores) */
export const ICON_WORD_SEPARATOR_REGEX = /[\s-_]+/;
