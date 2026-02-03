import { Icon } from "../types/icon";
import { SearchRequest, SearchResult } from "../types/api";
import { iconStorage } from "./icon-storage";
import { buildSearchIndex, SearchIndex } from "../utils/search-index";
import { normalizeKeyword } from "../utils/text-utils";

/**
 * Icon Search Service
 * Provides fast in-memory icon search with ranking
 */
class IconSearchService {
  private searchIndex: SearchIndex | null = null;
  private initPromise: Promise<void> | null = null;
  private isInitialized = false;

  /**
   * Initialize search index
   * Builds in-memory index from icon storage
   */
  async initialize(): Promise<void> {
    // Prevent multiple simultaneous initializations
    if (this.initPromise) {
      return this.initPromise;
    }

    if (this.isInitialized) {
      return;
    }

    this.initPromise = this._doInitialize();
    await this.initPromise;
    this.isInitialized = true;
  }

  private async _doInitialize(): Promise<void> {
    const icons = await iconStorage.getAllIcons();
    this.searchIndex = buildSearchIndex(icons);
    console.log("[IconSearch] Search service initialized");
  }

  /**
   * Search for icons based on query and filters
   * @param request Search request with query and filters
   * @returns SearchResult with matched icons and metadata
   */
  async search(request: SearchRequest): Promise<SearchResult> {
    const startTime = performance.now();
    
    await this.initialize();
    
    if (!this.searchIndex) {
      throw new Error("Search index not initialized");
    }

    // Tokenize query
    const queryTokens = request.query
      .toLowerCase()
      .split(/[\s-_]+/)
      .filter(token => token.length > 0)
      .map(token => normalizeKeyword(token));

    // Find matching icon IDs for each query token
    const matchSets: Set<string>[] = [];
    
    for (const token of queryTokens) {
      const matches = this.searchIndex.keywordMap.get(token);
      if (matches) {
        matchSets.push(new Set(matches));
      }
    }

    // If no matches found for any token, return empty result
    if (matchSets.length === 0) {
      const took = performance.now() - startTime;
      return {
        icons: [],
        total: 0,
        query: request.query,
        took: parseFloat(took.toFixed(2)),
      };
    }

    // Calculate intersection (icons matching ALL query tokens)
    let matchedIconIds = matchSets[0];
    for (let i = 1; i < matchSets.length; i++) {
      matchedIconIds = new Set([...matchedIconIds].filter(id => matchSets[i].has(id)));
    }

    // Apply filters
    let filteredIds = Array.from(matchedIconIds);

    // Filter by category
    if (request.category) {
      const categoryIcons = this.searchIndex.categoryMap.get(request.category);
      if (categoryIcons) {
        filteredIds = filteredIds.filter(id => categoryIcons.has(id));
      } else {
        // Category doesn't exist or has no icons
        filteredIds = [];
      }
    }

    // Filter by subcategory
    if (request.subcategory) {
      const subcategoryIcons = this.searchIndex.subcategoryMap.get(request.subcategory);
      if (subcategoryIcons) {
        filteredIds = filteredIds.filter(id => subcategoryIcons.has(id));
      } else {
        // Subcategory doesn't exist or has no icons
        filteredIds = [];
      }
    }

    // Filter by source
    if (request.source) {
      const sourceIcons = this.searchIndex.sourceMap.get(request.source);
      if (sourceIcons) {
        filteredIds = filteredIds.filter(id => sourceIcons.has(id));
      } else {
        // Source doesn't exist or has no icons
        filteredIds = [];
      }
    }

    // Rank results by relevance
    const rankedResults = this.rankResults(filteredIds, queryTokens);

    // Apply pagination
    const total = rankedResults.length;
    const offset = request.offset || 0;
    const limit = request.limit || 20;
    const paginatedIds = rankedResults.slice(offset, offset + limit);

    // Get full icon metadata
    const icons = paginatedIds
      .map(id => this.searchIndex!.iconData.get(id))
      .filter((icon): icon is Icon => icon !== undefined);

    const took = performance.now() - startTime;

    return {
      icons,
      total,
      query: request.query,
      took: parseFloat(took.toFixed(2)),
    };
  }

  /**
   * Rank search results by relevance
   * @param iconIds Array of icon IDs to rank
   * @param queryTokens Normalized query tokens
   * @returns Sorted array of icon IDs (most relevant first)
   */
  private rankResults(iconIds: string[], queryTokens: string[]): string[] {
    if (!this.searchIndex) {
      return iconIds;
    }

    // Score each icon
    const scores = new Map<string, number>();

    for (const iconId of iconIds) {
      const icon = this.searchIndex.iconData.get(iconId);
      if (!icon) continue;

      let score = 0;

      // Exact name match (highest priority)
      const normalizedName = normalizeKeyword(icon.name);
      if (queryTokens.every(token => normalizedName.includes(token))) {
        score += 100;
      }

      // Name token matches
      const nameTokens = icon.name
        .toLowerCase()
        .split(/[\s-_]+/)
        .map(token => normalizeKeyword(token));

      for (const queryToken of queryTokens) {
        if (nameTokens.includes(queryToken)) {
          score += 50; // Exact token match in name
        } else if (nameTokens.some(token => token.includes(queryToken))) {
          score += 20; // Partial token match in name
        }
      }

      // Keyword matches
      const normalizedKeywords = icon.keywords.map(kw => normalizeKeyword(kw));
      
      for (const queryToken of queryTokens) {
        if (normalizedKeywords.includes(queryToken)) {
          score += 10; // Exact keyword match
        } else if (normalizedKeywords.some(kw => kw.includes(queryToken))) {
          score += 5; // Partial keyword match
        }
      }

      // Boost by number of keywords (more specific icons)
      score += Math.min(icon.keywords.length / 10, 5);

      scores.set(iconId, score);
    }

    // Sort by score descending
    return iconIds.sort((a, b) => {
      const scoreA = scores.get(a) || 0;
      const scoreB = scores.get(b) || 0;
      return scoreB - scoreA;
    });
  }

  /**
   * Get search index statistics
   */
  async getStats() {
    await this.initialize();
    
    if (!this.searchIndex) {
      return null;
    }

    return {
      totalIcons: this.searchIndex.totalIcons,
      keywordsIndexed: this.searchIndex.keywordMap.size,
      categoriesIndexed: this.searchIndex.categoryMap.size,
      subcategoriesIndexed: this.searchIndex.subcategoryMap.size,
      sourcesIndexed: this.searchIndex.sourceMap.size,
      lastBuiltAt: this.searchIndex.lastBuiltAt.toISOString(),
    };
  }
}

// Singleton instance
export const iconSearch = new IconSearchService();
