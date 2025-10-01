/**
 * Diagram Generation Service
 * 
 * Handles non-streaming diagram generation for API endpoints.
 * Generates D2 code in a single LLM call and compiles to SVG.
 */

import { generateText } from "ai";
import { AIModelService } from "./ai-model-service";
import { ChatRequestProcessor, type ChatRequest } from "./chat-request-processor";
import { SimpleCreditValidationService } from "./credit-validation-simple";
import { MockResponseService } from "./mock-response-service";
import { compileD2ClientSide, type D2CompilationResult } from "@/lib/d2-client-compiler";
import { type CustomUIMessage } from "@/types/message-metadata";

export interface DiagramGenerationRequest {
  userPrompt: string;
  diagramType?: string;
  userId: string;
  browserFingerprint?: string;
}

export interface DiagramGenerationResponse {
  success: boolean;
  svg?: string;
  d2Code?: string;
  error?: string;
  details?: string;
  rateLimitError?: {
    message: string;
    retryAfter?: number;
  };
}

/**
 * Non-streaming Diagram Generation Service
 */
export class DiagramGenerationService {
  private modelService: AIModelService;

  constructor() {
    this.modelService = AIModelService.getInstance();
  }

  /**
   * Generate diagram from user prompt without streaming
   */
  public async generateDiagram(
    request: DiagramGenerationRequest
  ): Promise<DiagramGenerationResponse> {
    try {
      // Enhance prompt with diagram type if provided (needed for both mock and real)
      const enhancedPrompt = this.enhancePromptWithDiagramType(
        request.userPrompt, 
        request.diagramType
      );

      // Check if mock mode is enabled
      if (MockResponseService.isMockModeEnabled()) {
        console.log("=== MOCK MODE: Generating mock diagram ===");
        return this.generateMockDiagram(enhancedPrompt);
      }

      // Check credits for real API calls
      const hasCredits = await SimpleCreditValidationService.hasCreditsRemaining(request.userId);
      
      if (!hasCredits) {
        console.log(`User ${request.userId} has no credits remaining`);
        return {
          success: false,
          error: "Insufficient credits",
          details: "You have no credits remaining. Please upgrade your plan to continue using the service."
        };
      }

      console.log(`Credit check passed. User ${request.userId} has credits available.`);

      // Create messages array for chat processing
      const messages: CustomUIMessage[] = [
        {
          id: `msg-${Date.now()}`,
          role: "user",
          parts: [{ type: "text", text: enhancedPrompt }]
        }
      ];

      // Process the request using existing chat processor
      const chatRequest: ChatRequest = {
        messages,
        // No diagramId or d2Code since this is a new diagram generation
      };

      const processedRequest = ChatRequestProcessor.processRequest(chatRequest);

      // Create model instance
      const modelInstance = this.modelService.createModelInstance();

      console.log("=== Non-streaming Diagram Generation Started ===");
      console.log("Model:", modelInstance.config.provider);
      console.log("Enhanced prompt length:", enhancedPrompt.length);
      console.log("Diagram type:", request.diagramType || "unspecified");

      // Generate D2 code using non-streaming generateText
      const result = await generateText({
        model: modelInstance.model,
        temperature: modelInstance.config.temperature,
        messages: [...processedRequest.systemMessages, ...processedRequest.modelMessages],
        // No tools for API-based generation - we want direct D2 code
      });

      console.log("=== LLM Response Received ===");
      console.log("Response length:", result.text);
      console.log("Token usage:", {
        inputTokens: result.usage?.inputTokens,
        outputTokens: result.usage?.outputTokens,
        totalTokens: result.usage?.totalTokens
      });

      // Extract D2 code from response
      const d2Code = this.extractD2Code(result.text);

      if (!d2Code) {
        console.error("Failed to extract D2 code from LLM response");
        return {
          success: false,
          error: "Failed to extract D2 code from response",
          details: "The AI response did not contain valid D2 code blocks."
        };
      }

      console.log("=== D2 Code Extracted ===");
      console.log("D2 code length:", d2Code.length);

      // Compile D2 code to SVG
      console.log("=== Compiling D2 to SVG ===");
      const compilationResult: D2CompilationResult = await compileD2ClientSide(d2Code, false);

      if (compilationResult.error) {
        console.error("D2 compilation error:", compilationResult.error);
        return {
          success: false,
          error: "Failed to compile D2 code",
          details: compilationResult.details || compilationResult.error,
          d2Code // Return d2Code even if compilation fails for debugging
        };
      }

      console.log("=== Diagram Generation Successful ===");
      console.log("SVG length:", compilationResult.svg?.length || 0);

      return {
        success: true,
        svg: compilationResult.svg,
        d2Code
      };

    } catch (error) {
      console.error("Diagram generation error:", error);
      return {
        success: false,
        error: "Diagram generation failed",
        details: error instanceof Error ? error.message : String(error)
      };
    }
  }

