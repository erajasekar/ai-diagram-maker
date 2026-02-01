/**
 * Normalize a keyword for consistent searching
 * - Converts to lowercase
 * - Trims whitespace
 * - Removes special characters (keeps alphanumeric and hyphens)
 * 
 * @param keyword - Raw keyword string
 * @returns Normalized keyword
 * 
 * @example
 * normalizeKeyword("  Database Server! ")
 * // => "database-server"
 */
export function normalizeKeyword(keyword: string): string {
  return keyword
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Normalize an array of keywords
 * - Normalizes each keyword
 * - Removes duplicates
 * - Filters out empty strings
 * 
 * @param keywords - Array of raw keywords
 * @returns Array of normalized, unique keywords
 */
export function normalizeKeywords(keywords: string[]): string[] {
  const normalized = keywords
    .map(normalizeKeyword)
    .filter((k) => k.length > 0);
  
  // Remove duplicates using Set
  return Array.from(new Set(normalized));
}

/**
 * Extract keywords from a text string
 * - Splits on whitespace and common delimiters
 * - Normalizes each token
 * - Returns unique keywords
 * 
 * @param text - Input text
 * @returns Array of extracted keywords
 * 
 * @example
 * extractKeywords("Database, Server & Storage")
 * // => ["database", "server", "storage"]
 */
export function extractKeywords(text: string): string[] {
  const tokens = text.split(/[\s,;&|]+/);
  return normalizeKeywords(tokens);
}

/**
 * Slugify a string (convert to URL-friendly format)
 * @param text - Input text
 * @returns Slugified string
 * 
 * @example
 * slugify("PostgreSQL Database Server")
 * // => "postgresql-database-server"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
