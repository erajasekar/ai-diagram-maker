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
  private readonly modelInstance: ModelInstance;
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
    
    // Default streaming options with token logging
    const defaultOnFinish = (result: { usage: TokenUsage; experimental_providerMetadata?: Record<string, unknown>; [key: string]: unknown }) => {
      console.log("=== Token Usage ===");
      console.log("Cached input tokens:", result.usage.cachedInputTokens);
      console.log("Total tokens:", result.usage.totalTokens);
      console.log("Input Tokens", result.usage.inputTokens);
      console.log("Output Tokens", result.usage.outputTokens);
    };
    
    // Merge onFinish callbacks - both default logging and custom tracking should run
    const mergedOnFinish = options.onFinish 
      ? async (result: { usage: TokenUsage; experimental_providerMetadata?: Record<string, unknown>; [key: string]: unknown }) => {
          defaultOnFinish(result);
          // Call the custom onFinish (may be async)
          try {
            await Promise.resolve(options.onFinish!(result as { usage: TokenUsage }));
          } catch (error) {
            console.error("Error in custom onFinish callback:", error);
          }
        }
      : defaultOnFinish;

    const streamingOptions = { 
      stopWhen: options.stopWhen || stepCountIs(3),
      onFinish: mergedOnFinish
    };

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
    
    return result.toUIMessageStreamResponse({
      originalMessages: processedRequest.originalMessages,
      messageMetadata: createMessageMetadataHandler(metadataConfig),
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
