/**
 * AI metadata generation using Vercel AI SDK
 * Generates keywords for icons based on their names using structured output
 * Provider is chosen by which API key is set: OPENAI_API_KEY → OpenAI (gpt-4o-mini), else Anthropic (claude-3-5-haiku).
 */

import { generateObject } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import {
  METADATA_GENERATION_SYSTEM_PROMPT,
  buildMetadataGenerationPrompt,
} from "./prompts";

// Zod schema for structured output
const KeywordGenerationSchema = z.object({
  keywords: z
    .array(z.string().min(2).max(30))
    .min(3)
    .max(6)
    .describe("3-6 searchable keywords for finding this icon"),
  suggestedName: z
    .string()
    .describe("Clean, human-readable name for the icon"),
});

interface MetadataGenerationResult {
  keywords: string[];
  category: string;
  suggestedName?: string;
}

type LLMProvider = "openai" | "anthropic";

const DEFAULT_MODEL: Record<LLMProvider, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-haiku-4-5-20251001",
};

/**
 * Choose provider by which API key is set.
 * OPENAI_API_KEY → OpenAI; ANTHROPIC_API_KEY or CLAUDE_API_KEY → Anthropic.
 * OpenAI takes precedence if multiple are set.
 */
function getProvider(): LLMProvider | null {
  if (process.env.OPENAI_API_KEY?.trim()) return "openai";
  if (
    process.env.ANTHROPIC_API_KEY?.trim() ||
    process.env.CLAUDE_API_KEY?.trim()
  )
    return "anthropic";
  return null;
}

function getModel(provider: LLMProvider): string {
  return (
    process.env.METADATA_LLM_MODEL?.trim() || DEFAULT_MODEL[provider]
  );
}

/**
 * Generate metadata for an icon using Vercel AI SDK with structured output
 * @param iconName - Name or filename of the icon
 * @param context - Optional context for better metadata generation
 * @returns Generated keywords and suggested name
 */
export async function generateMetadataWithAI(
  iconName: string,
  context?: {
    url?: string;
    source?: string;
    existingCategory?: string;
  }
): Promise<MetadataGenerationResult> {
  const provider = getProvider();
  if (!provider) {
    console.warn(
      "RAJA: No OPENAI_API_KEY, ANTHROPIC_API_KEY or CLAUDE_API_KEY found, using fallback metadata generation"
    );
    return generateMetadataFallback(iconName);
  }

  const model = getModel(provider);
  const modelInstance =
    provider === "openai" ? openai(model) : anthropic(model);

  try {
    // Build the prompt with context
    const userPrompt = buildMetadataGenerationPrompt(iconName, context);

    const result = await generateObject({
      model: modelInstance,
      schema: KeywordGenerationSchema,
      system: METADATA_GENERATION_SYSTEM_PROMPT,
      prompt: userPrompt,
      temperature: 0.3,
    });

    // Normalize keywords
    const normalizedKeywords = result.object.keywords
      .map((k) => k.toLowerCase().trim())
      .filter(Boolean)
      .filter((k) => k.length >= 2 && k.length <= 30);

    // Determine category from keywords using existing fallback logic
    const category = determineCategory(normalizedKeywords);

    return {
      keywords: normalizedKeywords,
      category,
      suggestedName: result.object.suggestedName || iconName,
    };
  } catch (error) {
    console.error(`RAJA: Failed to generate AI metadata for ${iconName}:`, error);
    return generateMetadataFallback(iconName);
  }
}

/**
 * Fallback heuristic metadata generation
 * Used when Claude API is not available
 */
function generateMetadataFallback(iconName: string): MetadataGenerationResult {
  // Clean icon name (remove file extension, special chars)
  const cleanName = iconName
    .replace(/\.(svg|png|jpg|jpeg)$/i, "")
    .replace(/[-_]/g, " ")
    .trim();

  // Extract base keywords from name
  const nameTokens = cleanName
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .filter((t) => t.length <= 30);

  // Add common synonyms based on keywords
  const keywords = new Set(nameTokens);

  // Add synonyms
  if (nameTokens.some((t) => ["db", "database"].includes(t))) {
    keywords.add("database");
    keywords.add("db");
    keywords.add("storage");
    keywords.add("data");
  }

  if (nameTokens.some((t) => ["server", "compute"].includes(t))) {
    keywords.add("server");
    keywords.add("compute");
    keywords.add("instance");
  }

  if (nameTokens.some((t) => ["cloud", "aws", "azure", "gcp"].includes(t))) {
    keywords.add("cloud");
    keywords.add("hosting");
  }

  if (nameTokens.some((t) => ["user", "account", "profile"].includes(t))) {
    keywords.add("user");
    keywords.add("account");
    keywords.add("profile");
  }

  // Determine category based on keywords
  const category = determineCategory(Array.from(keywords));

  const normalizedKeywords = Array.from(keywords)
    .map((k) => k.trim())
    .filter(Boolean)
    .filter((k) => k.length >= 2)
    .filter((k) => k.length <= 30)
    .slice(0, 15); // Limit to 15 keywords

  if (normalizedKeywords.length === 0) {
    normalizedKeywords.push("icon");
  }

  return {
    keywords: normalizedKeywords,
    category,
    suggestedName: cleanName,
  };
}

/**
 * Determine icon category based on keywords
 */
function determineCategory(keywords: string[]): string {
  const keywordSet = new Set(keywords.map((k) => k.toLowerCase()));

  // Category detection rules
  if (
    keywordSet.has("database") ||
    keywordSet.has("db") ||
    keywordSet.has("sql") ||
    keywordSet.has("nosql")
  ) {
    return "database";
  }

  if (
    keywordSet.has("server") ||
    keywordSet.has("compute") ||
    keywordSet.has("instance") ||
    keywordSet.has("vm")
  ) {
    return "server";
  }

  if (
    keywordSet.has("cloud") ||
    keywordSet.has("aws") ||
    keywordSet.has("azure") ||
    keywordSet.has("gcp")
  ) {
    return "cloud";
  }

  if (
    keywordSet.has("user") ||
    keywordSet.has("account") ||
    keywordSet.has("profile") ||
    keywordSet.has("person")
  ) {
    return "user";
  }

  if (
    keywordSet.has("network") ||
    keywordSet.has("internet") ||
    keywordSet.has("connection") ||
    keywordSet.has("router")
  ) {
    return "network";
  }

  if (
    keywordSet.has("business") ||
    keywordSet.has("company") ||
    keywordSet.has("enterprise") ||
    keywordSet.has("organization")
  ) {
    return "business";
  }

  if (
    keywordSet.has("code") ||
    keywordSet.has("dev") ||
    keywordSet.has("development") ||
    keywordSet.has("programming")
  ) {
    return "development";
  }

  // Default category
  return "other";
}
