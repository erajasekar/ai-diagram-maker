#!/usr/bin/env tsx

/**
 * Local Icon Import Script
 * 
 * Scans public/icons/ directory and generates metadata
 * Supports manual metadata overrides via local-metadata.json
 * 
 * Usage: npm run import:local
 */

import { promises as fs } from "fs";
import path from "path";
import { generateIconId } from "@/lib/utils/id-generator";
import { generateMetadataWithAI } from "./lib/generate-metadata";
import { saveIconsToFile } from "./lib/save-icons";
import { fileExists, readJsonFile } from "@/lib/utils/file-operations";
import type { Icon } from "@/lib/types/icon";
import { IconCategorySchema } from "@/lib/types/icon";
import {
  ICON_FILE_EXTENSION_REGEX,
  DASH_UNDERSCORE_TO_SPACE_REGEX
} from "@/lib/utils/regex-constants";

interface LocalMetadataOverride {
  name?: string;
  keywords?: string[];
  category?: string;
  subcategory?: string;
}

/**
 * Load local metadata overrides from file
 */
async function loadMetadataOverrides(): Promise<Record<string, LocalMetadataOverride>> {
  const overridePath = "public/icons/local-metadata.json";

  if (await fileExists(overridePath)) {
    try {
      return await readJsonFile<Record<string, LocalMetadataOverride>>(overridePath);
    } catch (error) {
      console.warn("Could not load local-metadata.json:", error);
    }
  }

  return {};
}

interface ScannedIcon {
  filename: string;
  relativePath: string;
  fullPath: string;
}

/**
 * Recursively scan icons directory
 */
async function scanLocalIcons(dir: string = "public/icons"): Promise<ScannedIcon[]> {
  const icons: ScannedIcon[] = [];

  async function scanDirectory(currentDir: string) {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(currentDir, entry.name);

        if (entry.isDirectory()) {
          // Skip the README.md files and hidden directories
          if (!entry.name.startsWith(".")) {
            await scanDirectory(fullPath);
          }
        } else if (entry.isFile()) {
          // Check if it's an icon file
          const ext = path.extname(entry.name).toLowerCase();
          if (['.svg', '.png', '.jpg', '.jpeg'].includes(ext) || ICON_FILE_EXTENSION_REGEX.test(entry.name)) {
            const relativePath = path.relative("public/icons", fullPath);
            icons.push({
              filename: entry.name,
              relativePath,
              fullPath,
            });
          }
        }
      }
    } catch (error) {
      console.error(`Could not read directory ${currentDir}:`, error);
    }
  }

  await scanDirectory(dir);
  return icons;
}

/**
 * Extract icon name from filename
 */
