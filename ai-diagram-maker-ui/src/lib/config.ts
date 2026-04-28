/**
 * Centralized Configuration System
 * 
 * This module provides a single source of truth for all environment variables
 * and application configuration. It includes validation, type safety, and
 * proper error handling for missing required variables.
 * 
 * Features:
 * - Lazy loading to prevent premature validation
 * - Singleton pattern ensures config is loaded only once
 * - Graceful handling of missing environment variables during build/compile time
 */

// Environment variable schema with validation
interface EnvironmentConfig {
  // Node.js Environment
  NODE_ENV: 'development' | 'production' | 'test';

  // Supabase Configuration
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;

  // AI Provider Configuration
  AI_PROVIDER: 'anthropic' | 'openai';
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_MODEL: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL: string;
  OPENAI_MODEL_PRICING_JSON?: string;
  CHAT_MODEL_OPTIONS_JSON?: string;
  AI_TEMPERATURE: number;

  // Feature Flags
  ENABLE_MOCK_RESPONSES: boolean;
  LLM_CACHING_ENABLED: boolean;
  DEFAULT_COLOR_THEME: string;

  // Database Configuration
  DATABASE_URL?: string;
  USE_PRISMA_ACCELERATE: boolean;

  // D2 Configuration
  NEXT_PUBLIC_D2_LAYOUT: 'dagre' | 'elk';
  D2_LAYOUT: 'dagre' | 'elk';
  D2_DARK_THEME_ID: number;
  D2_API_MCP_SERVER_URL: string;

  // Application Configuration
  NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY: number;

  // LemonSqueezy Configuration
  LEMONSQUEEZY_API_KEY?: string;
  LEMONSQUEEZY_WEBHOOK_SECRET?: string;

  // Pricing and Subscription Management
  NEXT_PUBLIC_PRICING_PAGE_URL: string;

  // Analytics Configuration
  NEXT_PUBLIC_GTM_ID?: string;
  NEXT_PUBLIC_POSTHOG_KEY?: string;
  NEXT_PUBLIC_POSTHOG_HOST?: string;
  /** When true, PostHog initializes under `next dev` if key and host are set (opt-in; default off). */
  NEXT_PUBLIC_POSTHOG_ENABLE_IN_DEV: boolean;

  // Loops Configuration
  LOOPS_API_KEY?: string;

  // Rate Limiting Configuration
  MAX_REQUESTS_PER_DAY_PER_FINGERPRINT: number;
  CACHE_PROVIDER: 'redis' | 'memory';

  // Redis Configuration (for production rate limiting)
  REDIS_URL?: string;
  REDIS_TOKEN?: string;

  // Code2Prompt Configuration
  CODE2PROMPT_SERVER_URL?: string;
  CODE2PROMPT_SERVER_API_KEY?: string;

  // Icon Search Configuration (base URL only; path /api/v1/icons/search is appended in code)
  ICON_SEARCH_SERVER_URL: string;
  ICON_SEARCH_API_KEY?: string;
  NEXT_PUBLIC_ICON_SEARCH_SERVER_URL?: string;

  // PNG Export via headless browser (server-side SVG-to-PNG)
  BROWSERLESS_URL?: string;

  // Image storage for published diagram PNGs (server-side only)
  IMAGE_STORAGE_PROVIDER: 'local' | 'vercel-blob' | 'cloudflare-r2';
}

// Configuration validation errors
class ConfigValidationError extends Error {
  constructor(message: string) {
    super(`Configuration Error: ${message}`);
    this.name = 'ConfigValidationError';
  }
}

interface ConfigModelPricing {
  baseInputTokens: number;
  outputTokens: number;
  cacheWrites5m?: number;
  cacheWrites1h?: number;
  cacheHits?: number;
}

interface ChatModelOption {
  id: string;
  provider: 'anthropic' | 'openai';
  model: string;
  label: string;
  enabled?: boolean;
}

// Helper function to parse boolean environment variables
function parseBoolean(value: string | undefined, defaultValue: boolean = false): boolean {
  if (value === undefined) return defaultValue;
  return value.toLowerCase() === 'true';
}

