#!/usr/bin/env tsx

/**
 * Test script to demonstrate category/subcategory extraction
 * Shows how URLs are automatically mapped without manual intervention
 */

import { extractCategoriesFromUrl } from "@/lib/utils/category-extractor";

const testUrls = [
  // AWS examples
  "https://icons.terrastruct.com/aws%2FAnalytics%2FAmazon-Athena.svg",
  "https://icons.terrastruct.com/aws%2FCompute%2FAmazon-EC2.svg",
  "https://icons.terrastruct.com/aws%2FDatabase%2FAmazon-RDS.svg",
  "https://icons.terrastruct.com/aws%2FStorage%2FAmazon-S3.svg",
  "https://icons.terrastruct.com/aws%2FSecurity%2C%20Identity%2C%20%26%20Compliance%2FAWS-IAM.svg",
  
  // Azure examples
  "https://icons.terrastruct.com/azure%2FAI%20and%20ML%20Service%20Color%2FAzure-Machine-Learning.svg",
  "https://icons.terrastruct.com/azure%2FCompute%20Service%20Color%2FAzure-VM.svg",
  "https://icons.terrastruct.com/azure%2FDatabases%20Service%20Color%2FAzure-SQL.svg",
  
  // GCP examples
  "https://icons.terrastruct.com/gcp%2FCompute%2FCompute-Engine.svg",
  
  // Dev tools (single level)
  "https://icons.terrastruct.com/dev%2Fdocker.svg",
  "https://icons.terrastruct.com/dev%2Fjavascript.svg",
  "https://icons.terrastruct.com/dev%2Fpython.svg",
  "https://icons.terrastruct.com/dev%2Fpostgresql.svg",
  
  // Other categories
  "https://icons.terrastruct.com/arrows%2Fcurved-arrow.svg",
  "https://icons.terrastruct.com/essentials%2F117-database.svg",
  "https://icons.terrastruct.com/tech%2Fserver.svg",
  "https://icons.terrastruct.com/infra%2F022-hosting.svg",
];

console.log("🧪 Category/Subcategory Extraction Test\n");
console.log("Testing URL-based extraction with zero manual mapping...\n");

testUrls.forEach((url) => {
  const result = extractCategoriesFromUrl(url);
  
  // Extract just the filename for display
  const filename = decodeURIComponent(url.split("/").pop() || "");
  
  console.log(`📄 ${filename}`);
  console.log(`   URL: ${url}`);
  console.log(`   ✓ category: "${result.category}"`);
  console.log(`   ✓ subcategory: "${result.subcategory}"`);
  console.log();
});

console.log("✅ All extractions completed!");
console.log("\n💡 Key benefits:");
console.log("   • No manual mapping required");
console.log("   • Natural categorization from URL structure");
console.log("   • Automatic normalization (lowercase, hyphens)");
console.log("   • Works with any icon source that has URL structure");
