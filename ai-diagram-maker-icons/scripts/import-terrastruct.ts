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
import { generateMetadataWithAI } from "./lib/generate-metadata";
import { saveIconsToFile } from "./lib/save-icons";
import type { Icon } from "@/lib/types/icon";

/**
 * Fetch Terrastruct icon list
 * For MVP, we'll use a hardcoded sample list
 * In production, implement web scraping or API integration
 */
async function fetchTerrastructIcons(): Promise<string[]> {
  // TODO: Implement actual scraping of icons.terrastruct.com
  // For now, return sample icon URLs for testing
  
  console.log("⚠️  Using sample icon list (implement scraping for production)");
  
  return [
    "https://icons.terrastruct.com/dev/postgresql.svg",
    "https://icons.terrastruct.com/dev/mysql.svg",
    "https://icons.terrastruct.com/dev/mongodb.svg",
    "https://icons.terrastruct.com/dev/redis.svg",
    "https://icons.terrastruct.com/aws/compute/ec2.svg",
    "https://icons.terrastruct.com/aws/storage/s3.svg",
    "https://icons.terrastruct.com/aws/database/rds.svg",
    "https://icons.terrastruct.com/azure/compute/virtual-machines.svg",
    "https://icons.terrastruct.com/gcp/products/compute-engine.svg",
    "https://icons.terrastruct.com/tech/docker.svg",
    "https://icons.terrastruct.com/tech/kubernetes.svg",
    "https://icons.terrastruct.com/tech/github.svg",
    "https://icons.terrastruct.com/tech/gitlab.svg",
    "https://icons.terrastruct.com/tech/nginx.svg",
    "https://icons.terrastruct.com/tech/nodejs.svg",
  ];
}

/**
 * Extract icon name from URL
 */
function extractIconName(url: string): string {
  const filename = url.split("/").pop() || "";
  return filename
    .replace(".svg", "")
    .replace(/-/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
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
      const url = iconUrls[i];
      const name = extractIconName(url);
      
      process.stdout.write(`  Processing ${i + 1}/${iconUrls.length}: ${name}...`);

      // Generate AI metadata
      const metadata = await generateMetadataWithAI(name);

      // Create icon object
      const icon: Icon = {
        id: generateIconId("terrastruct", name),
        name: metadata.suggestedName || name,
        keywords: metadata.keywords,
        category: metadata.category,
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
