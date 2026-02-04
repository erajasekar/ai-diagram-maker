#!/usr/bin/env tsx

/**
 * Test script for LLM metadata generation
 * Tests AI metadata generation with sample icons (OpenAI or Anthropic by API key).
 *
 * Usage:
 *   OPENAI_API_KEY="your-key" npm run test:llm   # use GPT-4o mini
 *   ANTHROPIC_API_KEY="your-key" npm run test:llm   # use Claude 3.5 Haiku
 */

import { generateMetadataWithAI } from "./lib/generate-metadata";

// Test cases with different icon types
const testCases = [
  {
    name: "PostgreSQL",
    context: {
      url: "https://icons.terrastruct.com/dev/postgresql.svg",
      source: "terrastruct" as const,
      existingCategory: "database",
    },
  },
  {
    name: "AWS Lambda",
    context: {
      url: "https://icons.terrastruct.com/aws/Compute/AWS-Lambda.svg",
      source: "terrastruct" as const,
      existingCategory: "cloud",
    },
  },
  {
    name: "Kubernetes",
    context: {
      url: "https://icons.terrastruct.com/dev/kubernetes.svg",
      source: "terrastruct" as const,
      existingCategory: "development",
    },
  },
  {
    name: "arrow-right",
    context: {
      url: "https://icons.terrastruct.com/arrows/arrow-right.svg",
      source: "terrastruct" as const,
      existingCategory: "arrows",
    },
  },
  {
    name: "User Profile",
    context: {
      url: "/icons/custom/user-profile.svg",
      source: "custom" as const,
    },
  },
];

async function runTests() {
  console.log("🧪 Testing LLM Metadata Generation\n");
  console.log("=" .repeat(60));

  // Provider chosen by which API key is set (OPENAI_API_KEY → OpenAI, else Anthropic)
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() || process.env.CLAUDE_API_KEY?.trim();
  const provider = openaiKey ? "OpenAI (gpt-4o-mini)" : anthropicKey ? "Anthropic (claude-3-5-haiku)" : null;
  console.log(`Provider: ${provider ?? "None (fallback)"}`);
  console.log("=" .repeat(60) + "\n");

  let successCount = 0;
  let fallbackCount = 0;

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    console.log(`\nTest ${i + 1}/${testCases.length}: ${testCase.name}`);
    console.log("-".repeat(60));

    try {
      const startTime = Date.now();
      const result = await generateMetadataWithAI(testCase.name, testCase.context);
      const duration = Date.now() - startTime;

      console.log(`✓ Success (${duration}ms)`);
      console.log(`  Name: ${result.suggestedName}`);
      console.log(`  Keywords (${result.keywords.length}):`);
      
      // Display keywords in a formatted way
      const keywordLines: string[] = [];
      let currentLine = "    ";
      
      result.keywords.forEach((keyword, idx) => {
        const formattedKeyword = `"${keyword}"${idx < result.keywords.length - 1 ? ", " : ""}`;
        
        if (currentLine.length + formattedKeyword.length > 75) {
          keywordLines.push(currentLine);
          currentLine = "    " + formattedKeyword;
        } else {
          currentLine += formattedKeyword;
        }
      });
      
      if (currentLine.length > 4) {
        keywordLines.push(currentLine);
      }
      
      keywordLines.forEach(line => console.log(line));
      console.log(`  Category (inferred): ${result.category}`);

      // Detect if fallback was used (heuristic: < 5 keywords usually means fallback)
      if (result.keywords.length < 5 && provider) {
        console.log("  ⚠️  Possibly using fallback (low keyword count)");
        fallbackCount++;
      } else {
        successCount++;
      }

    } catch (error) {
      console.log(`✗ Failed: ${error}`);
      fallbackCount++;
    }
  }

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("Test Summary");
  console.log("=".repeat(60));
  console.log(`Total Tests: ${testCases.length}`);
  console.log(`Successful: ${successCount}`);
  console.log(`Fallback/Failed: ${fallbackCount}`);

  if (!provider) {
    console.log("\n💡 Tip: Set an API key to test AI generation:");
    console.log("   export OPENAI_API_KEY=\"your-key\"   # use GPT-4o mini");
    console.log("   export ANTHROPIC_API_KEY=\"your-key\"   # use Claude 3.5 Haiku");
  }

  console.log("\n✅ Test complete!\n");
}

// Run tests
runTests().catch((error) => {
  console.error("\n❌ Test failed:", error);
  process.exit(1);
});
