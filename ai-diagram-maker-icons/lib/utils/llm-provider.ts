/**
 * LLM Provider Detection and Initialization
 * Detects which LLM provider to use based on environment variables
 */

import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { getConfig } from "../config";

export type LLMProvider = "anthropic" | "openai";

export interface LLMProviderInfo {
  provider: LLMProvider;
  model: any; // Vercel AI SDK model instance
  name: string; // Human-readable provider name
}

/**
 * Detect and initialize LLM provider based on environment variables
 * Detection logic:
 * - If ANTHROPIC_API_KEY exists → use Anthropic Claude (sonnet-3.5)
 * - Else if OPENAI_API_KEY exists → use OpenAI (gpt-4o-mini)
 * - Else throw error
 * 
 * @returns LLMProviderInfo with provider type and model instance
 * @throws Error if no valid API key is configured
 */
export function getLLMProvider(): LLMProviderInfo {
  const config = getConfig();

  // Check for Anthropic API key first (priority)
  if (config.anthropicApiKey) {
    console.log("RAJA [LLMProvider] Using Anthropic Claude (sonnet-3.5)");
    return {
      provider: "anthropic",
      model: anthropic("claude-3-5-sonnet-20241022"),
      name: "Anthropic Claude 3.5 Sonnet",
    };
  }

  // Check for OpenAI API key
  if (config.openaiApiKey) {
    console.log("RAJA [LLMProvider] Using OpenAI (gpt-4o-mini)");
    return {
      provider: "openai",
      model: openai("gpt-4o-mini"),
      name: "OpenAI GPT-4o Mini",
    };
  }

  // No valid API key found
  throw new Error(
    "No LLM API key configured. Please set either ANTHROPIC_API_KEY or OPENAI_API_KEY environment variable."
  );
}
