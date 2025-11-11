/**
 * Chat Service
 * 
 * Main orchestrator for chat operations. Coordinates all chat-related services
 * to provide a clean, high-level interface for the API route.
 */

import { getUserId } from "./unified-auth";
import { AIModelService } from "./ai-model-service";
import { ChatRequestProcessor, type ChatRequest } from "./chat-request-processor";
import { ChatResponseService } from "./chat-response-service";
import { MockResponseService } from "./mock-response-service";
import { ChatErrorHandler } from "./chat-error-handler";
// Simple credit validation - just check if credits exist
import { SimpleCreditValidationService } from "./credit-validation-simple";
import { createDiagramConversation } from "@/prisma/diagramFunctions";
import { calculateAICredits } from "@/lib/model-pricing";

/**
 * Main Chat Service class that orchestrates all chat operations
 */
export class ChatService {
  private readonly modelService: AIModelService;

  constructor() {
    this.modelService = AIModelService.getInstance();
  }

  /**
   * Process a complete chat request
   */
  public async processRequest(request: ChatRequest): Promise<Response> {
    try {
      // Check if mock mode is enabled first
      if (MockResponseService.isMockModeEnabled()) {
        const mockResult = await MockResponseService.generateMockResponse(request.messages);
        MockResponseService.logMockUsage(mockResult.mockId, JSON.stringify(request.messages));
        return mockResult.response;
      }

      // Authenticate user
      const userId = await getUserId();
      console.log("User ID:", userId);
      
      // Simple credit check - just verify user has any credits remaining
      const hasCredits = await SimpleCreditValidationService.hasCreditsRemaining(userId);
      
      if (!hasCredits) {
        console.log(`User ${userId} has no credits remaining`);
        return SimpleCreditValidationService.createNoCreditsResponse();
      }
      
      console.log(`Credit check passed. User ${userId} has credits available.`);
      
      // Log the incoming request
      this.logRequest(request);

      // Process the chat request
      const processedRequest = ChatRequestProcessor.processRequest(request);
      
      // Create model instance
      const modelInstance = this.modelService.createModelInstance();
      const modelConfig = this.modelService.getModelConfig();
      const modelName = modelConfig.provider === 'openai' ? modelConfig.openaiModel : modelConfig.anthropicModel;
      
      // Get the last user message for conversation tracking
      const lastUserMessage = this.getLastUserMessage(request.messages);
      const llmStartTime = Date.now();
      
      // Generate response with immediate token tracking
      const responseService = new ChatResponseService(modelInstance);
      const response = await responseService.generateStreamingResponse(
        processedRequest,
        request.d2Code,
        {
          // Track tokens immediately after LLM response completes
          onFinish: async (result: { 
            usage: { inputTokens?: number; outputTokens?: number; cachedInputTokens?: number; totalTokens?: number };
            experimental_providerMetadata?: Record<string, unknown>;
          }) => {
            try {
              // Extract token usage from AI SDK response
              const inputTokens = result.usage.inputTokens || 0;
              const outputTokens = result.usage.outputTokens || 0;
              const cachedInputTokens = result.usage.cachedInputTokens || 0;
              
              // Extract cache write tokens from Anthropic provider metadata
              const cacheWriteInputTokens = 
                (result.experimental_providerMetadata?.anthropic as { cacheCreationInputTokens?: number })?.cacheCreationInputTokens || 0;
              
              const totalTokens = inputTokens + cachedInputTokens + cacheWriteInputTokens + outputTokens;
              
              // Only track if there are tokens consumed
              if (totalTokens === 0) {
                console.log("⚠️ RAJA No tokens consumed, skipping tracking");
                return;
              }
              
              // Calculate credits using cost-based method
              const creditCalculation = calculateAICredits(
                modelName,
                inputTokens,
                outputTokens,
                cachedInputTokens,
                cacheWriteInputTokens
              );
              
              const processingTime = Date.now() - llmStartTime;
              
              console.log("=== RAJA Streaming Chat Token Tracking ===");
              console.log("User ID:", userId);
              console.log("Input tokens:", inputTokens);
              console.log("Output tokens:", outputTokens);
              console.log("Cached input tokens:", cachedInputTokens);
              console.log("Cache write tokens:", cacheWriteInputTokens);
              console.log("Total tokens:", totalTokens);
              console.log("Credits:", creditCalculation.credits);
              console.log("Cost USD:", creditCalculation.costUsd);
              console.log("Processing time (ms):", processingTime);
              
              // Save conversation record immediately
              // This tracks ALL chat interactions, not just successful diagrams
              await createDiagramConversation({
                userId,
                diagramId: request.diagramId || undefined,
                workspaceId: request.workspaceId || undefined,
                prompt: lastUserMessage,
                llmResponse: undefined, // Text will be saved later if diagram is created
                conversationType: 'chat', // Mark as chat conversation (may be updated later if diagram saved)
                inputTokens,
                outputTokens,
                cachedInputTokens,
                cacheWriteInputTokens,
                totalTokens,
                creditsUsed: creditCalculation.credits,
                costUsd: creditCalculation.costUsd,
                modelUsed: modelName,
                processingTime,
                errorMessage: undefined
              });
              
              console.log("✅ RAJA Streaming chat conversation tracked immediately");
              console.log("===========================================");
            } catch (error) {
              console.error("❌ RAJA Failed to track streaming chat conversation:", error);
              // Don't fail the request if tracking fails
            }
          }
        },
        request.diagramId
      );

      return response;

    } catch (error) {
      return ChatErrorHandler.createErrorResponse(error, "Chat Service");
    }
  }

  /**
   * Log incoming request details
   */
  private logRequest(request: ChatRequest): void {
    console.log("=== Chat API Request ===");
    console.log("Messages count:", request.messages?.length || 0);
    console.log("Diagram ID:", request.diagramId || "None");
    console.log("D2 Code length:", request.d2Code ? request.d2Code.length : 0);
    console.log("Workspace ID:", request.workspaceId || "None");
  }

  /**
   * Get the last user message from messages array
   * Used for conversation tracking
   */
  private getLastUserMessage(messages: ChatRequest['messages']): string {
    if (!messages || messages.length === 0) {
      return "No message provided";
    }
    
    // Find the last user message
    for (let i = messages.length - 1; i >= 0; i--) {
      const message = messages[i];
      if (message.role === 'user') {
        // Extract text from message parts
        if ('parts' in message && Array.isArray(message.parts)) {
          const textParts = message.parts
            .filter(part => part.type === 'text')
            .map(part => 'text' in part ? part.text : '')
            .join(' ');
          if (textParts) return textParts;
        }
        // Fallback to content if it exists
        if ('content' in message && typeof message.content === 'string') {
          return message.content;
        }
      }
    }
    
    return "No user message found";
  }

  /**
   * Get current model information
   */
  public getModelInfo(): { provider: string; model: string } {
    const config = this.modelService.getModelConfig();
    return {
      provider: config.provider,
      model: config.provider === 'openai' ? config.openaiModel : config.anthropicModel
    };
  }
}

/**
 * Convenience function to create and use chat service
 */
export async function processChatRequest(request: ChatRequest): Promise<Response> {
  const chatService = new ChatService();
  return chatService.processRequest(request);
}
