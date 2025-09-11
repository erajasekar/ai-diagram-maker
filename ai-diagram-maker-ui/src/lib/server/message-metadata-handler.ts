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
  };
  finishReason?: string;
}

// Configuration for metadata handler
interface MetadataHandlerConfig {
  modelProvider: 'anthropic' | 'openai';
  anthropicModel: string;
  openaiModel: string;
  diagramId?: string;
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
        diagramId: config.diagramId || undefined,
        hasD2Code: Boolean(config.d2Code),
      });
    }
    
    if (part.type === 'finish') {
      // Calculate execution time
      const executionTime = Date.now() - config.llmStartTime;
      
      // Calculate cost information
      const costCalculation = calculateLLMCost(
        currentModel,
        part.totalUsage?.inputTokens || 0,
        part.totalUsage?.outputTokens || 0
      );

      console.log(part.totalUsage);

      // Create comprehensive metadata for finished response
      return createMessageMetadata({
        model: currentModel,
        executionTime,
        
        // Token usage
        totalTokens: part.totalUsage?.totalTokens,
        inputTokens: part.totalUsage?.inputTokens,
        outputTokens: part.totalUsage?.outputTokens,

        // Cost information
        totalCost: costCalculation.totalCost,
        inputCost: costCalculation.inputCost,
        outputCost: costCalculation.outputCost,
        pricingFound: costCalculation.pricingFound,
        
        // Response details
        finishReason: part.finishReason,
        
        // Diagram-specific information
        diagramId: config.diagramId || undefined,
      });
    }
    
    // Return undefined for other part types (they won't have metadata)
    return undefined;
  };
}

/**
 * Utility function to create metadata handler config from model configuration
 * @param modelConfig Model configuration object
 * @param diagramId Optional diagram ID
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
  diagramId?: string,
  d2Code?: string,
  llmStartTime: number = Date.now()
): MetadataHandlerConfig {
  return {
    modelProvider: modelConfig.provider as 'anthropic' | 'openai',
    anthropicModel: modelConfig.anthropicModel,
    openaiModel: modelConfig.openaiModel,
    diagramId,
    d2Code,
    llmStartTime,
  };
}
