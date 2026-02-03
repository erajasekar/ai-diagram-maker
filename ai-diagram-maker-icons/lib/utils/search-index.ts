import { Icon } from "../types/icon";
import { normalizeKeyword } from "./text-utils";

/**
 * In-memory search index structure
 * Provides O(1) keyword lookups for fast icon search
 */
export interface SearchIndex {
  /** Keyword → Icon IDs mapping (inverted index) */
  keywordMap: Map<string, Set<string>>;
  
  /** Category → Icon IDs mapping */
  categoryMap: Map<string, Set<string>>;
  
  /** Subcategory → Icon IDs mapping */
  subcategoryMap: Map<string, Set<string>>;
  
  /** Storage Source → Icon IDs mapping */
  sourceMap: Map<string, Set<string>>;
  
  /** Icon ID → Full Icon metadata */
  iconData: Map<string, Icon>;
  
  /** Metadata */
  totalIcons: number;
  lastBuiltAt: Date;
}

/**
 * Build in-memory search index from icon data
 * @param icons Array of icons to index
 * @returns SearchIndex structure
 */
export function buildSearchIndex(icons: Icon[]): SearchIndex {
  const startTime = Date.now();
  
  const index: SearchIndex = {
    keywordMap: new Map(),
    categoryMap: new Map(),
    subcategoryMap: new Map(),
    sourceMap: new Map(),
    iconData: new Map(),
    totalIcons: 0,
    lastBuiltAt: new Date(),
  };

  for (const icon of icons) {
    // Store full icon metadata
    index.iconData.set(icon.id, icon);

    // Build keyword inverted index
    // Tokenize from icon name and keywords
    const tokens = new Set<string>();
    
    // Add normalized keywords
    for (const keyword of icon.keywords) {
      const normalized = normalizeKeyword(keyword);
      tokens.add(normalized);
    }
    
    // Add tokens from icon name
    const nameTokens = icon.name
      .toLowerCase()
      .split(/[\s-_]+/)
      .filter(token => token.length > 0);
    
    for (const token of nameTokens) {
      tokens.add(normalizeKeyword(token));
    }

    // Add icon ID to each keyword's set
    for (const token of tokens) {
      if (!index.keywordMap.has(token)) {
        index.keywordMap.set(token, new Set());
      }
      index.keywordMap.get(token)!.add(icon.id);
    }

    // Build category index
    if (!index.categoryMap.has(icon.category)) {
      index.categoryMap.set(icon.category, new Set());
    }
    index.categoryMap.get(icon.category)!.add(icon.id);

    // Build subcategory index
    if (!index.subcategoryMap.has(icon.subcategory)) {
      index.subcategoryMap.set(icon.subcategory, new Set());
    }
    index.subcategoryMap.get(icon.subcategory)!.add(icon.id);

    // Build source index
    if (!index.sourceMap.has(icon.storageSource)) {
      index.sourceMap.set(icon.storageSource, new Set());
    }
    index.sourceMap.get(icon.storageSource)!.add(icon.id);
  }

  index.totalIcons = icons.length;
  
  const buildTime = Date.now() - startTime;
  console.log(`[SearchIndex] Built index for ${icons.length} icons in ${buildTime}ms`);
  console.log(`[SearchIndex] Keywords indexed: ${index.keywordMap.size}`);
  console.log(`[SearchIndex] Categories indexed: ${index.categoryMap.size}`);
  console.log(`[SearchIndex] Subcategories indexed: ${index.subcategoryMap.size}`);
  console.log(`[SearchIndex] Sources indexed: ${index.sourceMap.size}`);

  return index;
}

/**
 * Estimate memory usage of search index
 * @param index SearchIndex to analyze
 * @returns Estimated memory in bytes
 */
export function estimateIndexSize(index: SearchIndex): number {
  let size = 0;
  
  // Keyword map: ~50 bytes per keyword + 8 bytes per icon ID reference
  for (const [keyword, iconIds] of index.keywordMap.entries()) {
    size += keyword.length * 2; // UTF-16 string
    size += iconIds.size * 8; // Set entries
  }
  
  // Icon data: ~2KB per icon (rough estimate)
  size += index.iconData.size * 2048;
  
  // Category, subcategory, and source maps (smaller)
  size += index.categoryMap.size * 100;
  size += index.subcategoryMap.size * 100;
  size += index.sourceMap.size * 100;
  
  return size;
}

/**
 * Get search index statistics
 * @param index SearchIndex to analyze
 */
export function getIndexStats(index: SearchIndex) {
  const memoryBytes = estimateIndexSize(index);
  const memoryMB = (memoryBytes / (1024 * 1024)).toFixed(2);
  
  return {
    totalIcons: index.totalIcons,
    keywordsCount: index.keywordMap.size,
    categoriesCount: index.categoryMap.size,
    subcategoriesCount: index.subcategoryMap.size,
    sourcesCount: index.sourceMap.size,
    estimatedMemoryMB: memoryMB,
    lastBuiltAt: index.lastBuiltAt.toISOString(),
  };
}
