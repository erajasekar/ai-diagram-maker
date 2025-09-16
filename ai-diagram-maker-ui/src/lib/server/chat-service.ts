/**
 * Chat Service
 * 
 * Main orchestrator for chat operations. Coordinates all chat-related services
 * to provide a clean, high-level interface for the API route.
 */

import { getUserId } from "./session-utils";
import { resolveWorkspaceId } from "./workspace-resolver";
import { AIModelService } from "./ai-model-service";
import { ChatRequestProcessor, type ChatRequest } from "./chat-request-processor";
import { ChatResponseService } from "./chat-response-service";
import { MockResponseService } from "./mock-response-service";
import { ChatErrorHandler } from "./chat-error-handler";
// Simple credit validation - just check if credits exist
import { SimpleCreditValidationService } from "./credit-validation-simple";

/**
 * Main Chat Service class that orchestrates all chat operations
 */
export class ChatService {
  private modelService: AIModelService;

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
      
      // Handle workspace resolution
      await resolveWorkspaceId(request.workspaceId, userId);
      
      // Log the incoming request
      this.logRequest(request);

      // Process the chat request
      const processedRequest = ChatRequestProcessor.processRequest(request);
      
      // Create model instance
      const modelInstance = this.modelService.createModelInstance();
      
      // Generate response and consume credits upon success
      const responseService = new ChatResponseService(modelInstance);
      const response = await responseService.generateStreamingResponse(
        processedRequest,
        request.d2Code
      );

      // Credits will be consumed automatically when diagram is saved
      // (This happens in the existing diagram save logic)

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
