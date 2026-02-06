import { Icon } from "../types/icon";
import { Category } from "../types/api";
import { IconsDataFile, CategoriesDataFile } from "../types/storage";
import { IconsDataFileSchema, CategoriesDataFileSchema } from "../types/storage";
import { readJsonFile } from "../utils/file-operations";
import { transformIconUrl, transformIconUrls } from "../utils/url-transformer";
import path from "path";

/**
 * Icon Storage Service
 * Loads all icons from data files and provides access methods
 */
class IconStorageService {
  private iconData: Map<string, Icon> = new Map();
  private categories: Category[] = [];
  private isInitialized = false;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize the storage by loading all icon source files
   * Called automatically on first use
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
    const dataDir = path.join(process.cwd(), "data");
    const sources = ["terrastruct", "local"];
    const allIcons: Icon[] = [];
    const iconIds = new Set<string>();

    // Load all icon source files
    for (const source of sources) {
      const filePath = path.join(dataDir, `icons-${source}.json`);

      try {
        const rawData = await readJsonFile<IconsDataFile>(filePath);
        const data = IconsDataFileSchema.parse(rawData);

        // Validate no duplicate IDs across sources
        for (const icon of data.icons) {
          if (iconIds.has(icon.id)) {
            throw new Error(`Duplicate icon ID detected: ${icon.id} in source ${source}`);
          }
          iconIds.add(icon.id);
          allIcons.push(icon);
        }

        console.log(`[IconStorage] Loaded ${data.icons.length} icons from ${source}`);
      } catch (error) {
        // If file doesn't exist, skip it (e.g., no local icons yet)
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          console.error(`[IconStorage] Error loading ${source}:`, error);
        }
      }
    }

    // Store in map for fast ID lookups
    for (const icon of allIcons) {
      this.iconData.set(icon.id, icon);
    }

    // Load categories
    try {
      const categoriesPath = path.join(dataDir, "categories.json");
      const rawCategoriesData = await readJsonFile<CategoriesDataFile>(categoriesPath);
      const categoriesData = CategoriesDataFileSchema.parse(rawCategoriesData);
      this.categories = categoriesData.categories;
      console.log(`[IconStorage] Loaded ${this.categories.length} categories`);
    } catch (error) {
      console.error("[IconStorage] Error loading categories:", error);
      this.categories = [];
    }

    console.log(`[IconStorage] Initialized with ${this.iconData.size} total icons`);
  }

  /**
   * Get all icons as an array
   * URLs are transformed to full URLs with domain for local icons
   */
  async getAllIcons(): Promise<Icon[]> {
    await this.initialize();
    const icons = Array.from(this.iconData.values());
    return transformIconUrls(icons);
  }

  /**
   * Get icon by ID
   * URL is transformed to full URL with domain for local icons
   * @param id Icon ID
   * @returns Icon if found, undefined otherwise
   */
  async getIconById(id: string): Promise<Icon | undefined> {
    await this.initialize();
    const icon = this.iconData.get(id);
    return icon ? transformIconUrl(icon) : undefined;
  }

  /**
   * Get all categories with their icon counts
   */
  async listCategories(): Promise<Category[]> {
    await this.initialize();

    // Compute icon counts by category
    const categoryCounts = new Map<string, number>();

    for (const icon of this.iconData.values()) {
      const count = categoryCounts.get(icon.category) || 0;
      categoryCounts.set(icon.category, count + 1);
    }

    // Return categories with updated counts
    return this.categories.map(cat => ({
      ...cat,
      iconCount: categoryCounts.get(cat.id) || 0,
    }));
  }

  /**
   * Get total icon count
   */
  async getTotalCount(): Promise<number> {
    await this.initialize();
    return this.iconData.size;
  }

  /**
   * Check if a category exists
   */
  async categoryExists(categoryId: string): Promise<boolean> {
    await this.initialize();
    return this.categories.some(cat => cat.id === categoryId);
  }
}

// Singleton instance
export const iconStorage = new IconStorageService();