// Helper function to validate required environment variables with context
function requireEnvVar(key: string, value: string | undefined, context?: string): string {
  if (!value) {
    const contextMsg = context ? ` (${context})` : '';
    throw new ConfigValidationError(`Required environment variable ${key} is not set${contextMsg}`);
  }
  return value;
}

// Helper function to validate enum values
function validateEnum<T extends string>(
  key: string,
  value: string | undefined,
  validValues: readonly T[],
  defaultValue: T
): T {
  if (!value) return defaultValue;
  if (!validValues.includes(value as T)) {
    throw new ConfigValidationError(
      `Invalid value for ${key}: ${value}. Must be one of: ${validValues.join(', ')}`
    );
  }
  return value as T;
}

function parseOpenAIModelPricing(value: string | undefined): Record<string, ConfigModelPricing> {
  if (!value?.trim()) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new ConfigValidationError('OPENAI_MODEL_PRICING_JSON must be a JSON object');
    }
    const out: Record<string, ConfigModelPricing> = {};
    for (const [modelId, rawPricing] of Object.entries(parsed)) {
      if (!rawPricing || typeof rawPricing !== 'object' || Array.isArray(rawPricing)) {
        continue;
      }
      const candidate = rawPricing as Partial<ConfigModelPricing>;
      if (typeof candidate.baseInputTokens !== 'number' || typeof candidate.outputTokens !== 'number') {
        continue;
      }
      out[modelId.toLowerCase()] = {
        baseInputTokens: candidate.baseInputTokens,
        outputTokens: candidate.outputTokens,
        cacheWrites5m: candidate.cacheWrites5m,
        cacheWrites1h: candidate.cacheWrites1h,
        cacheHits: candidate.cacheHits,
      };
    }
    return out;
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      throw error;
    }
    throw new ConfigValidationError(`OPENAI_MODEL_PRICING_JSON is invalid JSON: ${String(error)}`);
  }
}

function parseChatModelOptions(value: string | undefined): ChatModelOption[] {
  if (!value?.trim()) {
    return [
      { id: 'claude-sonnet-4.6', provider: 'anthropic', model: 'claude-sonnet-4.6', label: 'Claude Sonnet 4.6', enabled: true },
      { id: 'claude-haiku-4.5', provider: 'anthropic', model: 'claude-haiku-4.5', label: 'Claude Haiku 4.5', enabled: true },
      { id: 'gpt-5.1-mini', provider: 'openai', model: 'gpt-5.1-mini', label: 'GPT 5.1 Mini', enabled: true },
      { id: 'gpt-5.1', provider: 'openai', model: 'gpt-5.1', label: 'GPT 5.1', enabled: true },
    ];
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      throw new ConfigValidationError('CHAT_MODEL_OPTIONS_JSON must be a JSON array');
    }
    return parsed
      .filter((item): item is ChatModelOption =>
        Boolean(
          item &&
          typeof item === 'object' &&
          typeof (item as ChatModelOption).id === 'string' &&
          ((item as ChatModelOption).provider === 'anthropic' || (item as ChatModelOption).provider === 'openai') &&
          typeof (item as ChatModelOption).model === 'string' &&
          typeof (item as ChatModelOption).label === 'string'
        )
      )
      .map((item) => ({ ...item, enabled: item.enabled !== false }));
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      throw error;
    }
    throw new ConfigValidationError(`CHAT_MODEL_OPTIONS_JSON is invalid JSON: ${String(error)}`);
  }
}

// Check if we're in a build/compile context where env vars might not be available
function isBuildTime(): boolean {
  // Browser environment is never build time
  if (typeof window !== 'undefined') {
    return false;
  }

  // Simple server-side check - if NODE_ENV is undefined, we're likely in build time
  return process.env.NODE_ENV === undefined;
}

