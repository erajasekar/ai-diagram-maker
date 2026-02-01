/**
 * Category aggregation script
 * Reads all icon source files and generates categories.json
 */

import { readJsonFile, writeJsonFile, fileExists } from "@/lib/utils/file-operations";
import { IconsDataFile, CategoriesDataFile } from "@/lib/types/storage";
import type { Category } from "@/lib/types/api";

/**
 * Generate categories from all icon sources
 * @param sources - Array of source names (e.g., ['terrastruct', 'custom'])
 * @returns Array of categories with icon counts
 */
export async function generateCategories(sources: string[] = ["terrastruct", "custom"]): Promise<Category[]> {
  const categoryMap = new Map<string, number>();

  // Read each source file
  for (const source of sources) {
    const filePath = `data/icons-${source}.json`;
    
    if (!(await fileExists(filePath))) {
      console.warn(`Source file not found: ${filePath}, skipping...`);
      continue;
    }

    try {
      const data = await readJsonFile<IconsDataFile>(filePath);
      
      // Count icons by category
      for (const icon of data.icons) {
        const count = categoryMap.get(icon.category) || 0;
        categoryMap.set(icon.category, count + 1);
      }
    } catch (error) {
      console.error(`Error reading ${filePath}:`, error);
    }
  }

  // Convert map to category array
  const categories: Category[] = Array.from(categoryMap.entries())
    .map(([id, iconCount]) => ({
      id,
      name: formatCategoryName(id),
      iconCount,
    }))
    .sort((a, b) => b.iconCount - a.iconCount); // Sort by count descending

  return categories;
}

/**
 * Format category ID to display name
 * @param id - Category ID (e.g., 'database')
 * @returns Display name (e.g., 'Database')
 */
function formatCategoryName(id: string): string {
  return id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Save categories to categories.json
 */
export async function saveCategoriesFile(categories: Category[]): Promise<void> {
  const data: CategoriesDataFile = {
    version: "1.0",
    categories,
  };

  await writeJsonFile("data/categories.json", data);
  console.log(`✓ Saved ${categories.length} categories to data/categories.json`);
}

/**
 * Main function to regenerate categories.json
 */
export async function regenerateCategories(): Promise<void> {
  console.log("🔄 Regenerating categories from all icon sources...\n");

  const categories = await generateCategories();

  if (categories.length === 0) {
    console.warn("⚠️  No categories found. Make sure icon files exist in data/");
    return;
  }

  await saveCategoriesFile(categories);

  console.log("\n✅ Categories regenerated successfully!");
  console.log(`   Total categories: ${categories.length}`);
  console.log("\n   Top categories:");
  categories.slice(0, 5).forEach((cat) => {
    console.log(`     - ${cat.name}: ${cat.iconCount} icons`);
  });
}
