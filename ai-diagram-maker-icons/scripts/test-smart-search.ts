/**
 * Test script for Smart Icon Search API
 * Run with: tsx scripts/test-smart-search.ts
 */

import { smartIconSearch } from "../lib/services/smart-icon-search";

async function testSmartSearch() {
  console.log("🧪 Testing Smart Icon Search Implementation\n");

  // Test 1: Basic search without context
  console.log("Test 1: Basic search (no context)");
  try {
    const result1 = await smartIconSearch({
      query: "database",
      topK: 10,
    });
    console.log(`✅ Success: Found ${result1.total} result(s) in ${result1.took}ms`);
    if (result1.icons.length > 0) {
      console.log(`   Selected: ${result1.icons[0].name} (${result1.icons[0].id})`);
    }
    if (result1.llmProvider) {
      console.log(`   LLM Used: ${result1.llmProvider}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 2: Search with AWS context
  console.log("Test 2: Search with AWS context");
  try {
    const result2 = await smartIconSearch({
      query: "database",
      context: {
        diagramTitle: "AWS Cloud Architecture",
        platform: "aws",
        parentNode: "VPC",
      },
      topK: 10,
    });
    console.log(`✅ Success: Found ${result2.total} result(s) in ${result2.took}ms`);
    if (result2.icons.length > 0) {
      console.log(`   Selected: ${result2.icons[0].name} (${result2.icons[0].id})`);
      console.log(`   Category: ${result2.icons[0].category}`);
    }
    if (result2.llmProvider) {
      console.log(`   LLM Used: ${result2.llmProvider}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 3: Search with rich context
  console.log("Test 3: Search with rich context");
  try {
    const result3 = await smartIconSearch({
      query: "storage",
      context: {
        diagramTitle: "E-commerce Backend Architecture",
        parentNode: "User Service",
        description: "Store user profile images and documents",
        nodeType: "object-storage",
        platform: "aws",
        environment: "production",
      },
      topK: 15,
    });
    console.log(`✅ Success: Found ${result3.total} result(s) in ${result3.took}ms`);
    if (result3.icons.length > 0) {
      console.log(`   Selected: ${result3.icons[0].name} (${result3.icons[0].id})`);
      console.log(`   Keywords: ${result3.icons[0].keywords.slice(0, 5).join(", ")}`);
    }
    if (result3.llmProvider) {
      console.log(`   LLM Used: ${result3.llmProvider}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 4: Search with category filter
  console.log("Test 4: Search with category filter");
  try {
    const result4 = await smartIconSearch({
      query: "compute",
      category: "aws",
      context: {
        diagramTitle: "AWS Microservices",
        nodeType: "serverless",
      },
      topK: 10,
    });
    console.log(`✅ Success: Found ${result4.total} result(s) in ${result4.took}ms`);
    if (result4.icons.length > 0) {
      console.log(`   Selected: ${result4.icons[0].name} (${result4.icons[0].id})`);
    }
    if (result4.llmProvider) {
      console.log(`   LLM Used: ${result4.llmProvider}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 5: Search for non-existent term
  console.log("Test 5: Search for non-existent term");
  try {
    const result5 = await smartIconSearch({
      query: "xyzabc123nonexistent",
      topK: 10,
    });
    console.log(`✅ Success: Found ${result5.total} result(s) in ${result5.took}ms`);
    if (result5.total === 0) {
      console.log(`   (Empty result as expected)`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 6: Custom context fields
  console.log("Test 6: Custom context fields");
  try {
    const result6 = await smartIconSearch({
      query: "api",
      context: {
        diagramType: "microservices",
        layer: "gateway",
        protocol: "rest",
        authentication: "oauth2",
        customField: "any value",
      },
      topK: 10,
    });
    console.log(`✅ Success: Found ${result6.total} result(s) in ${result6.took}ms`);
    if (result6.icons.length > 0) {
      console.log(`   Selected: ${result6.icons[0].name} (${result6.icons[0].id})`);
    }
    if (result6.llmProvider) {
      console.log(`   LLM Used: ${result6.llmProvider}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  console.log("✨ Smart search tests completed!");
}

// Run tests
testSmartSearch().catch(console.error);
