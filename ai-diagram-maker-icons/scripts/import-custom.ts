#!/usr/bin/env tsx

/**
 * Custom Icon Import Script
 * 
 * Scans public/icons/custom/ directory and generates metadata
 * Supports manual metadata overrides via custom-metadata.json
 * 
 * Usage: npm run import:custom
 */

import { promises as fs } from "fs";
import { generateIconId } from "@/lib/utils/id-generator";
import { generateMetadataWithAI } from "./lib/generate-metadata";
import { saveIconsToFile } from "./lib/save-icons";
import { fileExists, readJsonFile } from "@/lib/utils/file-operations";
import type { Icon } from "@/lib/types/icon";
import { IconCategorySchema } from "@/lib/types/icon";

interface CustomMetadataOverride {
  name?: string;
  keywords?: string[];
  category?: string;
  subcategory?: string;
}

/**
 * Load custom metadata overrides from file
 */
async function loadMetadataOverrides(): Promise<Record<string, CustomMetadataOverride>> {
  const overridePath = "public/icons/custom/custom-metadata.json";

  if (await fileExists(overridePath)) {
    try {
      return await readJsonFile<Record<string, CustomMetadataOverride>>(overridePath);
    } catch (error) {
      console.warn("Could not load custom-metadata.json:", error);
    }
  }

  return {};
}

/**
 * Scan custom icons directory
 */
async function scanCustomIcons(): Promise<string[]> {
  const customDir = "public/icons/custom";

  try {
    const files = await fs.readdir(customDir);
    return files.filter((file) =>
      file.endsWith(".svg") ||
      file.endsWith(".png") ||
      file.endsWith(".jpg") ||
      file.endsWith(".jpeg")
    );
  } catch (error) {
    console.error(`Could not read directory ${customDir}:`, error);
    return [];
  }
}

/**
 * Extract icon name from filename
 */
function extractIconName(filename: string): string {
  return filename
    .replace(/\.(svg|png|jpg|jpeg)$/i, "")
    .replace(/[-_]/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Main import function
 */
async function importCustomIcons() {
  console.log("🚀 Starting custom icon import...\n");

  try {
    // Step 1: Scan custom icons directory
    console.log("📂 Scanning public/icons/custom/...");
    const iconFiles = await scanCustomIcons();

    if (iconFiles.length === 0) {
      console.log("⚠️  No custom icons found in public/icons/custom/");
      console.log("   Add SVG, PNG, or JPG files to this directory and run again.");
      return;
    }

    console.log(`✓ Found ${iconFiles.length} custom icons\n`);

    // Step 2: Load metadata overrides
    console.log("📋 Loading metadata overrides...");
    const overrides = await loadMetadataOverrides();
    const overrideCount = Object.keys(overrides).length;

    if (overrideCount > 0) {
      console.log(`✓ Loaded ${overrideCount} metadata overrides\n`);
    } else {
      console.log("ℹ️  No metadata overrides found (create custom-metadata.json to add)\n");
    }

    // Step 3: Generate metadata for each icon
    console.log("🤖 Generating metadata for custom icons...");
    const icons: Icon[] = [];

    for (let i = 0; i < iconFiles.length; i++) {
      const filename = iconFiles[i];
      const name = extractIconName(filename);

      process.stdout.write(`  Processing ${i + 1}/${iconFiles.length}: ${name}...`);

      // Check for manual overrides
      const override = overrides[filename] || {};

      // Generate AI metadata (if not overridden) with context
      const aiMetadata = await generateMetadataWithAI(name, {
        url: `/icons/custom/${filename}`,
        source: "custom",
        existingCategory: override.category,
      });

      const categoryCandidate = override.category || aiMetadata.category;
      const category = IconCategorySchema.safeParse(categoryCandidate).success
        ? IconCategorySchema.parse(categoryCandidate)
        : "icons";

      const subcategoryCandidate = override.subcategory;
      const subcategory = subcategoryCandidate && subcategoryCandidate.length > 0
        ? subcategoryCandidate
        : category;

      // Create icon object (manual overrides take precedence)
      const icon: Icon = {
        id: generateIconId("custom", name),
        name: override.name || aiMetadata.suggestedName || name,
        keywords: override.keywords || aiMetadata.keywords,
        category,
        subcategory,
        storageSource: "custom",
        url: `/icons/custom/${filename}`,
        attribution: "Custom",
        license: "Proprietary",
        importedAt: new Date().toISOString(),
      };

      icons.push(icon);
      process.stdout.write(" ✓\n");
    }

    console.log(`\n✓ Generated metadata for ${icons.length} custom icons\n`);

    // Step 4: Save to file
    console.log("💾 Saving icons to data/icons-custom.json...");
    await saveIconsToFile("custom", icons);

    // Step 5: Summary
    console.log("\n✅ Import complete!");
    console.log(`   Total custom icons: ${icons.length}`);

    // Count by category
    const categoryCounts = icons.reduce((acc, icon) => {
      acc[icon.category] = (acc[icon.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log("\n   Custom icons by category:");
    Object.entries(categoryCounts)
      .sort(([, a], [, b]) => b - a)
      .forEach(([category, count]) => {
        console.log(`     - ${category}: ${count}`);
      });

  } catch (error) {
    console.error("\n❌ Import failed:", error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  importCustomIcons();
}

export { importCustomIcons };
