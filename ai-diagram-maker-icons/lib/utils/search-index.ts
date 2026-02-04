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