  /**
   * Enhance user prompt with diagram type instructions
   */
  private enhancePromptWithDiagramType(
    userPrompt: string, 
    diagramType?: string
  ): string {
    if (!diagramType) {
      return userPrompt;
    }

    const typeInstructions = this.getDiagramTypeInstructions(diagramType);
    
    return `${userPrompt}\n\n${typeInstructions}`;
  }

  /**
   * Get diagram type specific instructions
   */
  private getDiagramTypeInstructions(diagramType: string): string {
    const typeMap: Record<string, string> = {
      flowchart: "Create this as a flowchart diagram with clear decision points (diamond shapes), process steps (rectangles), and flow arrows showing the sequence.",
      architecture: "Create this as an architecture diagram showing system components, their relationships, and data flows. Use appropriate shapes like cylinders for databases, hexagons for external services, and rectangles for services.",
      sequence: "Create this as a sequence diagram showing the interaction between components over time with message flows.",
      erd: "Create this as an Entity Relationship Diagram (ERD) showing database entities, their attributes, and relationships.",
      network: "Create this as a network diagram showing network components, connections, and protocols.",
      workflow: "Create this as a workflow diagram showing the step-by-step process flow with clear start and end points.",
      uml: "Create this as a UML class diagram showing classes, their properties, methods, and relationships.",
      mindmap: "Create this as a mind map diagram with a central concept and branching related ideas.",
    };

    const instruction = typeMap[diagramType.toLowerCase()];
    
    if (instruction) {
      return `DIAGRAM TYPE: ${instruction}`;
    }

    // Generic fallback for unknown types
    return `Create this as a ${diagramType} diagram with appropriate structure and styling.`;
  }

  /**
   * Extract D2 code from LLM response (handles ```d2 code blocks)
   */
  private extractD2Code(response: string): string | null {
    // Try to extract from ```d2 code blocks
    const d2CodeBlockRegex = /```d2\n([\s\S]*?)```/g;
    const matches = [...response.matchAll(d2CodeBlockRegex)];
    
    if (matches.length > 0) {
      // Get the last D2 code block (most recent/final version)
      const lastMatch = matches[matches.length - 1];
      return lastMatch[1].trim();
    }

    // Fallback: try generic code blocks
    const genericCodeBlockRegex = /```\n([\s\S]*?)```/g;
    const genericMatches = [...response.matchAll(genericCodeBlockRegex)];
    
    if (genericMatches.length > 0) {
      const lastMatch = genericMatches[genericMatches.length - 1];
      return lastMatch[1].trim();
    }

    // If no code blocks found, return null
    return null;
  }

  /**
   * Generate mock diagram response (for development/testing)
   */
  private async generateMockDiagram(
    enhancedPrompt: string
  ): Promise<DiagramGenerationResponse> {
    try {
      console.log("=== Mock Diagram Generation Started ===");
      console.log("Enhanced prompt:", enhancedPrompt);

      // Get mock response
      const mockResult = MockResponseService.generateNonStreamingMockResponse(enhancedPrompt);
      
      console.log("=== Mock Response Received ===");
      console.log("Mock ID:", mockResult.mockId);
      console.log("Response length:", mockResult.text.length);
      console.log("D2 code extracted:", mockResult.d2Code ? "Yes" : "No");

      if (!mockResult.d2Code) {
        console.warn("Mock response did not contain D2 code");
        return {
          success: false,
          error: "Failed to extract D2 code from mock response",
          details: "The mock response did not contain valid D2 code blocks."
        };
      }

      // Compile D2 code to SVG (same as real flow)
      console.log("=== Compiling Mock D2 to SVG ===");
      const compilationResult: D2CompilationResult = await compileD2ClientSide(
        mockResult.d2Code, 
        false
      );

      if (compilationResult.error) {
        console.error("D2 compilation error (mock):", compilationResult.error);
        return {
          success: false,
          error: "Failed to compile D2 code",
          details: compilationResult.details || compilationResult.error,
          d2Code: mockResult.d2Code
        };
      }

      console.log("=== Mock Diagram Generation Successful ===");
      console.log("SVG length:", compilationResult.svg?.length || 0);
      console.log("Mock ID used:", mockResult.mockId);

      return {
        success: true,
        svg: compilationResult.svg,
        d2Code: mockResult.d2Code
      };

    } catch (error) {
      console.error("Mock diagram generation error:", error);
      return {
        success: false,
        error: "Mock diagram generation failed",
        details: error instanceof Error ? error.message : String(error)
      };
    }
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
 * Convenience function to create and use diagram generation service
 */
export async function generateDiagramFromPrompt(
  request: DiagramGenerationRequest
): Promise<DiagramGenerationResponse> {
  const service = new DiagramGenerationService();
  return service.generateDiagram(request);
}

