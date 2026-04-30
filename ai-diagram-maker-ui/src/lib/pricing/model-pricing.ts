/**
 * Model pricing configuration for LLM usage cost calculation
 * All prices are in USD per million tokens (MTok)
 * 
 * https://docs.claude.com/en/docs/about-claude/pricing
 */

export interface ModelPricing {
  baseInputTokens: number;  // USD per MTok
  outputTokens: number;     // USD per MTok
  // Cache-related pricing (not used in current implementation)
  cacheWrites5m?: number;   // USD per MTok for 5-minute cache writes
  cacheWrites1h?: number;   // USD per MTok for 1-hour cache writes
  cacheHits?: number;       // USD per MTok for cache hits & refreshes
}

export const MODEL_PRICING: Record<string, ModelPricing> = {
  // Claude 3.5 Sonnet (October 2024)
  'claude-3-5-sonnet-20241022': {
    baseInputTokens: 3,
    outputTokens: 15,
    cacheWrites5m: 3.75,
    cacheWrites1h: 6,
    cacheHits: 0.30
  },
  
  // Claude Sonnet 4.5 (September 2025)
  'claude-sonnet-4.5': {
    baseInputTokens: 3,
    outputTokens: 15,
    cacheWrites5m: 3.75,
    cacheWrites1h: 6,
    cacheHits: 0.30
  },

  // Claude Sonnet 4.6 (same pricing as Sonnet 4.5)
  'claude-sonnet-4.6': {
    baseInputTokens: 3,
    outputTokens: 15,
    cacheWrites5m: 3.75,
    cacheWrites1h: 6,
    cacheHits: 0.30
  },
  
  // Claude Sonnet 4
  'claude-sonnet-4': {
    baseInputTokens: 3,
    outputTokens: 15,
    cacheWrites5m: 3.75,
    cacheWrites1h: 6,
    cacheHits: 0.30
  },
  
  // Claude Sonnet 3.7
  'claude-sonnet-3.7': {
    baseInputTokens: 3,
    outputTokens: 15,
    cacheWrites5m: 3.75,
    cacheWrites1h: 6,
    cacheHits: 0.30
  },
  
  // Claude Haiku 4.5 (October 2025)
  'claude-haiku-4.5': {
    baseInputTokens: 1,
    outputTokens: 5,
    cacheWrites5m: 1.25,
    cacheWrites1h: 2,
    cacheHits: 0.10
  },

  // GPT 5.1
  'gpt-5.1': {
    baseInputTokens: 1.25,
    outputTokens: 10,
    cacheHits: 0.13
  },

  // GPT 5 mini
  'gpt-5-mini': {
    baseInputTokens: 0.25,
    outputTokens: 2,
    cacheHits: 0.03
  }
};

const DEFAULT_BASE_COST_PER_CREDIT_USD = 0.003;

function normalizeModelName(modelName: string): string {
  return modelName
    .toLowerCase()
    .trim()
    .replace(/^[a-z0-9_-]+:/, '') // Strip provider prefixes like "anthropic:"
    .replace(/_/g, '-');
}

function getModelNameCandidates(modelName: string): string[] {
  const normalized = normalizeModelName(modelName);
  const candidates = new Set<string>([normalized]);

  // Map common Anthropic runtime IDs to pricing aliases used in this file.
  if (normalized.includes('claude-sonnet-4-5')) {
    candidates.add('claude-sonnet-4.5');
  }
  if (normalized.includes('claude-sonnet-3-7')) {
    candidates.add('claude-sonnet-3.7');
  }
  if (normalized.includes('claude-haiku-4-5')) {
    candidates.add('claude-haiku-4.5');
  }

  // Normalize version separators, e.g. 4-5 -> 4.5.
  candidates.add(normalized.replace(/(\d)-(\d)/g, '$1.$2'));

  return Array.from(candidates);
}

/**
 * Get pricing information for a specific model
 * @param modelName - The model name to get pricing for
 * @returns ModelPricing object or null if model not found
 */
export function getModelPricing(modelName: string): ModelPricing | null {
  const candidates = getModelNameCandidates(modelName);

  // Try exact candidate matches first.
  for (const candidate of candidates) {
    if (MODEL_PRICING[candidate]) {
      return MODEL_PRICING[candidate];
    }
  }

  // Try partial matching against normalized candidates.
  for (const [key, pricing] of Object.entries(MODEL_PRICING)) {
    for (const candidate of candidates) {
      if (candidate.includes(key) || key.includes(candidate)) {
        return pricing;
      }
    }
  }

  return null;
}

/**
 * Calculate the cost of LLM usage based on token counts
 * @param modelName - The model name used
 * @param inputTokens - Number of input tokens (non-cached)
 * @param outputTokens - Number of output tokens
 * @param cachedInputTokens - Number of cached input tokens read from cache (cache hits)
 * @param cacheWriteInputTokens - Number of cached input tokens written to cache (cache creation)
 * @returns Cost calculation result
 */
export interface CostCalculation {
  inputCost: number;
  cacheReadCost: number;
  cacheWriteCost: number;
  outputCost: number;
  totalCost: number;
  currency: string;
  modelName: string;
  pricingFound: boolean;
}

