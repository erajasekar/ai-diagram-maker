/**
 * Configuration loader with environment variables
 * Centralizes access to application configuration
 */

import { StorageSource } from "../types/icon";

interface Config {
  apiKey: string;
  nodeEnv: string;
  port: number;
  terrastructIconsUrl: string;
  claudeApiKey?: string;
  anthropicApiKey?: string;
  openaiApiKey?: string;
  /**
   * Priority order for searching across storage sources
   * When no source is specified in search request, sources are searched in this order
   * Returns results from the first source that has matches
   */
  searchSourcePriority: StorageSource[];
}

/**
 * Load and validate configuration from environment variables
 * @throws {Error} if required environment variables are missing
 */
export function loadConfig(): Config {
  const apiKey = process.env.API_KEY;
  const nodeEnv = process.env.NODE_ENV || "development";
  const port = parseInt(process.env.PORT || "3000", 10);
  const terrastructIconsUrl = process.env.TERRASTRUCT_ICONS_URL || "https://icons.terrastruct.com";
  const claudeApiKey = process.env.CLAUDE_API_KEY;
  const anthropicApiKey = process.env.ANTHROPIC_API_KEY;
  const openaiApiKey = process.env.OPENAI_API_KEY;

  // Default search source priority: local -> terrastruct
  // Search local first (highest priority), if no results, try terrastruct
  const searchSourcePriority: StorageSource[] = [];

  // Validate required variables
  if (!apiKey && nodeEnv !== "test") {
    throw new Error("API_KEY environment variable is required");
  }

  return {
    apiKey: apiKey || "test-key",
    nodeEnv,
    port,
    terrastructIconsUrl,
    claudeApiKey,
    anthropicApiKey,
    openaiApiKey,
    searchSourcePriority,
  };
}

/**
 * Get configuration singleton
 * Lazy-loaded and cached for performance
 */
let configCache: Config | null = null;

export function getConfig(): Config {
  if (!configCache) {
    configCache = loadConfig();
  }
  return configCache;
}

/**
 * Reset configuration cache (useful for testing)
 */
export function resetConfig(): void {
  configCache = null;
}
