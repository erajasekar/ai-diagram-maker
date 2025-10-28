/**
 * Model pricing configuration for LLM usage cost calculation
 * All prices are in USD per million tokens (MTok)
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
 * @param inputTokens - Number of input tokens
 * @param outputTokens - Number of output tokens
 * @returns Cost calculation result
 */
export interface CostCalculation {
  inputCost: number;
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
}

export function calculateLLMCost(
  modelName: string,
  inputTokens: number,
  outputTokens: number
): CostCalculation {
  const pricing = getModelPricing(modelName);
  
  if (!pricing) {
    return {
      inputCost: 0,
      outputCost: 0,
      totalCost: 0,
      currency: 'USD',
      modelName,
      pricingFound: false
    };
  }
  
  // Convert tokens to millions and calculate costs
  const inputCost = (inputTokens / 1_000_000) * pricing.baseInputTokens;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputTokens;
  const totalCost = inputCost + outputCost;
  
  return {
    inputCost,
    outputCost,
    totalCost,
    currency: 'USD',
    modelName,
    pricingFound: true
  };
}
