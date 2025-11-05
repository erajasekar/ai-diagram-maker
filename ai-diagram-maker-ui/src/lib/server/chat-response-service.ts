/**
 * Chat Response Service
 * 
 * Handles AI response generation, streaming, and metadata management.
 */

import { streamText, stepCountIs } from "ai";
import { type ModelInstance } from "./ai-model-service";
import { type ProcessedChatRequest } from "./chat-request-processor";
import { createMessageMetadataHandler, createMetadataHandlerConfig } from "./message-metadata-handler";
import { getToolsForContext } from "./ai-tools";
import { providerMetadataStore } from "./provider-metadata-store";

export interface TokenUsage {
  cachedInputTokens?: number;
  totalTokens?: number;
  inputTokens?: number;
  outputTokens?: number;
}

export interface StreamingOptions {
  stopWhen?: ReturnType<typeof stepCountIs>;
  onFinish?: (result: { usage: TokenUsage }) => void;
}

/**
 * Chat Response Service class for handling AI responses
 */
export class ChatResponseService {
  private modelInstance: ModelInstance;
  private llmStartTime: number;

  constructor(modelInstance: ModelInstance) {
    this.modelInstance = modelInstance;
    this.llmStartTime = Date.now();
  }

  /**
   * Generate streaming response from AI model
   */
  public async generateStreamingResponse(
    processedRequest: ProcessedChatRequest,
    d2Code?: string,
    options: StreamingOptions = {},
    diagramId?: string
  ) {
    console.log("=== LLM Response Started ===");
    console.log("Model:", this.modelInstance.config.provider);
    console.log("Diagram Revision ID:", d2Code ? "Present" : "None");
    console.log("Temperature:", this.modelInstance.config.temperature);
    
    // Generate message ID BEFORE streaming starts so it's available in onFinish callback
    const generatedMessageId = `msg-${Date.now()}-${Math.random().toString(36).substring(7)}`;
    console.log("Generated message ID for tracking:", generatedMessageId);
    
    // Default streaming options
    const defaultOptions: StreamingOptions = {
      stopWhen: stepCountIs(3),
      onFinish: (result: { usage: TokenUsage; providerMetadata?: Record<string, unknown>; [key: string]: unknown }) => {
        console.log("=== Token Usage ===");
        console.log("Cached input tokens:", result.usage.cachedInputTokens);
        console.log("Total tokens:", result.usage.totalTokens);
        console.log("Input Tokens", result.usage.inputTokens);
        console.log("Output Tokens", result.usage.outputTokens);
        
        // Store provider metadata for later retrieval (async in Redis)
        if (generatedMessageId && result.providerMetadata) {
          console.log(`Storing provider metadata for message ID: ${generatedMessageId}`);
          // Fire and forget - don't await to avoid blocking the response
          providerMetadataStore.set(generatedMessageId, result.providerMetadata);
        } else {
          console.warn(`⚠️ Cannot store provider metadata - messageId: ${generatedMessageId}, hasMetadata: ${!!result.providerMetadata}`);
        }
      }
    };

    const streamingOptions = { ...defaultOptions, ...options };

    // Get appropriate tools based on context (new diagram vs editing)
    const tools = getToolsForContext(diagramId, d2Code);
    
    console.log("Tools enabled:", Object.keys(tools).length > 0 ? Object.keys(tools) : "None");
    
    // Generate streaming response
    const result = await streamText({
      model: this.modelInstance.model,
      temperature: this.modelInstance.config.temperature,
      stopWhen: streamingOptions.stopWhen,
      messages: [...processedRequest.systemMessages, ...processedRequest.modelMessages],
      tools,
      toolChoice: Object.keys(tools).length > 0 ? 'auto' : undefined,
      onFinish: streamingOptions.onFinish
    });

    // Create metadata handler configuration
    const metadataConfig = createMetadataHandlerConfig(
      this.modelInstance.config,
      d2Code,
      this.llmStartTime
    );
    
    // Return the pre-generated message ID (already created before streaming)
    const messageIdGenerator = () => generatedMessageId;
    
    return result.toUIMessageStreamResponse({
      originalMessages: processedRequest.originalMessages,
      messageMetadata: createMessageMetadataHandler(metadataConfig),
      generateMessageId: messageIdGenerator,
    });
  }

  /**
   * Update LLM start time (useful for timing calculations)
   */
  public updateStartTime(): void {
    this.llmStartTime = Date.now();
  }

  /**
   * Get current execution time
   */
  public getExecutionTime(): number {
    return Date.now() - this.llmStartTime;
  }
}
