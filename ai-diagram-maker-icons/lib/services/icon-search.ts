import Fuse from "fuse.js";
import type { IFuseOptions } from "fuse.js";
import { Icon, StorageSource } from "../types/icon";
import { SearchRequest, SearchResult } from "../types/api";
import { iconStorage } from "./icon-storage";
import { getConfig } from "../config";

const FUSE_OPTIONS: IFuseOptions<Icon> = {
  threshold: 0.4,
  distance: 100,
  minMatchCharLength: 2,
  includeScore: true,
  includeMatches: false,
  keys: [
    { name: "name", weight: 3.0 },
    { name: "keywords", weight: 2.0 },
    { name: "subcategory", weight: 1.0 },
  ],
};

interface FuseIndexWithOptionalSize {
  size?: () => number;
}

/**
 * Icon Search Service
 * Provides fast in-memory icon search with ranking
 */
class IconSearchService {
  private allIcons: Icon[] = [];
  private fuse: Fuse<Icon> | null = null;
  private initPromise: Promise<void> | null = null;
  private isInitialized = false;
  private lastBuiltAt: Date | null = null;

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
    this.allIcons = await iconStorage.getAllIcons();

    this.fuse = new Fuse(this.allIcons, FUSE_OPTIONS);

    this.lastBuiltAt = new Date();

