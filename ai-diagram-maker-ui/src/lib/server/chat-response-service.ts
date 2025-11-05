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
    
    // Shared ref to capture providerMetadata from onFinish callback
    // Store the message ID so we can save provider metadata for it
    let generatedMessageId: string | undefined;
    
    // Default streaming options
    const defaultOptions: StreamingOptions = {
      stopWhen: stepCountIs(3),
      onFinish: (result: { usage: TokenUsage; providerMetadata?: Record<string, unknown>; [key: string]: unknown }) => {
        const timestamp = new Date().toISOString();
        console.log(`RAJA === [${timestamp}] onFinish callback START ===`);
        console.log("=== Token Usage ===");
        console.log("Cached input tokens:", result.usage.cachedInputTokens);
        console.log("Total tokens:", result.usage.totalTokens);
        console.log("Input Tokens", result.usage.inputTokens);
        console.log("Output Tokens", result.usage.outputTokens);
        
        // Store provider metadata for later retrieval (async in Redis)
        // Note: We need the message ID, which we'll extract from the result
        const messageId = (result as any).messageId || generatedMessageId;
        if (messageId && result.providerMetadata) {
          // Fire and forget - don't await to avoid blocking the response
          providerMetadataStore.set(messageId, result.providerMetadata)
            .then(() => console.log(`RAJA Stored provider metadata for message: ${messageId}`))
            .catch((err) => console.error(`RAJA Error storing provider metadata:`, err));
        }
        
        // RAJA: Debug logging for providerMetadata (correct property name!)
        console.log("RAJA === onFinish providerMetadata ===");
        console.log("RAJA providerMetadata:", JSON.stringify(result.providerMetadata, null, 2));
        console.log("RAJA providerMetadata.anthropic:", result.providerMetadata?.anthropic);
        
        // RAJA: Specific logging for cache creation tokens
        const anthropicMetadata = result.providerMetadata?.anthropic as any;
        const cacheCreation1 = anthropicMetadata?.usage?.cache_creation_input_tokens;
        const cacheCreation2 = anthropicMetadata?.cacheCreationInputTokens;
        console.log("RAJA cache_creation_input_tokens (from usage):", cacheCreation1);
        console.log("RAJA cacheCreationInputTokens (direct):", cacheCreation2);
        console.log(`RAJA === [${timestamp}] onFinish callback END ===`);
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
    
    // Generate message ID for tracking provider metadata
    const messageIdGenerator = () => {
      generatedMessageId = `msg-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      return generatedMessageId;
    };
    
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