// Load and validate configuration with build-time safety
function loadConfig(): EnvironmentConfig {
  // During build time, provide safe defaults to prevent validation errors
  if (isBuildTime()) {
    return {
      NODE_ENV: 'development',
      NEXT_PUBLIC_SUPABASE_URL: 'https://placeholder.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'placeholder-key',
      AI_PROVIDER: 'anthropic',
      ANTHROPIC_API_KEY: undefined,
      ANTHROPIC_MODEL: 'claude-3-5-sonnet-20241022',
      OPENAI_API_KEY: undefined,
      OPENAI_MODEL: 'gpt-4o-mini',
      OPENAI_MODEL_PRICING_JSON: undefined,
      CHAT_MODEL_OPTIONS_JSON: undefined,
      AI_TEMPERATURE: 0.0,
      ENABLE_MOCK_RESPONSES: false,
      LLM_CACHING_ENABLED: false,
      DEFAULT_COLOR_THEME: 'midnight-code',
      DATABASE_URL: undefined,
      USE_PRISMA_ACCELERATE: false,
      NEXT_PUBLIC_D2_LAYOUT: 'dagre',
      D2_LAYOUT: 'dagre',
      D2_DARK_THEME_ID: 200,
      D2_API_MCP_SERVER_URL: 'https://d2mcp-production.up.railway.app/mcp',
      NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY: 3,

      // LemonSqueezy (build-time placeholders)
      LEMONSQUEEZY_API_KEY: undefined,
      LEMONSQUEEZY_WEBHOOK_SECRET: undefined,

      // Pricing and Subscription Management (build-time placeholders)
      NEXT_PUBLIC_PRICING_PAGE_URL: 'https://placeholder-pricing.com',

      // Analytics (build-time placeholders)
      NEXT_PUBLIC_GTM_ID: undefined,
      NEXT_PUBLIC_POSTHOG_KEY: undefined,
      NEXT_PUBLIC_POSTHOG_HOST: undefined,
      NEXT_PUBLIC_POSTHOG_ENABLE_IN_DEV: false,

      // Loops (build-time placeholders)
      LOOPS_API_KEY: undefined,

      // Rate Limiting (build-time placeholders)
      MAX_REQUESTS_PER_DAY_PER_FINGERPRINT: 10,
      CACHE_PROVIDER: 'memory',

      // Redis (build-time placeholders)
      REDIS_URL: undefined,
      REDIS_TOKEN: undefined,

      // Code2Prompt (build-time placeholders)
      CODE2PROMPT_SERVER_URL: undefined,
      CODE2PROMPT_SERVER_API_KEY: undefined,

      // Icon Search (build-time placeholders; base URL only, path /api/v1/icons/search is appended in code)
      ICON_SEARCH_SERVER_URL: 'http://localhost:3000',
      ICON_SEARCH_API_KEY: undefined,
      NEXT_PUBLIC_ICON_SEARCH_SERVER_URL: undefined,

      BROWSERLESS_URL: undefined,

      IMAGE_STORAGE_PROVIDER: 'local',
    };
  }

  const nodeEnv = validateEnum(
    'NODE_ENV',
    process.env.NODE_ENV,
    ['development', 'production', 'test'] as const,
    'development'
  );

  const aiProvider = validateEnum(
    'AI_PROVIDER',
    process.env.AI_PROVIDER,
    ['anthropic', 'openai'] as const,
    'anthropic'
  );

  // Note: API key validation is deferred to when AI services are actually used
  // This prevents configuration errors when only accessing non-AI parts of the config

  return {
    NODE_ENV: nodeEnv,

    // Supabase (required for app functionality)
    NEXT_PUBLIC_SUPABASE_URL: requireEnvVar('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL, 'required for database connection'),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: requireEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, 'required for database authentication'),

    // AI Configuration
    AI_PROVIDER: aiProvider,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL || 'claude-3-5-sonnet-20241022',
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    OPENAI_MODEL_PRICING_JSON: process.env.OPENAI_MODEL_PRICING_JSON,
    CHAT_MODEL_OPTIONS_JSON: process.env.CHAT_MODEL_OPTIONS_JSON,
    AI_TEMPERATURE: parseFloat(process.env.AI_TEMPERATURE || '0.0'),

    // Feature Flags
    ENABLE_MOCK_RESPONSES: parseBoolean(process.env.ENABLE_MOCK_RESPONSES),
    LLM_CACHING_ENABLED: parseBoolean(process.env.LLM_CACHING_ENABLED, false),
    DEFAULT_COLOR_THEME: process.env.DEFAULT_COLOR_THEME || 'midnight-code',

    // Database
    DATABASE_URL: process.env.DATABASE_URL,
    USE_PRISMA_ACCELERATE: (() => {
      // Explicitly check if USE_PRISMA_ACCELERATE is set
      if (process.env.USE_PRISMA_ACCELERATE !== undefined) {
        return parseBoolean(process.env.USE_PRISMA_ACCELERATE);
      }
      // Fallback: auto-detect from DATABASE_URL only if env var not set
      return process.env.DATABASE_URL?.startsWith('prisma://') ||
        process.env.DATABASE_URL?.startsWith('prisma+postgres://') ||
        false;
    })(),

    // D2 Configuration
    NEXT_PUBLIC_D2_LAYOUT: validateEnum('NEXT_PUBLIC_D2_LAYOUT', process.env.NEXT_PUBLIC_D2_LAYOUT, ['dagre', 'elk'] as const, 'dagre'),
    D2_LAYOUT: validateEnum('D2_LAYOUT', process.env.D2_LAYOUT, ['dagre', 'elk'] as const, 'dagre'),
    D2_DARK_THEME_ID: parseInt(process.env.D2_DARK_THEME_ID || '200'),
    D2_API_MCP_SERVER_URL: process.env.D2_API_MCP_SERVER_URL || 'https://d2mcp-production.up.railway.app/mcp',

    // Application Configuration
    NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY: parseInt(process.env.NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY || '3'),

    // LemonSqueezy Configuration
    LEMONSQUEEZY_API_KEY: process.env.LEMONSQUEEZY_API_KEY,
    LEMONSQUEEZY_WEBHOOK_SECRET: process.env.LEMONSQUEEZY_WEBHOOK_SECRET,

    // Pricing and Subscription Management
    NEXT_PUBLIC_PRICING_PAGE_URL: process.env.NEXT_PUBLIC_PRICING_PAGE_URL || '/pricing',

    // Analytics Configuration
    NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    NEXT_PUBLIC_POSTHOG_ENABLE_IN_DEV: parseBoolean(
      process.env.NEXT_PUBLIC_POSTHOG_ENABLE_IN_DEV,
      false,
    ),

    // Loops Configuration
    LOOPS_API_KEY: process.env.LOOPS_API_KEY,

    // Rate Limiting Configuration
    MAX_REQUESTS_PER_DAY_PER_FINGERPRINT: parseInt(process.env.MAX_REQUESTS_PER_DAY_PER_FINGERPRINT || '10'),
    CACHE_PROVIDER: validateEnum('CACHE_PROVIDER', process.env.CACHE_PROVIDER, ['redis', 'memory'] as const, 'memory'),

    // Redis Configuration
    // Support both Vercel KV variables and custom Redis variables
    REDIS_URL: process.env.KV_REST_API_URL || process.env.KV_URL || process.env.REDIS_URL,
    REDIS_TOKEN: process.env.KV_REST_API_TOKEN || process.env.REDIS_TOKEN,

    // Code2Prompt Configuration
    CODE2PROMPT_SERVER_URL: process.env.CODE2PROMPT_SERVER_URL,
    CODE2PROMPT_SERVER_API_KEY: process.env.CODE2PROMPT_SERVER_API_KEY,

    // Icon Search Configuration (base URL only; /api/v1/icons/search is appended in code)
    ICON_SEARCH_SERVER_URL: process.env.ICON_SEARCH_SERVER_URL || 'http://localhost:3000',
    ICON_SEARCH_API_KEY: process.env.ICON_SEARCH_API_KEY,
    NEXT_PUBLIC_ICON_SEARCH_SERVER_URL: process.env.NEXT_PUBLIC_ICON_SEARCH_SERVER_URL,

    BROWSERLESS_URL: process.env.BROWSERLESS_URL,

    IMAGE_STORAGE_PROVIDER: validateEnum(
      'IMAGE_STORAGE_PROVIDER',
      process.env.IMAGE_STORAGE_PROVIDER,
      ['local', 'vercel-blob', 'cloudflare-r2'] as const,
      'local'
    ),
  };
}

// Singleton configuration instance with proper state management
let configInstance: EnvironmentConfig | null = null;
let configLoadError: Error | null = null;
let isLoading = false;

/**
 * Get the application configuration
 * Loads and validates environment variables on first call
 * Uses singleton pattern to ensure config is loaded only once
 */
export function getConfig(): EnvironmentConfig {
  // If we already have a successful config, return it
  if (configInstance) {
    return configInstance;
  }

  // If we previously failed to load config, throw the cached error
  if (configLoadError) {
    throw configLoadError;
  }

  // Prevent concurrent loading attempts
  if (isLoading) {
    throw new ConfigValidationError('Configuration is currently being loaded. Please try again.');
  }

  try {
    isLoading = true;
    configInstance = loadConfig();
    return configInstance;
  } catch (error) {
    // Cache the error to avoid repeated validation attempts
    if (error instanceof ConfigValidationError) {
      configLoadError = error;
      console.error('❌ Configuration validation failed:', error.message);
    } else {
      configLoadError = new ConfigValidationError(`Failed to load configuration: ${error}`);
    }
    throw configLoadError;
  } finally {
    isLoading = false;
  }
}

/**
 * Reset configuration (useful for testing)
 */
export function resetConfig(): void {
  configInstance = null;
  configLoadError = null;
  isLoading = false;
}

/**
 * Check if configuration is loaded without triggering validation
 */
export function isConfigLoaded(): boolean {
  return configInstance !== null;
}

/**
 * Validate configuration without throwing errors
 * Returns validation result with any errors found
 */
export function validateConfig(): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  try {
    // Reset any cached errors for fresh validation
    configLoadError = null;

    loadConfig();
    return { isValid: true, errors: [] };
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      errors.push(error.message);
    } else {
      errors.push(`Unexpected error: ${error}`);
    }
    return { isValid: false, errors };
  } finally {
    // Don't cache validation errors from this function
    configLoadError = null;
  }
}

