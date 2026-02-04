#!/usr/bin/env tsx

/**
 * Terrastruct Icon Import Script
 * 
 * Fetches icon list from icons.terrastruct.com and generates metadata
 * Uses AI (Claude) for keyword and category generation
 * 
 * Usage: npm run import:terrastruct
 */

import { generateIconId } from "@/lib/utils/id-generator";
import { extractCategoriesFromUrl } from "@/lib/utils/category-extractor";
import { createHash } from "crypto";
import { promises as fs } from "fs";
import { generateMetadataWithAI } from "./lib/generate-metadata";
import { saveIconsToFile } from "./lib/save-icons";
import type { Icon } from "@/lib/types/icon";
import { IconCategorySchema } from "@/lib/types/icon";

function generateTerrastructIconId(name: string, url: string): string {
  const base = generateIconId("terrastruct", name);
  const slug = base.split("-").slice(1, -1).join("-");
  const urlHash = createHash("md5").update(url).digest("hex").substring(0, 6);
  return `terrastruct-${slug}-${urlHash}`;
}

/**
 * Fetch Terrastruct icon list
 * For MVP, we'll use a hardcoded sample list
 * In production, implement web scraping or API integration
 */
async function fetchTerrastructIcons(): Promise<string[]> {
  const urlsPath = "data/terrastruct-icon-urls.txt";

  let fileContent = "";
  try {
    fileContent = await fs.readFile(urlsPath, "utf-8");
  } catch {
    throw new Error(
      `Could not read ${urlsPath}. Run: npm run scrape:terrastruct (or tsx scripts/scrape-terrastruct-urls.ts) first.`
    );
  }

  const urls = fileContent
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((url) => url.startsWith("https://icons.terrastruct.com/") && url.toLowerCase().endsWith(".svg"));

  const uniqueUrls = Array.from(new Set(urls)).sort((a, b) => a.localeCompare(b));

  if (uniqueUrls.length === 0) {
    throw new Error(`No valid Terrastruct .svg URLs found in ${urlsPath}`);
  }

  return uniqueUrls;
}

/**
 * Extract icon name from URL
 */
function extractIconName(url: string): string {
  let rawPath = "";
  try {
    rawPath = new URL(url).pathname.replace(/^\//, "");
  } catch {
    rawPath = url.split("/").pop() || "";
  }

  let decodedPath = rawPath;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    decodedPath = rawPath;
  }

  const filename = decodedPath.split("/").pop() || decodedPath;

  return filename
    .replace(/\.(svg|png|jpg|jpeg)$/i, "")
    .replace(/[-_]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function normalizeTerrastructUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "icons.terrastruct.com") {
      return url;
    }

    const match = parsed.pathname.match(/^\/(icons|images)\/([^/]+)$/);
    if (!match) {
      return url;
    }

    const root = match[1];
    const file = match[2];
    parsed.pathname = `/${root}%2F${file}`;
    return parsed.toString();
  } catch {
    return url;
  }
}

/**
 * Main import function
 */
async function importTerrastructIcons() {
  console.log("🚀 Starting Terrastruct icon import...\n");

  try {
    // Step 1: Fetch icon list
    console.log("📥 Fetching Terrastruct icon list...");
    const iconUrls = await fetchTerrastructIcons();
    console.log(`✓ Found ${iconUrls.length} icons\n`);

    // Step 2: Generate metadata for each icon
    console.log("🤖 Generating metadata for icons...");
    const icons: Icon[] = [];

    for (let i = 0; i < iconUrls.length; i++) {
      const url = normalizeTerrastructUrl(iconUrls[i]);
      const name = extractIconName(url);

      process.stdout.write(`  Processing ${i + 1}/${iconUrls.length}: ${name}...`);

      // Extract category and subcategory from URL (no manual mapping!)
      const extractedCategories = extractCategoriesFromUrl(url);
      const category = IconCategorySchema.safeParse(extractedCategories.category).success
        ? IconCategorySchema.parse(extractedCategories.category)
        : "icons";
      const subcategory = extractedCategories.subcategory;

      // Generate AI metadata for keywords with context
      const metadata = await generateMetadataWithAI(name, {
        url,
        source: "terrastruct",
        existingCategory: category,
      });

      // Create icon object
      const icon: Icon = {
        id: generateTerrastructIconId(name, url),
        name: metadata.suggestedName || name,
        keywords: metadata.keywords,
        category,
        subcategory,
        storageSource: "terrastruct",
        url,
        attribution: "Terrastruct",
        license: "MIT",
        importedAt: new Date().toISOString(),
      };

      icons.push(icon);
      process.stdout.write(" ✓\n");
    }

    console.log(`\n✓ Generated metadata for ${icons.length} icons\n`);

    // Step 3: Save to file
    console.log("💾 Saving icons to data/icons-terrastruct.json...");
    await saveIconsToFile("terrastruct", icons);

    // Step 4: Summary
    console.log("\n✅ Import complete!");
    console.log(`   Total icons: ${icons.length}`);

    // Count by category
    const categoryCounts = icons.reduce((acc, icon) => {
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
    const subcategoryCounts = icons.reduce((acc, icon) => {
      acc[icon.subcategory] = (acc[icon.subcategory] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log("\n   Top subcategories:");
    Object.entries(subcategoryCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .forEach(([subcategory, count]) => {
        console.log(`     - ${subcategory}: ${count}`);
      });

  } catch (error) {
    console.error("\n❌ Import failed:", error);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  importTerrastructIcons();
}

export { importTerrastructIcons };