    console.log("[IconSearch] Search service initialized");
  }

  /**
   * Normalize search query by replacing hyphens and underscores with spaces
   * This allows queries like "payment-service" to match "payment service"
   * @param query The raw search query
   * @returns Normalized search query
   */
  private normalizeQuery(query: string): string {
    return query.replace(/[-_]/g, ' ').trim();
  }

  /**
   * Search for icons based on query and filters
   * @param request Search request with query and filters
   * @returns SearchResult with matched icons and metadata
   */
  async search(request: SearchRequest): Promise<SearchResult> {
    const startTime = performance.now();

    await this.initialize();

    if (!this.fuse) {
      throw new Error("Search index not initialized");
    }

    // Normalize query to handle hyphens and underscores
    const normalizedQuery = this.normalizeQuery(request.query);

    const offset = request.offset || 0;
    const limit = request.limit || 20;

    // Create a normalized request with the updated query
    const normalizedRequest = { ...request, query: normalizedQuery };

    // If source is specified, use single-source search (current behavior)
    if (normalizedRequest.source) {
      return this._searchSingleSource(normalizedRequest, normalizedRequest.source, offset, limit, startTime);
    }

    // If no source specified, use priority-based multi-source search
    const config = getConfig();
    const searchSourcePriority = config.searchSourcePriority;

    // If searchSourcePriority is empty, search all icons from all sources
    if (searchSourcePriority.length === 0) {
      console.log(`RAJA [IconSearch] No source priority set, searching all icons from all sources`);
      return this._searchAllSources(normalizedRequest, offset, limit, startTime);
    }

    console.log(`RAJA [IconSearch] No source specified, using priority order: ${searchSourcePriority.join(" -> ")}`);

    // Search sources in priority order, return results from first source with matches
    for (const source of searchSourcePriority) {
      const result = await this._searchSingleSource(normalizedRequest, source, offset, limit, startTime);
      
      if (result.total > 0) {
        console.log(`RAJA [IconSearch] Found ${result.total} results in source: ${source}`);
        return result;
      }
      
      console.log(`RAJA [IconSearch] No results in source: ${source}, trying next...`);
    }

    // If no results found in any source, return empty result
    const took = performance.now() - startTime;
    console.log(`RAJA [IconSearch] No results found in any source`);
    
    return {
      icons: [],
      total: 0,
      query: normalizedRequest.query,
      took: parseFloat(took.toFixed(2)),
    };
  }

  /**
   * Search for icons across all sources
   * Returns best matching icons from all sources combined
   * @param request Search request with query and filters
   * @param offset Pagination offset
   * @param limit Maximum results to return
   * @param startTime Performance timing start
   * @returns SearchResult with matched icons and metadata
   * @private
   */
  private async _searchAllSources(
    request: SearchRequest,
    offset: number,
    limit: number,
    startTime: number
  ): Promise<SearchResult> {
    // Apply filters by narrowing the search corpus
    let iconsToSearch = this.allIcons;

    // Filter by category if specified (no source filtering)
    if (request.category) {
      iconsToSearch = iconsToSearch.filter((icon) => icon.category === request.category);
    }

    // Create Fuse instance for filtered icons or reuse main index
    const fuse = iconsToSearch === this.allIcons
      ? this.fuse!
      : new Fuse(iconsToSearch, FUSE_OPTIONS);

    const results = fuse.search(request.query);

    const total = results.length;

    const icons = results
      .slice(offset, offset + limit)
      .map((result) => result.item);

    const took = performance.now() - startTime;

    console.log(`RAJA [IconSearch] Found ${total} results across all sources`);

    return {
      icons,
      total,
      query: request.query,
      took: parseFloat(took.toFixed(2)),
    };
  }

  /**
   * Search for icons in a specific source
   * @param request Search request with query and filters
   * @param source Storage source to search in
   * @param offset Pagination offset
   * @param limit Maximum results to return
   * @param startTime Performance timing start
   * @returns SearchResult with matched icons and metadata
   * @private
   */
  private async _searchSingleSource(
    request: SearchRequest,
    source: StorageSource,
    offset: number,
    limit: number,
    startTime: number
  ): Promise<SearchResult> {
    // Apply filters by narrowing the search corpus
    let iconsToSearch = this.allIcons;

    // Filter by source
    iconsToSearch = iconsToSearch.filter((icon) => icon.storageSource === source);

    // Filter by category if specified
    if (request.category) {
      iconsToSearch = iconsToSearch.filter((icon) => icon.category === request.category);
    }

    // Create Fuse instance for filtered icons or reuse main index
    const fuse = iconsToSearch === this.allIcons
      ? this.fuse!
      : new Fuse(iconsToSearch, FUSE_OPTIONS);

    const results = fuse.search(request.query);

    const total = results.length;

    const icons = results
      .slice(offset, offset + limit)
      .map((result) => result.item);

    const took = performance.now() - startTime;

    return {
      icons,
      total,
      query: request.query,
      took: parseFloat(took.toFixed(2)),
    };
  }

  /**
   * Batch search for multiple queries in parallel
   * Performs icon searches for multiple queries with the same filters
   * @param queries Array of search queries
   * @param filters Common filters to apply to all searches (category, source, limit)
   * @returns Map of query to SearchResult
   */
  async batchSearch(
    queries: string[],
    filters: {
      category?: SearchRequest['category'];
      source?: SearchRequest['source'];
      limit?: number;
    } = {}
  ): Promise<Map<string, SearchResult>> {
    const startTime = performance.now();
    
    await this.initialize();

    if (!this.fuse) {
      throw new Error("Search index not initialized");
    }

    console.log(`RAJA [IconSearch] Batch search for ${queries.length} queries with filters:`, filters);

    // Create search requests for each query
    const searchRequests: SearchRequest[] = queries.map(query => ({
      query,
      category: filters.category,
      source: filters.source,
      limit: filters.limit || 20,
      offset: 0,
    }));

    // Perform all searches in parallel
    const searchPromises = searchRequests.map(request => this.search(request));
    const results = await Promise.all(searchPromises);

    // Build result map
    const resultMap = new Map<string, SearchResult>();
    queries.forEach((query, index) => {
      resultMap.set(query, results[index]);
    });

    const took = performance.now() - startTime;
    console.log(`RAJA [IconSearch] Batch search completed in ${took.toFixed(2)}ms`);

    return resultMap;
  }

  /**
   * Get search index statistics
   */
  async getStats() {
    await this.initialize();

    if (!this.fuse) {
      return null;
    }

    return {
      totalIcons: this.allIcons.length,
      fuseIndexSize:
        (this.fuse.getIndex() as unknown as FuseIndexWithOptionalSize).size?.() ??
        this.allIcons.length,
      lastBuiltAt: this.lastBuiltAt?.toISOString() ?? new Date().toISOString(),
    };
  }
}

// Singleton instance
export const iconSearch = new IconSearchService();
