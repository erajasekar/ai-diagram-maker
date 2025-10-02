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
  useMock?: boolean;
}

export interface DiagramGenerationResponse {
  success: boolean;
  svg?: string;
  d2Code?: string;
  text?: string;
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

      // Check if mock mode is enabled via request
      if (request.useMock) {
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

      // Extract D2 code and text content from response in a single pass
      const { d2Code, textContent } = this.extractD2CodeAndText(result.text);

      console.log("=== Content Extracted ===");
      console.log("D2 code found:", d2Code ? "Yes" : "No");
      console.log("Text content length:", textContent.length);

      // If no D2 code found but we have text content, return success with text only
      if (!d2Code && textContent) {
        console.log("=== No D2 code found, returning text content ===");
        return {
          success: true,
          text: textContent
        };
      }

      // If no D2 code and no text content, return error
      if (!d2Code) {
        console.error("Failed to extract D2 code from LLM response");
        return {
          success: false,
          error: "Failed to extract D2 code from response",
          details: "The AI response did not contain valid D2 code blocks.",
          text: textContent || undefined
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
          d2Code, // Return d2Code even if compilation fails for debugging
          text: textContent || undefined
        };
      }

      console.log("=== Diagram Generation Successful ===");
      console.log("SVG length:", compilationResult.svg?.length || 0);

      return {
        success: true,
        svg: compilationResult.svg,
        d2Code,
        text: textContent || undefined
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
   * Extract both D2 code and text content from LLM response in a single pass
   * This is more efficient than calling separate methods
   */
  private extractD2CodeAndText(response: string): { d2Code: string | null; textContent: string } {
    // Combined regex to match both D2 code blocks and generic code blocks
    // Priority: ```d2 blocks first, then generic ``` blocks
    const codeBlockRegex = /```(?:d2)?\n([\s\S]*?)```/g;
    
    let d2Code: string | null = null;
    let textContent = response;
    let lastMatch: RegExpExecArray | null = null;
    
    // Find all code blocks and track the last one
    let match: RegExpExecArray | null;
    while ((match = codeBlockRegex.exec(response)) !== null) {
      lastMatch = match;
      
      // Check if this is a D2 code block (has 'd2' after ```)
      const isD2Block = match[0].startsWith('```d2');
      
      // If it's a D2 block, store it as the D2 code
      if (isD2Block) {
        d2Code = match[1].trim();
      }
      
      // Remove this code block from text content
      textContent = textContent.replace(match[0], '');
    }
    
    // If no D2 code found but we have a generic code block, use that
    if (!d2Code && lastMatch && !lastMatch[0].startsWith('```d2')) {
      d2Code = lastMatch[1].trim();
    }
    
    // Clean up extra whitespace and newlines from text content
    textContent = textContent.trim();
    
    return { d2Code, textContent };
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

      // Extract D2 code and text content from mock response in a single pass
      const { d2Code, textContent } = this.extractD2CodeAndText(mockResult.text);

      // If no D2 code found but we have text content, return success with text only
      if (!d2Code && textContent) {
        console.log("=== Mock: No D2 code found, returning text content ===");
        return {
          success: true,
          text: textContent
        };
      }

      if (!d2Code) {
        console.warn("Mock response did not contain D2 code");
        return {
          success: false,
          error: "Failed to extract D2 code from mock response",
          details: "The mock response did not contain valid D2 code blocks.",
          text: textContent || undefined
        };
      }

      // Compile D2 code to SVG (same as real flow)
      console.log("=== Compiling Mock D2 to SVG ===");
      const compilationResult: D2CompilationResult = await compileD2ClientSide(
        d2Code, 
        false
      );

      if (compilationResult.error) {
        console.error("D2 compilation error (mock):", compilationResult.error);
        return {
          success: false,
          error: "Failed to compile D2 code",
          details: compilationResult.details || compilationResult.error,
          d2Code: d2Code,
          text: textContent || undefined
        };
      }

      console.log("=== Mock Diagram Generation Successful ===");
      console.log("SVG length:", compilationResult.svg?.length || 0);
      console.log("Mock ID used:", mockResult.mockId);

      return {
        success: true,
        svg: compilationResult.svg,
        d2Code: d2Code,
        text: textContent || undefined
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

