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
import { extractUserPrompt } from "@/lib/mocks/mock-responses";
import {
  createStreamingResponseFromAssistantMarkdown,
  ZERO_STREAM_USAGE,
} from "@/lib/mocks/mock-stream-generator";
import { getPredefinedWelcomeAssistantMarkdown } from "@/lib/server/welcome-prompt-predefined";
// Simple credit validation - just check if credits exist
import { SimpleCreditValidationService } from "./credit-validation-simple";
import { getConfig } from "@/lib/config";
import { normalizeDiagramLlmChoiceInput, resolveDiagramLlmChoice } from "@/lib/llm-model-options";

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
      // Canned welcome cards must win over mock mode — otherwise dev mock returns a generic
      // flowchart clarify message for any unmatched prompt and hides catalog D2.
      const predefinedMarkdown = getPredefinedWelcomeAssistantMarkdown(
        extractUserPrompt(request.messages),
        request.returnPredefinedDiagramCode === true,
        request.welcomePromptCardId
      );
      if (predefinedMarkdown) {
        const userId = await getUserId();
        console.log("User ID:", userId);
        console.log("[chat] Predefined welcome prompt card — streaming without LLM (zero usage)");
        return createStreamingResponseFromAssistantMarkdown(predefinedMarkdown, {
          delayMs: 90,
          initialDelayInMs: 200,
          usage: { ...ZERO_STREAM_USAGE },
        });
      }

      if (MockResponseService.isMockModeEnabled()) {
        const mockResult = await MockResponseService.generateMockResponse(request.messages);
        MockResponseService.logMockUsage(mockResult.mockId, JSON.stringify(request.messages));
        return mockResult.response;
      }

      // Authenticate user (required for LLM path)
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

      const cfg = getConfig();
      const fromClient = normalizeDiagramLlmChoiceInput(request.llmChoice);
      const resolvedLlm = resolveDiagramLlmChoice(cfg, fromClient);

      // Create model instance (per-request provider/model from validated client choice)
      const modelInstance = this.modelService.createModelInstance(resolvedLlm);
      
      // Generate response
      // Note: Token tracking will be handled by client-side after response is processed
      const responseService = new ChatResponseService(modelInstance);
      const response = await responseService.generateStreamingResponse(
        processedRequest,
        request.d2Code,
        {}, // default streaming options
        request.diagramId,
        request.interactionMode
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
    console.log(
      "Return predefined diagram code:",
      request.returnPredefinedDiagramCode === true
    );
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