/**
 * Get raw configuration without validation
 * Useful for validation scripts that need to check config without triggering errors
 */
export function getRawConfig(): EnvironmentConfig {
  return getConfig();
}

/**
 * Safe configuration access with lazy loading
 * This class ensures configuration is only loaded when actually needed
 */
class ConfigProxy {
  // AI Configuration
  get ai() {
    const cfg = getConfig();

    // Validate API keys when AI config is accessed
    if (cfg.AI_PROVIDER === 'anthropic' && !cfg.ANTHROPIC_API_KEY) {
      throw new ConfigValidationError('ANTHROPIC_API_KEY is required when AI_PROVIDER is set to anthropic');
    }

    if (cfg.AI_PROVIDER === 'openai' && !cfg.OPENAI_API_KEY) {
      throw new ConfigValidationError('OPENAI_API_KEY is required when AI_PROVIDER is set to openai');
    }

    return {
      provider: cfg.AI_PROVIDER,
      temperature: cfg.AI_TEMPERATURE,
      anthropic: {
        apiKey: cfg.ANTHROPIC_API_KEY,
        model: cfg.ANTHROPIC_MODEL,
      },
      openai: {
        apiKey: cfg.OPENAI_API_KEY,
        model: cfg.OPENAI_MODEL,
      },
      openaiModelPricing: parseOpenAIModelPricing(cfg.OPENAI_MODEL_PRICING_JSON),
      chatModelOptions: parseChatModelOptions(cfg.CHAT_MODEL_OPTIONS_JSON),
    };
  }

