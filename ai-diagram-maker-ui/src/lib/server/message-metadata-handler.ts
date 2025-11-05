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
      
      // Extract token counts including cached tokens
      const inputTokens = part.totalUsage?.inputTokens || 0;
      const outputTokens = part.totalUsage?.outputTokens || 0;
      const cachedInputTokens = part.totalUsage?.cachedInputTokens || 0; // Cache reads (hits)
      
      // RAJA: Debug logging for the entire part object
      console.log("RAJA === Full Streaming Part Object ===");
      console.log("RAJA Part type:", part.type);
      console.log("RAJA Part keys:", Object.keys(part));
      console.log("RAJA Part totalUsage:", part.totalUsage);
      console.log("RAJA Part providerMetadata:", part.providerMetadata);
      console.log("RAJA Part as JSON:", JSON.stringify(part, null, 2));
      console.log("RAJA =======================================");
      
      // Cache write tokens will be 0 here because providerMetadata is not available in streaming parts
      // The actual cache write tokens will be retrieved from providerMetadataStore using message ID
      // on the client side before saving to database
      const cacheWriteInputTokens = 0;
      
      const timestamp = new Date().toISOString();
      console.log(`RAJA === [${timestamp}] messageMetadata callback processing 'finish' ===`);
      console.log("RAJA Note: Cache write tokens not available in streaming part");
      console.log("RAJA They will be retrieved from providerMetadataStore on client side");
      
      // RAJA: Comprehensive cache token logging
      console.log("RAJA === Token Usage from Streaming Response ===");
      console.log("RAJA Model:", currentModel);
      console.log("RAJA Input tokens (no cache):", inputTokens);
      console.log("RAJA Cache READ tokens (hits):", cachedInputTokens);
      console.log("RAJA Cache WRITE tokens (creation):", cacheWriteInputTokens);
      console.log("RAJA Output tokens:", outputTokens);
      console.log("RAJA Total tokens:", inputTokens + cachedInputTokens + cacheWriteInputTokens + outputTokens);
      
      // Calculate cost information with cache tokens
      const costCalculation = calculateLLMCost(
        currentModel,
        inputTokens,
        outputTokens,
        cachedInputTokens,
        cacheWriteInputTokens
      );
      
      // RAJA: Cost breakdown logging
      console.log("RAJA === Cost Breakdown ===");
      console.log("RAJA Input cost: $" + costCalculation.inputCost.toFixed(6));
      console.log("RAJA Cache READ cost: $" + costCalculation.cacheReadCost.toFixed(6));
      console.log("RAJA Cache WRITE cost: $" + costCalculation.cacheWriteCost.toFixed(6));
      console.log("RAJA Output cost: $" + costCalculation.outputCost.toFixed(6));
      console.log("RAJA Total cost: $" + costCalculation.totalCost.toFixed(6));
      console.log("RAJA ==========================================");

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
