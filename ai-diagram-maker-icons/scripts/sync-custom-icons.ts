#!/usr/bin/env tsx

/**
 * Sync Custom Icons Script
 * 
 * Scans public/icons directory and syncs with data/icons-custom.json
 * Generates metadata for new icons and validates existing ones
 * 
 * Usage: npm run sync:custom
 */

import {
  scanPublicIconsDirectory,
  validateCustomIcons,
  type ValidationResult,
} from "./lib/custom-icon-helper";
import { saveIconsToFile } from "./lib/save-icons";
import type { Icon } from "@/lib/types/icon";
import { promises as fs } from "fs";

async function loadExistingCustomIcons(): Promise<Icon[]> {
  try {
    const content = await fs.readFile("data/icons-custom.json", "utf-8");
    const data = JSON.parse(content);
    return data.icons || [];
  } catch {
    return [];
  }
}

async function syncCustomIcons() {
  console.log("🔄 Starting custom icon sync...\n");

  try {
    // Step 1: Scan filesystem for icons
    console.log("📁 Scanning public/icons directory...");
    const scannedIcons = await scanPublicIconsDirectory();
    console.log(`✓ Found ${scannedIcons.length} icon files in filesystem\n`);

    if (scannedIcons.length === 0) {
      console.log("ℹ️  No icons found in public/icons directory");
      console.log("   Add SVG/PNG files to public/icons/{category}/{subcategory}/");
      return;
    }

    // Step 2: Load existing metadata
    console.log("📥 Loading existing metadata...");
    const existingIcons = await loadExistingCustomIcons();
    console.log(`✓ Found ${existingIcons.length} icons in metadata\n`);

    // Step 3: Merge icons (filesystem is source of truth for new files)
    console.log("🔀 Merging icon data...");
    const existingIconsMap = new Map(
      existingIcons.map(icon => [icon.url, icon])
    );

    const mergedIcons: Icon[] = [];
    let newCount = 0;
    let updatedCount = 0;

    for (const scannedIcon of scannedIcons) {
      const existing = existingIconsMap.get(scannedIcon.url);

      if (existing) {
        // Keep existing metadata but update timestamp
        mergedIcons.push({
          ...existing,
          // Only update name if it changed significantly
          name: existing.name || scannedIcon.name,
        });
        updatedCount++;
      } else {
        // New icon
        mergedIcons.push(scannedIcon);
        newCount++;
      }

      existingIconsMap.delete(scannedIcon.url);
    }

    // Icons remaining in map no longer exist in filesystem
    const removedCount = existingIconsMap.size;
    if (removedCount > 0) {
      console.log(`\n⚠️  Warning: ${removedCount} icons in metadata not found in filesystem:`);
      for (const [url] of existingIconsMap) {
        console.log(`   - ${url}`);
      }
    }

    console.log(`✓ New icons: ${newCount}`);
    console.log(`✓ Updated icons: ${updatedCount}`);
    console.log(`✓ Removed icons: ${removedCount}\n`);

    // Step 4: Validate merged icons
    console.log("✅ Validating icons...");
    const validation: ValidationResult = await validateCustomIcons(mergedIcons);

    if (validation.errors.length > 0) {
      console.log("\n❌ Validation errors:");
      validation.errors.forEach(error => console.log(`   - ${error}`));
    }

    if (validation.warnings.length > 0) {
      console.log("\n⚠️  Validation warnings:");
      validation.warnings.forEach(warning => console.log(`   - ${warning}`));
    }

    if (validation.valid) {
      console.log("✓ All icons validated successfully\n");
    } else {
      console.log("\n⚠️  Validation failed, but continuing with save...\n");
    }

    // Step 5: Save to file
    console.log("💾 Saving to data/icons-custom.json...");
    await saveIconsToFile("custom", mergedIcons);

    // Step 6: Summary
    console.log("\n✅ Sync complete!");
    console.log(`   Total icons: ${mergedIcons.length}`);

    // Count by category
    const categoryCounts = mergedIcons.reduce((acc, icon) => {
      acc[icon.category] = (acc[icon.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log("\n   Icons by category:");
    Object.entries(categoryCounts)
      .sort(([, a], [, b]) => b - a)
      .forEach(([category, count]) => {
        console.log(`     - ${category}: ${count}`);
      });

    // Count by subcategory (show top 10)
    const subcategoryCounts = mergedIcons.reduce((acc, icon) => {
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
    console.error("\n❌ Sync failed:", error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  syncCustomIcons();
}

export { syncCustomIcons };
