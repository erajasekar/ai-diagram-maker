/**
 * Message metadata handler for AI streaming responses
 * 
 * This module provides utilities for creating and managing message metadata
 * during AI streaming operations, including token usage and cost calculations.
 */

import { calculateLLMCost } from '@/lib/model-pricing';
import { createMessageMetadata, type MessageMetadata } from '@/types/message-metadata';

// Type for streaming part from AI SDK
interface StreamingPart {
  type: 'start' | 'finish' | string;
  totalUsage?: {
    totalTokens?: number;
    inputTokens?: number;
    outputTokens?: number;
    cachedInputTokens?: number;
  };
  providerMetadata?: {
    anthropic?: {
      cacheCreationInputTokens?: number | null;
    };
  };
  finishReason?: string;
}

// Configuration for metadata handler
interface MetadataHandlerConfig {
  modelProvider: 'anthropic' | 'openai';
  anthropicModel: string;
  openaiModel: string;
  d2Code?: string;
  llmStartTime: number;
}

/**
 * Creates a message metadata handler function for AI streaming responses
 * @param config Configuration object with model and request information
 * @returns A function that can be used as messageMetadata callback
 */
export function createMessageMetadataHandler(config: MetadataHandlerConfig) {
  return ({ part }: { part: StreamingPart }): MessageMetadata | undefined => {
    const currentModel = config.modelProvider === 'openai' 
      ? config.openaiModel 
      : config.anthropicModel;

    if (part.type === 'start') {
      // Create initial metadata when streaming starts
      return createMessageMetadata({
        model: currentModel,
        hasD2Code: Boolean(config.d2Code),
      });
    }
    
    if (part.type === 'finish') {
      // Calculate execution time
      const executionTime = Date.now() - config.llmStartTime;
      
      console.log("RAJA === RAW AI SDK FINISH EVENT ===");
      console.log("RAJA part.type:", part.type);
      console.log("RAJA part.totalUsage:", JSON.stringify(part.totalUsage, null, 2));
      console.log("RAJA part.providerMetadata:", JSON.stringify(part.providerMetadata, null, 2));
      console.log("RAJA =====================================");
      
      // Extract token counts including cached tokens
      const inputTokens = part.totalUsage?.inputTokens || 0;
      const outputTokens = part.totalUsage?.outputTokens || 0;
      const cachedInputTokens = part.totalUsage?.cachedInputTokens || 0; // Cache reads (hits)
      
      // Extract cache write tokens from Anthropic provider metadata
      const cacheWriteInputTokens = part.providerMetadata?.anthropic?.cacheCreationInputTokens || 0;
      
      console.log("RAJA === EXTRACTED Token Values ===");
      console.log("RAJA Model:", currentModel);
      console.log("RAJA Input tokens (no cache):", inputTokens);
      console.log("RAJA Cache read tokens (hits):", cachedInputTokens);
      console.log("RAJA Cache write tokens (creation):", cacheWriteInputTokens);
      console.log("RAJA Output tokens:", outputTokens);
      console.log("RAJA Total tokens (SDK reported):", part.totalUsage?.totalTokens);
      console.log("RAJA Total tokens (calculated):", inputTokens + cachedInputTokens + cacheWriteInputTokens + outputTokens);
      console.log("RAJA ===================================");
      
      // Calculate cost information with cache tokens
      const costCalculation = calculateLLMCost(
        currentModel,
        inputTokens,
        outputTokens,
        cachedInputTokens,
        cacheWriteInputTokens
      );

      // Create comprehensive metadata for finished response
      return createMessageMetadata({
        model: currentModel,
        executionTime,
        
        // Token usage (including cached tokens)
        totalTokens: inputTokens + cachedInputTokens + cacheWriteInputTokens + outputTokens, // True total
        inputTokens: inputTokens,
        outputTokens: outputTokens,
        cachedInputTokens: cachedInputTokens, // Cache reads (hits)
        cacheWriteInputTokens: cacheWriteInputTokens, // Cache writes (creation)

        // Cost information
        totalCost: costCalculation.totalCost,
        inputCost: costCalculation.inputCost,
        cacheReadCost: costCalculation.cacheReadCost, // Cache read cost
        cacheWriteCost: costCalculation.cacheWriteCost, // Cache write cost
        outputCost: costCalculation.outputCost,
        pricingFound: costCalculation.pricingFound,
        
        // Response details
        finishReason: part.finishReason,
      });
    }
    
    // Return undefined for other part types (they won't have metadata)
    return undefined;
  };
}

/**
 * Utility function to create metadata handler config from model configuration
 * @param modelConfig Model configuration object
 * @param d2Code Optional D2 code
 * @param llmStartTime Start time of LLM request
 * @returns Configuration object for metadata handler
 */
export function createMetadataHandlerConfig(
  modelConfig: {
    provider: string;
    anthropicModel: string;
    openaiModel: string;
  },
  d2Code?: string,
  llmStartTime: number = Date.now()
): MetadataHandlerConfig {
  return {
    modelProvider: modelConfig.provider as 'anthropic' | 'openai',
    anthropicModel: modelConfig.anthropicModel,
    openaiModel: modelConfig.openaiModel,
    d2Code,
    llmStartTime,
  };
}
