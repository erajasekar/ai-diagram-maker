/**
 * Utility functions for extractor
 */

/**
 * Normalizes whitespace in a string for comparison
 */
export function normalizeWhitespace(str: string): string {
    return str.replace(/\s+/g, ' ').trim();
}

/**
 * Sanitizes a label/id for loose comparison: lowercases, removes common punctuation
 * that may appear differently between renderer IDs and source labels (slashes,
 * quotes, parentheses), and collapses whitespace.
 */
export function sanitizeForCompare(str: string): string {
    if (!str) return '';
    return normalizeWhitespace(
        str
            .toLowerCase()
            .replace(/[\"'`\\/\(\)\[\]\{\}:;,\.\*]/g, ' ')
            .replace(/[^\S\n]+/g, ' ')
    );
}
