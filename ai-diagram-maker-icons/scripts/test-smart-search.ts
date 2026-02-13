/**
 * Test script for Batch Smart Icon Search API
 * Run with: tsx scripts/test-smart-search.ts
 */

import { batchSmartIconSearch } from "../lib/services/smart-icon-search";

async function testBatchSmartSearch() {
  console.log("🧪 Testing Batch Smart Icon Search Implementation\n");

  // Test 1: Basic batch search without context
  console.log("Test 1: Basic batch search (no context)");
  try {
    const result1 = await batchSmartIconSearch({
      nodes: [
        { id: "db1", label: "database" },
        { id: "api1", label: "API Gateway" },
      ],
      topK: 10,
    });
    console.log(`✅ Success: ${result1.metadata.successCount}/${result1.metadata.totalNodes} nodes in ${result1.metadata.executionTimeMs}ms`);
    Object.entries(result1.results).forEach(([nodeId, iconResult]) => {
      console.log(`   ${nodeId}: ${iconResult.iconName}`);
    });
    if (result1.metadata.llmProvider) {
      console.log(`   LLM Used: ${result1.metadata.llmProvider}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 2: Batch search with diagram context
  console.log("Test 2: Batch search with AWS diagram context");
  try {
    const result2 = await batchSmartIconSearch({
      nodes: [
        { id: "db1", label: "database", context: { role: "primary" } },
        { id: "db2", label: "database", context: { role: "replica" } },
        { id: "cache", label: "cache" },
      ],
      diagramContext: {
        title: "AWS Cloud Architecture",
        platform: "aws",
        environment: "production",
      },
      topK: 10,
    });
    console.log(`✅ Success: ${result2.metadata.successCount}/${result2.metadata.totalNodes} nodes in ${result2.metadata.executionTimeMs}ms`);
    Object.entries(result2.results).forEach(([nodeId, iconResult]) => {
      console.log(`   ${nodeId}: ${iconResult.iconName}`);
    });
    if (result2.metadata.llmProvider) {
      console.log(`   LLM Used: ${result2.metadata.llmProvider}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 3: Batch search with node-specific context
  console.log("Test 3: Batch search with node-specific context");
  try {
    const result3 = await batchSmartIconSearch({
      nodes: [
        { 
          id: "storage1", 
          label: "object storage",
          context: { 
            encryption: true,
            region: "us-east-1",
          }
        },
        { 
          id: "api1", 
          label: "API Gateway",
          context: {
            port: 8080,
            protocol: "https",
          }
        },
        { 
          id: "queue1", 
          label: "message queue" 
        },
      ],
      diagramContext: {
        title: "E-commerce Backend Architecture",
        type: "microservices",
        platform: "aws",
      },
      topK: 15,
    });
    console.log(`✅ Success: ${result3.metadata.successCount}/${result3.metadata.totalNodes} nodes in ${result3.metadata.executionTimeMs}ms`);
    Object.entries(result3.results).forEach(([nodeId, iconResult]) => {
      console.log(`   ${nodeId}: ${iconResult.iconName}`);
    });
    if (result3.failedNodes) {
      console.log(`   Failed nodes: ${result3.failedNodes.map(n => n.nodeId).join(", ")}`);
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 4: Batch search with category filter
  console.log("Test 4: Batch search with category filter");
  try {
    const result4 = await batchSmartIconSearch({
      nodes: [
        { id: "compute1", label: "compute" },
        { id: "lambda1", label: "serverless" },
        { id: "ec2", label: "server" },
      ],
      diagramContext: {
        title: "AWS Microservices",
        platform: "aws",
      },
      category: "aws",
      topK: 10,
    });
    console.log(`✅ Success: ${result4.metadata.successCount}/${result4.metadata.totalNodes} nodes in ${result4.metadata.executionTimeMs}ms`);
    Object.entries(result4.results).forEach(([nodeId, iconResult]) => {
      console.log(`   ${nodeId}: ${iconResult.iconName}`);
    });
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  // Test 5: Batch with some non-existent terms
  console.log("Test 5: Batch with partial failures");
  try {
    const result5 = await batchSmartIconSearch({
      nodes: [
        { id: "db1", label: "database" },
        { id: "unknown", label: "xyzabc123nonexistent" },
        { id: "cache1", label: "cache" },
      ],
      topK: 10,
    });
    console.log(`✅ Success: ${result5.metadata.successCount}/${result5.metadata.totalNodes} nodes in ${result5.metadata.executionTimeMs}ms`);
    Object.entries(result5.results).forEach(([nodeId, iconResult]) => {
      console.log(`   ${nodeId}: ${iconResult.iconName}`);
    });
    if (result5.failedNodes && result5.failedNodes.length > 0) {
      console.log(`   Failed nodes:`);
      result5.failedNodes.forEach(failed => {
        console.log(`     - ${failed.nodeId} (${failed.nodeLabel}): ${failed.reason}`);
      });
    }
  } catch (error) {
    console.error(`❌ Failed:`, (error as Error).message);
  }
  console.log();

  console.log("✨ Batch smart search tests completed!");
}

// Run tests
testBatchSmartSearch().catch(console.error);