  // Supabase Configuration
  get supabase() {
    const cfg = getConfig();
    return {
      url: cfg.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: cfg.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    };
  }

  // Feature Flags
  get features() {
    const cfg = getConfig();
    return {
      mockResponses: cfg.ENABLE_MOCK_RESPONSES,
      llmCachingEnabled: cfg.LLM_CACHING_ENABLED,
      defaultColorTheme: cfg.DEFAULT_COLOR_THEME,
    };
  }

  // Environment
  get env() {
    const cfg = getConfig();
    return {
      nodeEnv: cfg.NODE_ENV,
      isDevelopment: cfg.NODE_ENV === 'development',
      isProduction: cfg.NODE_ENV === 'production',
      isTest: cfg.NODE_ENV === 'test',
    };
  }

  // Database
  get database() {
    const cfg = getConfig();
    return {
      url: cfg.DATABASE_URL,
      usePrismaAccelerate: cfg.USE_PRISMA_ACCELERATE,
    };
  }

  // D2 Configuration
  get d2() {
    const cfg = getConfig();
    return {
      client: {
        layout: cfg.NEXT_PUBLIC_D2_LAYOUT,
      },
      server: {
        layout: cfg.D2_LAYOUT,
      },
      darkThemeId: cfg.D2_DARK_THEME_ID,
      mcpServerUrl: cfg.D2_API_MCP_SERVER_URL,
    };
  }

