import Fuse from "fuse.js";
import type { IFuseOptions } from "fuse.js";
import { Icon } from "../types/icon";
import { SearchRequest, SearchResult } from "../types/api";
import { iconStorage } from "./icon-storage";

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

    const offset = request.offset || 0;
    const limit = request.limit || 20;

    // Apply filters by narrowing the search corpus (recommended by design doc)
    let iconsToSearch = this.allIcons;

    if (request.category) {
      iconsToSearch = iconsToSearch.filter((icon) => icon.category === request.category);
    }

    if (request.source) {
      iconsToSearch = iconsToSearch.filter((icon) => icon.storageSource === request.source);
    }

    const fuse = iconsToSearch === this.allIcons
      ? this.fuse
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
