/**
 * Custom message types with metadata for the AI Diagram Maker chat interface
 * 
 * This file defines type-safe message structures that include execution metadata
 * such as token usage, cost information, and performance metrics.
 */

import { UIMessage } from 'ai';
import { z } from 'zod';

// ============================================================================
// Message Metadata Schema
// ============================================================================

/**
 * Zod schema for message metadata validation
 * This schema ensures type safety and runtime validation of metadata
 */
export const messageMetadataSchema = z.object({
  executionTime: z.number().optional().describe('Total execution time in milliseconds'),
  
  // Model information
  model: z.string().optional().describe('AI model identifier used for generation'),
  
  // Token usage metrics
  totalTokens: z.number().optional().describe('Total tokens consumed (including cached)'),
  inputTokens: z.number().optional().describe('Input tokens consumed (non-cached)'),
  outputTokens: z.number().optional().describe('Output tokens generated'),
  cachedInputTokens: z.number().optional().describe('Cached input tokens read from cache (Anthropic cache hits)'),
  cacheWriteInputTokens: z.number().optional().describe('Cached input tokens written to cache (Anthropic cache creation)'),
  
  // Cost information
  totalCost: z.number().optional().describe('Total cost in USD'),
  inputCost: z.number().optional().describe('Input token cost in USD'),
  cacheReadCost: z.number().optional().describe('Cache read token cost in USD'),
  cacheWriteCost: z.number().optional().describe('Cache write token cost in USD'),
  outputCost: z.number().optional().describe('Output token cost in USD'),
  pricingFound: z.boolean().optional().describe('Whether pricing information was available'),
  
  // Response details
  finishReason: z.string().optional().describe('Reason why the response finished'),
  
  // Diagram-specific metadata
  hasD2Code: z.boolean().optional().describe('Whether the response contains D2 code'),
  
  // Sequence tracking
  sequenceId: z.number().optional().describe('Unique sequence identifier for tracking'),
}).strict();

/**
 * TypeScript type inferred from the Zod schema
 * This provides compile-time type safety for metadata
 */
export type MessageMetadata = z.infer<typeof messageMetadataSchema>;

// ============================================================================
// Custom UIMessage Type
// ============================================================================

/**
 * Enhanced UIMessage type with strongly-typed metadata
 * This extends the base UIMessage from the AI SDK with our custom metadata
 */
export type CustomUIMessage = UIMessage<MessageMetadata>;

// ============================================================================
// Message Creation Utilities
// ============================================================================

/**
 * Creates base metadata for a new message
 * @param options Partial metadata to include
 * @returns Validated metadata object
 */
export function createMessageMetadata(options: Partial<MessageMetadata> = {}): MessageMetadata {
  const metadata: MessageMetadata = {
    sequenceId: Date.now(),
    ...options,
  };
  
  // Validate the metadata using the schema
  return messageMetadataSchema.parse(metadata);
}

/**
 * Updates metadata with execution results
 * @param existingMetadata Current metadata
 * @param updates Updates to apply
 * @returns Updated and validated metadata
 */
export function updateMessageMetadata(
  existingMetadata: MessageMetadata,
  updates: Partial<MessageMetadata>
): MessageMetadata {
  const updatedMetadata = {
    ...existingMetadata,
    ...updates,
  };
  
  return messageMetadataSchema.parse(updatedMetadata);
}

// ============================================================================
// Type Guards and Validation
// ============================================================================

/**
 * Type guard to check if a message has metadata
 * @param message UIMessage to check
 * @returns True if message has metadata
 */
export function hasMessageMetadata(message: UIMessage): message is CustomUIMessage {
  return message.metadata !== undefined;
}

/**
 * Validates metadata object against schema
 * @param metadata Metadata to validate
 * @returns True if valid, false otherwise
 */
export function isValidMessageMetadata(metadata: unknown): metadata is MessageMetadata {
  try {
    messageMetadataSchema.parse(metadata);
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// Re-exported Types from Model Pricing
// ============================================================================

// Re-export pricing-related types for convenience
export type { CostCalculation, TokenUsage } from '@/lib/pricing/model-pricing';

// ============================================================================
// Export Types for Easy Import
// ============================================================================

export type {
  UIMessage,
} from 'ai';

// Re-export commonly used types for convenience
export type {
  CustomUIMessage as UIMessageWithMetadata,
  MessageMetadata as ChatMetadata,
};