  // Application Configuration
  get app() {
    const cfg = getConfig();
    return {
      maxLlmD2CodeRetry: cfg.NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY,
    };
  }

  // LemonSqueezy Configuration
  get lemonSqueezy() {
    const cfg = getConfig();
    return {
      apiKey: cfg.LEMONSQUEEZY_API_KEY,
      webhookSecret: cfg.LEMONSQUEEZY_WEBHOOK_SECRET,
    };
  }

  // Pricing and Subscription Management
  get pricing() {
    const cfg = getConfig();
    return {
      pricingPageUrl: cfg.NEXT_PUBLIC_PRICING_PAGE_URL,
    };
  }

  // Analytics Configuration
  get analytics() {
    const cfg = getConfig();
    return {
      gtmId: cfg.NEXT_PUBLIC_GTM_ID,
      posthog: {
        key: cfg.NEXT_PUBLIC_POSTHOG_KEY,
        host: cfg.NEXT_PUBLIC_POSTHOG_HOST,
        enableInDev: cfg.NEXT_PUBLIC_POSTHOG_ENABLE_IN_DEV,
      },
    };
  }

  // Loops Configuration
  get loops() {
    const cfg = getConfig();
    return {
      apiKey: cfg.LOOPS_API_KEY,
    };
  }

  // Rate Limiting Configuration
  get rateLimit() {
    const cfg = getConfig();
    return {
      maxRequestsPerDay: cfg.MAX_REQUESTS_PER_DAY_PER_FINGERPRINT,
      cacheProvider: cfg.CACHE_PROVIDER,
    };
  }

  // Redis Configuration
  get redis() {
    const cfg = getConfig();
    return {
      url: cfg.REDIS_URL,
      token: cfg.REDIS_TOKEN,
    };
  }

  // Code2Prompt Configuration
  get code2prompt() {
    const cfg = getConfig();
    return {
      serverUrl: cfg.CODE2PROMPT_SERVER_URL,
      apiKey: cfg.CODE2PROMPT_SERVER_API_KEY,
    };
  }

  // Icon Search Configuration
  get icon() {
    const cfg = getConfig();
    return {
      serverUrl: cfg.ICON_SEARCH_SERVER_URL,
      apiKey: cfg.ICON_SEARCH_API_KEY,
      publicServerUrl: cfg.NEXT_PUBLIC_ICON_SEARCH_SERVER_URL,
    };
  }

  // Image storage (published diagram PNGs; server-side only)
  get imageStorage() {
    const cfg = getConfig();
    return {
      provider: cfg.IMAGE_STORAGE_PROVIDER,
    };
  }
}

/**
 * Main configuration export with lazy loading
 * Configuration is only loaded when properties are actually accessed
 */
export const config = new ConfigProxy();

// Export types for use in other modules
export type { EnvironmentConfig };
export { ConfigValidationError };
