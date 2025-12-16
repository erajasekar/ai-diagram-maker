

/**
 * Arrow/edge patterns used in D2 diagrams
 */
export const ARROW_PATTERNS = ['-->', '->', '<--', '<-', '<->', '--'] as const;

/**
 * Regular expression to match any arrow/edge pattern
 */
export const ARROW_PATTERN_REGEX = /-->|->|<--|<-|<->|--/;

/**
 * Checks if a string contains any arrow/edge pattern
 * @param text - The text to check for arrow patterns
 * @returns true if the text contains an arrow pattern, false otherwise
 */
export function containsArrowPattern(text: string): boolean {
  return ARROW_PATTERN_REGEX.test(text);
}

/**
 * Checks if a string represents an edge based on arrow patterns
 * Useful for determining if selected diagram ID is an edge
 * @param text - The text to check (typically a diagram ID or code snippet)
 * @returns true if the text contains arrow pattern indicating an edge
 */
export function isEdgePattern(text: string): boolean {
  return ARROW_PATTERN_REGEX.test(text);
}

/**
 * Checks if a string represents a field based on the '::' separator
 * @param text - The text to check
 * @returns true if the text contains the field separator '::'
 */
export function isFieldPattern(text: string): boolean {
  return text.includes('::');
}

/**
 * Normalizes arrow patterns by converting variations to standard forms
 * @param arrow - The arrow pattern to normalize
 * @returns Normalized arrow pattern
 */
export function normalizeArrowPattern(arrow: string): string {
  if (arrow === '-->' || arrow === '<--') {
    return '->';
  }
  return arrow;
}
