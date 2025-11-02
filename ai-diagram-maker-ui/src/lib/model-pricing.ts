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
  }
};

/**
 * Get pricing information for a specific model
 * @param modelName - The model name to get pricing for
 * @returns ModelPricing object or null if model not found
 */
export function getModelPricing(modelName: string): ModelPricing | null {
  // Normalize model name by removing version suffixes and converting to lowercase
  const normalizedName = modelName.toLowerCase();
  
  // Try exact match first
  if (MODEL_PRICING[normalizedName]) {
    return MODEL_PRICING[normalizedName];
  }
  
  // Try to find a match with partial name matching
  for (const [key, pricing] of Object.entries(MODEL_PRICING)) {
    if (normalizedName.includes(key) || key.includes(normalizedName)) {
      return pricing;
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
  
  console.log("RAJA === Cost Calculation Breakdown ===");
  console.log("Model:", modelName);
  console.log("Input tokens (no cache):", inputTokens, "× $" + pricing.baseInputTokens + "/MTok = $" + inputCost.toFixed(6));
  console.log("Cache read tokens:", cachedInputTokens, "× $" + (pricing.cacheHits || 0) + "/MTok = $" + cacheReadCost.toFixed(6));
  console.log("Cache write tokens:", cacheWriteInputTokens, "× $" + (pricing.cacheWrites5m || 0) + "/MTok = $" + cacheWriteCost.toFixed(6));
  console.log("Output tokens:", outputTokens, "× $" + pricing.outputTokens + "/MTok = $" + outputCost.toFixed(6));
  console.log("Total cost: $" + totalCost.toFixed(6));
  console.log("=======================================");
  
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
    : 0.003; // Fallback to $0.003 if pricing not found
  
  // Calculate credits based on actual cost
  // Round up to ensure we never undercharge
  const credits = Math.ceil(costCalculation.totalCost / baseCostPerCredit);
  
  console.log("RAJA === Credit Calculation (Cost-Based) ===");
  console.log("RAJA Model:", modelName);
  console.log("RAJA Total cost:", "$" + costCalculation.totalCost.toFixed(6));
  console.log("RAJA Base cost per credit:", "$" + baseCostPerCredit.toFixed(6));
  console.log("RAJA Raw credits:", (costCalculation.totalCost / baseCostPerCredit).toFixed(2));
  console.log("RAJA Credits (rounded up):", credits);
  console.log("RAJA Token breakdown:");
  console.log("RAJA   - Input tokens:", inputTokens);
  console.log("RAJA   - Cache write tokens:", cacheWriteInputTokens);
  console.log("RAJA   - Cache read tokens:", cachedInputTokens);
  console.log("RAJA   - Output tokens:", outputTokens);
  console.log("RAJA Cost breakdown:");
  console.log("RAJA   - Input cost:", "$" + costCalculation.inputCost.toFixed(6));
  console.log("RAJA   - Cache write cost:", "$" + costCalculation.cacheWriteCost.toFixed(6));
  console.log("RAJA   - Cache read cost:", "$" + costCalculation.cacheReadCost.toFixed(6));
  console.log("RAJA   - Output cost:", "$" + costCalculation.outputCost.toFixed(6));
  console.log("RAJA ===========================================");
  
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
