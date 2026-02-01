/**
 * Icon data validation and storage
 * Validates icon metadata and writes to JSON files
 */

import { writeJsonFile } from "@/lib/utils/file-operations";
import { IconSchema } from "@/lib/types/icon";
import { IconsDataFileSchema, type IconsDataFile } from "@/lib/types/storage";
import type { Icon } from "@/lib/types/icon";

/**
 * Validate and save icons to a source-specific JSON file
 * @param source - Storage source (terrastruct, custom, local)
 * @param icons - Array of icons to save
 * @param filePath - Optional custom file path (defaults to data/icons-{source}.json)
 */
export async function saveIconsToFile(
  source: string,
  icons: Icon[],
  filePath?: string
): Promise<void> {
  // Validate each icon
  const validatedIcons = icons.map((icon, index) => {
    try {
      return IconSchema.parse(icon);
    } catch (error) {
      console.error(`Validation error for icon at index ${index}:`, error);
      throw new Error(`Icon validation failed at index ${index}: ${error}`);
    }
  });

  // Create data file structure
  const dataFile: IconsDataFile = {
    version: "1.0",
    source,
    generatedAt: new Date().toISOString(),
    iconCount: validatedIcons.length,
    icons: validatedIcons,
  };

  // Validate data file structure
  IconsDataFileSchema.parse(dataFile);

  // Write to file
  const outputPath = filePath || `data/icons-${source}.json`;
  await writeJsonFile(outputPath, dataFile);

  console.log(`✓ Saved ${validatedIcons.length} icons to ${outputPath}`);
}

/**
 * Merge new icons with existing icons in a file
 * - Removes duplicates by ID (new icons take precedence)
 * - Sorts by ID for consistent ordering
 * 
 * @param source - Storage source
 * @param newIcons - Array of new icons to merge
 * @param filePath - Optional custom file path
 */
export async function mergeIconsToFile(
  source: string,
  newIcons: Icon[],
  filePath?: string
): Promise<void> {
  const { readJsonFile, fileExists } = await import("@/lib/utils/file-operations");
  const outputPath = filePath || `data/icons-${source}.json`;

  let existingIcons: Icon[] = [];

  // Load existing icons if file exists
  if (await fileExists(outputPath)) {
    try {
      const existingData = await readJsonFile<IconsDataFile>(outputPath);
      existingIcons = existingData.icons;
    } catch (error) {
      console.warn(`Could not load existing icons from ${outputPath}, starting fresh`);
    }
  }

  // Create map of icons by ID (new icons override existing)
  const iconMap = new Map<string, Icon>();

  // Add existing icons first
  for (const icon of existingIcons) {
    iconMap.set(icon.id, icon);
  }

  // Add/override with new icons
  for (const icon of newIcons) {
    iconMap.set(icon.id, icon);
  }

  // Convert back to array and sort by ID
  const mergedIcons = Array.from(iconMap.values()).sort((a, b) => a.id.localeCompare(b.id));

  // Save merged icons
  await saveIconsToFile(source, mergedIcons, outputPath);

  console.log(
    `✓ Merged ${newIcons.length} new icons with ${existingIcons.length} existing icons (total: ${mergedIcons.length})`
  );
}
