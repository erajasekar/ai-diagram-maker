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
  // Timing information
  createdAt: z.number().optional().describe('Unix timestamp when the message was created'),
  executionTime: z.number().optional().describe('Total execution time in milliseconds'),
  
  // Model information
  model: z.string().optional().describe('AI model identifier used for generation'),
  provider: z.enum(['anthropic', 'openai']).optional().describe('AI provider used'),
  
  // Token usage metrics
  totalTokens: z.number().optional().describe('Total tokens consumed'),
  inputTokens: z.number().optional().describe('Input tokens consumed'),
  outputTokens: z.number().optional().describe('Output tokens generated'),
  cachedInputTokens: z.number().optional().describe('Cached input tokens (if applicable)'),
  
  // Cost information
  totalCost: z.number().optional().describe('Total cost in USD'),
  inputCost: z.number().optional().describe('Input token cost in USD'),
  outputCost: z.number().optional().describe('Output token cost in USD'),
  pricingFound: z.boolean().optional().describe('Whether pricing information was available'),
  
  // Tool execution information
  toolCallsCount: z.number().optional().describe('Number of tool calls made'),
  toolResultsCount: z.number().optional().describe('Number of tool results received'),
  
  // Response details
  finishReason: z.string().optional().describe('Reason the response finished'),
  responseLength: z.number().optional().describe('Length of the response text'),
  
  // Diagram-specific metadata
  diagramId: z.string().optional().describe('ID of the diagram being modified'),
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
    createdAt: Date.now(),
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
// Cost Calculation Types
// ============================================================================

/**
 * Cost calculation result structure
 */
export interface CostCalculation {
  modelName: string;
  inputCost: number;
  outputCost: number;
  totalCost: number;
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