/**
 * Token usage information structure
 */
export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cachedInputTokens?: number;
}

export function calculateLLMCost(
  modelName: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens: number = 0,
  cacheWriteInputTokens: number = 0
): CostCalculation {
  const pricing = getModelPricing(modelName);

  if (!pricing) {
    return {
      inputCost: 0,
      cacheReadCost: 0,
      cacheWriteCost: 0,
      outputCost: 0,
      totalCost: 0,
      currency: 'USD',
      modelName,
      pricingFound: false
    };
  }
  
  // Convert tokens to millions and calculate costs
  const inputCost = (inputTokens / 1_000_000) * pricing.baseInputTokens;
  const cacheReadCost = (cachedInputTokens / 1_000_000) * (pricing.cacheHits || 0);
  const cacheWriteCost = (cacheWriteInputTokens / 1_000_000) * (pricing.cacheWrites5m || 0);
  const outputCost = (outputTokens / 1_000_000) * pricing.outputTokens;
  const totalCost = inputCost + cacheReadCost + cacheWriteCost + outputCost;
  
  return {
    inputCost,
    cacheReadCost,
    cacheWriteCost,
    outputCost,
    totalCost,
    currency: 'USD',
    modelName,
    pricingFound: true
  };
}

/**
 * Credit calculation result with detailed breakdown
 */
export interface CreditCalculation {
  credits: number;
  costUsd: number;
  baseCostPerCredit: number;
  tokenBreakdown: {
    inputTokens: number;
    outputTokens: number;
    cachedInputTokens: number;
    cacheWriteInputTokens: number;
  };
  costBreakdown: {
    inputCost: number;
    cacheReadCost: number;
    cacheWriteCost: number;
    outputCost: number;
  };
}

/**
 * Calculate AI credits based on actual cost
 * 
 * This function implements cost-based credit calculation where:
 * 1 AI Credit = Cost of 1,000 base input tokens
 * 
 * For Claude Sonnet 4.5: 1 credit = $0.003 USD
 * 
 * This approach is fairer to users because:
 * - Cache reads (90% cheaper) use fewer credits
 * - Output tokens (5x more expensive) use more credits
 * - Credits reflect actual API costs
 * 
 * @param modelName - The model name used (e.g., 'claude-sonnet-4.5')
 * @param inputTokens - Number of base input tokens (non-cached)
 * @param outputTokens - Number of output tokens
 * @param cachedInputTokens - Number of cached input tokens read from cache (cache hits)
 * @param cacheWriteInputTokens - Number of cached input tokens written to cache (cache creation)
 * @returns Credit calculation result with detailed breakdown
 * 
 * @example
 * // First request with cache writes
 * const result = calculateAICredits('claude-sonnet-4.5', 1000, 2000, 0, 8000);
 * // Returns: { credits: 21, costUsd: 0.063, ... }
 * 
 * @example
 * // Follow-up request with cache reads
 * const result = calculateAICredits('claude-sonnet-4.5', 1000, 2000, 8000, 0);
 * // Returns: { credits: 12, costUsd: 0.0354, ... }
 */
export function calculateAICredits(
  modelName: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens: number = 0,
  cacheWriteInputTokens: number = 0
): CreditCalculation {
  // Calculate actual cost including all token types
  const costCalculation = calculateLLMCost(
    modelName,
    inputTokens,
    outputTokens,
    cachedInputTokens,
    cacheWriteInputTokens
  );
  
  // Get pricing for base cost per credit calculation
  const pricing = getModelPricing(modelName);
  
  // Base cost per credit = cost of 1,000 base input tokens
  // For Claude Sonnet 4.5: (1000 / 1,000,000) * $3.00 = $0.003
  const baseCostPerCredit = pricing 
    ? (1000 / 1_000_000) * pricing.baseInputTokens
    : DEFAULT_BASE_COST_PER_CREDIT_USD; // Fallback to $0.003 if pricing not found
  
  // Calculate credits based on actual cost
  // Round up to ensure we never undercharge
  const credits = Math.ceil(costCalculation.totalCost / baseCostPerCredit);
  
  return {
    credits,
    costUsd: costCalculation.totalCost,
    baseCostPerCredit,
    tokenBreakdown: {
      inputTokens,
      outputTokens,
      cachedInputTokens,
      cacheWriteInputTokens,
    },
    costBreakdown: {
      inputCost: costCalculation.inputCost,
      cacheReadCost: costCalculation.cacheReadCost,
      cacheWriteCost: costCalculation.cacheWriteCost,
      outputCost: costCalculation.outputCost,
    }
  };
}

/**
 * Calculate credits using legacy token-based method (for comparison)
 * 
 * @deprecated Use calculateAICredits() instead for cost-based calculation
 * This function is kept for comparison and migration purposes only.
 * 
 * @param totalTokens - Total token count
 * @returns Number of credits (1 credit per 1,000 tokens)
 */
export function calculateAICreditsLegacy(totalTokens: number): number {
  return Math.ceil(totalTokens / 1000);
}