function extractIconName(filename: string): string {
  return filename
    .replace(ICON_FILE_EXTENSION_REGEX, "")
    .replace(DASH_UNDERSCORE_TO_SPACE_REGEX, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Merge keywords and remove duplicates
 */
function mergeKeywords(...keywordArrays: (string[] | undefined)[]): string[] {
  const allKeywords = keywordArrays
    .filter((arr): arr is string[] => Array.isArray(arr))
    .flat()
    .map(keyword => keyword.toLowerCase().trim())
    .filter(keyword => keyword.length > 0);
  
  // Remove duplicates using Set
  return Array.from(new Set(allKeywords));
}

/**
 * Load existing icons from data file
 */
async function loadExistingIcons(): Promise<Map<string, Icon>> {
  const dataPath = "data/icons-local.json";
  const iconMap = new Map<string, Icon>();

  if (await fileExists(dataPath)) {
    try {
      const data = await readJsonFile<{ icons: Icon[] }>(dataPath);
      if (data.icons && Array.isArray(data.icons)) {
        data.icons.forEach(icon => {
          iconMap.set(icon.url, icon);
        });
        console.log(`✓ Loaded ${iconMap.size} existing icons from data file\n`);
      }
    } catch (error) {
      console.warn("Could not load existing icons-local.json:", error);
    }
  }

  return iconMap;
}

/**
 * Main import function
 */
async function importLocalIcons() {
  console.log("🚀 Starting local icon import...\n");

  try {
    // Step 1: Scan local icons directory
    console.log("📂 Scanning public/icons/...");
    const iconFiles = await scanLocalIcons();

    if (iconFiles.length === 0) {
      console.log("⚠️  No local icons found in public/icons/");
      console.log("   Add SVG, PNG, or JPG files to this directory and run again.");
      return;
    }

    console.log(`✓ Found ${iconFiles.length} local icons\n`);

    // Step 2: Load existing icons
    console.log("📖 Loading existing icon data...");
    const existingIcons = await loadExistingIcons();

    // Step 3: Load metadata overrides
    console.log("📋 Loading metadata overrides...");
    const overrides = await loadMetadataOverrides();
    const overrideCount = Object.keys(overrides).length;

    if (overrideCount > 0) {
      console.log(`✓ Loaded ${overrideCount} metadata overrides\n`);
    } else {
      console.log("ℹ️  No metadata overrides found (create local-metadata.json to add)\n");
    }

    // Step 4: Generate metadata for each icon
    console.log("🤖 Generating metadata for local icons...");
    const icons: Icon[] = [];

    for (let i = 0; i < iconFiles.length; i++) {
      const { filename, relativePath } = iconFiles[i];
      const name = extractIconName(filename);

      process.stdout.write(`  Processing ${i + 1}/${iconFiles.length}: ${name}...`);

      // Check for manual overrides (using relative path as key)
      const override = overrides[relativePath] || overrides[filename] || {};

      // Extract category and subcategory from path structure
      const pathParts = relativePath.split(path.sep);
      const categoryFromPath = pathParts.length > 1 ? pathParts[0] : undefined;
      const subcategoryFromPath = pathParts.length > 2 ? pathParts[1] : categoryFromPath;

      // Generate AI metadata (if not overridden) with context
      const aiMetadata = await generateMetadataWithAI(name, {
        url: `/icons/${relativePath}`,
        source: "local",
        existingCategory: override.category || categoryFromPath,
      });

      const categoryCandidate = override.category || categoryFromPath || aiMetadata.category;
      const category = IconCategorySchema.safeParse(categoryCandidate).success
        ? IconCategorySchema.parse(categoryCandidate)
        : "icons";

      const subcategoryCandidate = override.subcategory || subcategoryFromPath;
      const subcategory = subcategoryCandidate && subcategoryCandidate.length > 0
        ? subcategoryCandidate
        : category;

      // Get existing icon to preserve manually added keywords
      const iconUrl = `/icons/${relativePath}`;
      const existingIcon = existingIcons.get(iconUrl);

      // Merge keywords: existing + override + AI-generated (no duplicates)
      const mergedKeywords = mergeKeywords(
        existingIcon?.keywords,
        override.keywords,
        aiMetadata.keywords
      );

      // Create icon object (manual overrides take precedence, keywords are merged)
      const icon: Icon = {
        id: generateIconId("local", name),
        name: override.name || aiMetadata.suggestedName || name,
        keywords: mergedKeywords,
        category,
        subcategory,
        storageSource: "local",
        url: iconUrl,
        attribution: "Local",
        license: "Proprietary",
        importedAt: new Date().toISOString(),
      };

      icons.push(icon);
      process.stdout.write(" ✓\n");
    }

    console.log(`\n✓ Generated metadata for ${icons.length} local icons\n`);

    // Step 5: Save to file
    console.log("💾 Saving icons to data/icons-local.json...");
    await saveIconsToFile("local", icons);

    // Step 6: Summary
    console.log("\n✅ Import complete!");
    console.log(`   Total local icons: ${icons.length}`);

    // Count by category
    const categoryCounts = icons.reduce((acc, icon) => {
      acc[icon.category] = (acc[icon.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log("\n   Local icons by category:");
    Object.entries(categoryCounts)
      .sort(([, a], [, b]) => b - a)
      .forEach(([category, count]) => {
        console.log(`     - ${category}: ${count}`);
      });

    // Count by subcategory (show top 10)
    const subcategoryCounts = icons.reduce((acc, icon) => {
      acc[icon.subcategory] = (acc[icon.subcategory] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    if (Object.keys(subcategoryCounts).length > 0) {
      console.log("\n   Top subcategories:");
      Object.entries(subcategoryCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .forEach(([subcategory, count]) => {
          console.log(`     - ${subcategory}: ${count}`);
        });
    }

  } catch (error) {
    console.error("\n❌ Import failed:", error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  importLocalIcons();
}

export { importLocalIcons };
