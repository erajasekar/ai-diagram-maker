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
      
      // Cache write tokens will be 0 here because providerMetadata is not available in streaming parts
      // The actual cache write tokens will be retrieved from providerMetadataStore using message ID
      // on the client side before saving to database
      const cacheWriteInputTokens = 0;
      
      // Calculate PARTIAL cost information WITHOUT cache write tokens
      // Client-side will recalculate with cache write tokens after fetching provider metadata
      const costCalculation = calculateLLMCost(
        currentModel,
        inputTokens,
        outputTokens,
        cachedInputTokens,
        cacheWriteInputTokens // This is 0 - will be updated client-side
      );

      // Create comprehensive metadata for finished response
      // NOTE: totalTokens and totalCost are INCOMPLETE here (missing cache write tokens)
      // Client must recalculate after fetching provider metadata
      return createMessageMetadata({
        model: currentModel,
        executionTime,
        
        // Token usage (INCOMPLETE - missing cache write tokens)
        // ⚠️ Client MUST recalculate totalTokens after fetching cacheWriteInputTokens
        totalTokens: inputTokens + cachedInputTokens + outputTokens, // Excludes cache write tokens (not yet available)
        inputTokens: inputTokens,
        outputTokens: outputTokens,
        cachedInputTokens: cachedInputTokens, // Cache reads (hits)
        cacheWriteInputTokens: cacheWriteInputTokens, // This will be 0 initially, updated client-side

        // Cost information (INCOMPLETE - missing cache write cost)
        // ⚠️ Client MUST recalculate totalCost after fetching cacheWriteInputTokens
        totalCost: costCalculation.totalCost, // Excludes cache write cost (not yet available)
        inputCost: costCalculation.inputCost,
        cacheReadCost: costCalculation.cacheReadCost, // Cache read cost
        cacheWriteCost: costCalculation.cacheWriteCost, // This will be 0 initially, updated client-side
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
