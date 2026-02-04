/**
 * Category and subcategory extraction utilities
 * Extracts categorization directly from icon URLs with minimal manual mapping
 */

interface CategoryResult {
  category: string;
  subcategory: string;
}

/**
 * Normalize a string to lowercase with hyphens
 * Handles spaces, underscores, and special characters
 */
function normalizeCategory(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // Replace non-alphanumeric with hyphens
    .replace(/^-+|-+$/g, "") // Remove leading/trailing hyphens
    .replace(/-+/g, "-"); // Collapse multiple hyphens
}

/**
 * Extract category and subcategory from Terrastruct icon URL
 * 
 * Examples:
 * - https://icons.terrastruct.com/aws/Analytics/Amazon-Athena.svg
 *   → { category: "aws", subcategory: "aws-analytics" }
 * 
 * - https://icons.terrastruct.com/dev/docker.svg
 *   → { category: "dev", subcategory: "dev" }
 * 
 * - https://icons.terrastruct.com/arrows/curved-arrow.svg
 *   → { category: "arrows", subcategory: "arrows" }
 * 
 * - https://icons.terrastruct.com/azure/AI and ML Service Color/icon.svg
 *   → { category: "azure", subcategory: "azure-ai-ml-service-color" }
 */
export function extractCategoriesFromUrl(url: string): CategoryResult {
  try {
    // Parse URL and extract path
    const urlObj = new URL(url);
    const pathname = decodeURIComponent(urlObj.pathname);

    // Split path into segments, removing empty strings
    const segments = pathname
      .split("/")
      .filter(Boolean)
      .filter((seg) => !seg.match(/\.(svg|png|jpg|jpeg)$/i)); // Remove filename

    if (segments.length === 0) {
      return { category: "other", subcategory: "other" };
    }

    // First segment is always the category
    const category = normalizeCategory(segments[0]);

    // Second segment (if exists) is the subcategory basis
    // If no second segment, use category as subcategory
    let subcategory: string;

    if (segments.length >= 2) {
      // Combine category + second segment for subcategory
      const secondSegment = normalizeCategory(segments[1]);
      subcategory = `${category}-${secondSegment}`;
    } else {
      // Single-level category (e.g., dev/docker.svg)
      subcategory = category;
    }

    return { category, subcategory };

  } catch (error) {
    console.warn(`Failed to extract categories from URL: ${url}`, error);
    return { category: "other", subcategory: "other" };
  }
}

/**
 * Extract categories from custom/local icon metadata
 * For custom icons, use AI-generated or manual category assignments
 * 
 * @param _name - Icon name or path (currently unused, reserved for future enhancements)
 * @param metadata - Optional metadata hints (folder structure, tags)
 */
export function extractCategoriesFromMetadata(
  _name: string,
  metadata?: { folder?: string; tags?: string[] }
): CategoryResult {
  // If metadata provides folder structure, use it
  if (metadata?.folder) {
    const normalized = normalizeCategory(metadata.folder);
    return {
      category: normalized,
      subcategory: normalized,
    };
  }

  // Default for custom icons without metadata
  return {
    category: "custom",
    subcategory: "custom",
  };
}

/**
 * Get all unique categories from a collection of icons
 * Useful for generating category lists and filters
 */
export function extractUniqueCategories(icons: Array<{ category: string; subcategory: string }>) {
  const categories = new Set<string>();
  const subcategories = new Set<string>();
  const categoryToSubcategories = new Map<string, Set<string>>();

  icons.forEach((icon) => {
    categories.add(icon.category);
    subcategories.add(icon.subcategory);

    if (!categoryToSubcategories.has(icon.category)) {
      categoryToSubcategories.set(icon.category, new Set());
    }
    categoryToSubcategories.get(icon.category)!.add(icon.subcategory);
  });

  return {
    categories: Array.from(categories).sort(),
    subcategories: Array.from(subcategories).sort(),
    categoryMap: Object.fromEntries(
      Array.from(categoryToSubcategories.entries()).map(([cat, subs]) => [
        cat,
        Array.from(subs).sort(),
      ])
    ),
  };
}
