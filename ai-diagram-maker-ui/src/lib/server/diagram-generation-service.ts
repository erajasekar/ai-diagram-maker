/**
 * Diagram Generation Service
 *
 * Handles non-streaming diagram generation for API endpoints.
 * Generates D2 code in a single LLM call and compiles to SVG.
 * Supports text, ASCII, JSON, and image (multimodal) inputs.
 */

import { generateText, type UserModelMessage } from "ai";
import { AIModelService } from "./ai-model-service";
import { ChatRequestProcessor, type ChatRequest } from "./chat-request-processor";
import { SimpleCreditValidationService } from "./credit-validation-simple";
import { MockResponseService } from "./mock-response-service";
import { compileD2ServerSide, type D2CompilationResult } from "./d2-server-compiler";
import { type CustomUIMessage } from "@/types/message-metadata";

export type DiagramInputType = "text" | "ascii" | "json" | "image";

// Type for Anthropic experimental provider metadata
interface AnthropicProviderMetadata {
  anthropic?: {
    cacheCreationInputTokens?: number;
  };
}

// Extended result type that includes experimental provider metadata
interface GenerateTextResultWithMetadata {
  experimental_providerMetadata?: AnthropicProviderMetadata;
}

export interface DiagramGenerationRequest {
  userPrompt: string;
  /** Input type for v2 API — defaults to 'text' when absent */
  inputType?: DiagramInputType;
  /** Additional instruction to accompany ascii / json / image inputs (v2 API) */
  additionalPrompt?: string;
  diagramType?: string;
  userId: string;
  browserFingerprint?: string;
  useMock?: boolean;
  colorTheme?: string;
  colorMode?: 'light' | 'dark';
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
  // Token usage tracking
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    cachedInputTokens?: number;
    cacheWriteInputTokens?: number;
  };
  modelUsed?: string;
}

/**
 * Non-streaming Diagram Generation Service
 */
export class DiagramGenerationService {
  private modelService: AIModelService;
  private colorTheme?: string;
  private colorMode?: 'light' | 'dark';

  constructor() {
    this.modelService = AIModelService.getInstance();
  }

  /**
   * Generate diagram from user prompt without streaming
   */
  public async generateDiagram(
    request: DiagramGenerationRequest
  ): Promise<DiagramGenerationResponse> {
    this.colorTheme = request.colorTheme;
    this.colorMode = request.colorMode;

    const inputType = request.inputType ?? 'text';

    try {
      if (request.useMock) {
        const mockPrompt = this.enhancePromptWithDiagramType(request.userPrompt, request.diagramType);
        return this.generateMockDiagram(mockPrompt);
      }

      const creditCheck = await this.validateCredits(request.userId);
      if (!creditCheck.success) {
        return creditCheck;
      }

      // Image inputs use a multimodal message; all others use an enhanced text prompt
      const llmResult = inputType === 'image'
        ? await this.generateD2CodeFromImage(
            request.userPrompt,
            request.additionalPrompt,
            request.diagramType
          )
        : await this.generateD2Code(
            this.enhancePromptWithInputType(
              request.userPrompt,
              inputType,
              request.additionalPrompt,
              request.diagramType
            )
          );

      if (!llmResult.success) {
        return llmResult;
      }

      const modelInfo = this.getModelInfo();

      if (!llmResult.d2Code) {
        return {
          success: true,
          text: llmResult.text,
          usage: llmResult.usage,
          modelUsed: `${modelInfo.provider}:${modelInfo.model}`
        };
      }

      const compilationResult = await this.compileD2ToSvg(llmResult.d2Code);
      if (!compilationResult.success) {
        return compilationResult;
      }

      return {
        success: true,
        svg: compilationResult.svg,
        d2Code: llmResult.d2Code,
        text: llmResult.text,
        usage: llmResult.usage,
        modelUsed: `${modelInfo.provider}:${modelInfo.model}`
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
   * Validate user credits
   */
  private async validateCredits(userId: string): Promise<DiagramGenerationResponse> {
    const hasCredits = await SimpleCreditValidationService.hasCreditsRemaining(userId);
    
    if (!hasCredits) {
      return {
        success: false,
        error: "Insufficient credits",
        details: "You have no credits remaining. Please upgrade your plan to continue using the service."
      };
    }

    return { success: true } as DiagramGenerationResponse;
  }

  /**
   * Generate D2 code using LLM
   */
  private async generateD2Code(
    enhancedPrompt: string
  ): Promise<DiagramGenerationResponse> {
    const messages: CustomUIMessage[] = [
      {
        id: `msg-${Date.now()}`,
        role: "user",
        parts: [{ type: "text", text: enhancedPrompt }]
      }
    ];

    const chatRequest: ChatRequest = {
      messages,
      colorTheme: this.colorTheme,
      colorMode: this.colorMode,
    };

    const processedRequest = ChatRequestProcessor.processRequest(chatRequest);
    const modelInstance = this.modelService.createModelInstance();

    const result = await generateText({
      model: modelInstance.model,
      temperature: modelInstance.config.temperature,
      messages: [...processedRequest.systemMessages, ...processedRequest.modelMessages],
    });

    const { d2Code, textContent } = this.extractD2CodeAndText(result.text);

    // Extract token usage from AI SDK response (including cached tokens)
    const inputTokens = result.usage?.inputTokens || 0;
    const outputTokens = result.usage?.outputTokens || 0;
    const cachedInputTokens = result.usage?.cachedInputTokens || 0; // Cache reads (hits)
    
    // Extract cache write tokens from Anthropic provider metadata
    const cacheWriteInputTokens = (result as GenerateTextResultWithMetadata).experimental_providerMetadata?.anthropic?.cacheCreationInputTokens || 0;
    
    const usage = result.usage ? {
      promptTokens: inputTokens,
      completionTokens: outputTokens,
      totalTokens: inputTokens + cachedInputTokens + cacheWriteInputTokens + outputTokens,
      cachedInputTokens: cachedInputTokens,
      cacheWriteInputTokens: cacheWriteInputTokens
    } : undefined;

    if (!d2Code && textContent) {
      return {
        success: true,
        text: textContent,
        usage
      };
    }

    if (!d2Code) {
      return {
        success: false,
        error: "Failed to extract D2 code from response",
        details: "The AI response did not contain valid D2 code blocks.",
        text: textContent || undefined,
        usage
      };
    }

    return {
      success: true,
      d2Code,
      text: textContent || undefined,
      usage
    };
  }

  /**
   * Compile D2 code to SVG using server-side compiler
   */
  private async compileD2ToSvg(d2Code: string): Promise<DiagramGenerationResponse> {
    const compilationResult: D2CompilationResult = await compileD2ServerSide(d2Code, this.colorMode);

    if (compilationResult.error) {
      return {
        success: false,
        error: "Failed to compile D2 code",
        details: compilationResult.details || compilationResult.error,
        d2Code
      };
    }

    return {
      success: true,
      svg: compilationResult.svg
    };
  }

  /**
   * Build an enhanced prompt that incorporates input type context, an optional
   * additional instruction, and diagram type guidance.
   */
  private enhancePromptWithInputType(
    content: string,
    inputType: DiagramInputType,
    additionalPrompt?: string,
    diagramType?: string
  ): string {
    let prompt: string;

    switch (inputType) {
      case 'ascii':
        prompt = [
          "Convert the following ASCII / text diagram into a clean D2 diagram.",
          "Preserve all nodes, connections, and labels exactly as shown.",
          "",
          "ASCII diagram:",
          "```",
          content,
          "```",
          ...(additionalPrompt ? ["", additionalPrompt] : []),
        ].join('\n');
        break;

      case 'json':
        prompt = [
          "Generate a diagram that accurately represents the following JSON structure.",
          "Show all keys, nested objects, arrays, and relationships between entities.",
          "",
          "JSON:",
          "```json",
          content,
          "```",
          ...(additionalPrompt ? ["", additionalPrompt] : []),
        ].join('\n');
        break;

      case 'text':
      default:
        // For plain text, merge content and optional additional prompt
        prompt = additionalPrompt ? `${content}\n\n${additionalPrompt}` : content;
        break;
    }

    return this.enhancePromptWithDiagramType(prompt, diagramType);
  }

  /**
   * Enhance a prompt with diagram-type-specific instructions.
   * Used internally by both text and multimodal paths.
   */
  private enhancePromptWithDiagramType(
    prompt: string,
    diagramType?: string
  ): string {
    if (!diagramType) {
      return prompt;
    }

    return `${prompt}\n\nDIAGRAM TYPE: ${this.getDiagramTypeInstructions(diagramType)}`;
  }

  /**
   * Return diagram-type-specific generation instructions.
   */
  private getDiagramTypeInstructions(diagramType: string): string {
    const typeMap: Record<string, string> = {
      flowchart: "Create this as a flowchart diagram with clear decision points (diamond shapes), process steps (rectangles), and flow arrows showing the sequence.",
      system_architecture: "Create this as a system architecture diagram showing system components, their relationships, and data flows. Use appropriate shapes like cylinders for databases, hexagons for external services, and rectangles for services.",
      sequence: "Create this as a sequence diagram showing the interaction between components over time with message flows.",
      erd: "Create this as an Entity Relationship Diagram (ERD) showing database entities, their attributes, and relationships.",
      network_architecture: "Create this as a network architecture diagram showing network components, connections, and protocols.",
      uml: "Create this as a UML class diagram showing classes, their properties, methods, and relationships.",
    };

    const instruction = typeMap[diagramType.toLowerCase()];
    return instruction ?? `Create this as a ${diagramType} diagram with appropriate structure and styling.`;
  }

  /**
   * Generate D2 code from an image using multimodal LLM capabilities.
   * Builds a CoreUserMessage with an image part directly so we avoid the
   * CustomUIMessage / convertToModelMessages path (which only handles text).
   */
  private async generateD2CodeFromImage(
    imageContent: string,
    additionalPrompt?: string,
    diagramType?: string
  ): Promise<DiagramGenerationResponse> {
    const textInstruction = [
      "Analyse this image and generate a D2 diagram that faithfully represents its content.",
      "Identify all components, relationships, flows, and labels visible in the image.",
      ...(additionalPrompt ? [additionalPrompt] : []),
      ...(diagramType ? [`\nDIAGRAM TYPE: ${this.getDiagramTypeInstructions(diagramType)}`] : []),
    ].join('\n');

    // Determine whether the content is a URL or a base64 data URI
    const isUrl = imageContent.startsWith('http://') || imageContent.startsWith('https://');

    const imageMessage: UserModelMessage = {
      role: 'user',
      content: [
        isUrl
          ? { type: 'image' as const, image: new URL(imageContent) }
          : { type: 'image' as const, image: imageContent },
        { type: 'text' as const, text: textInstruction },
      ],
    };

    const systemMessages = ChatRequestProcessor.generateSystemMessages(
      undefined,
      undefined,
      this.colorTheme,
      this.colorMode
    );

    const modelInstance = this.modelService.createModelInstance();

    const result = await generateText({
      model: modelInstance.model,
      temperature: modelInstance.config.temperature,
      messages: [...systemMessages, imageMessage],
    });

    const { d2Code, textContent } = this.extractD2CodeAndText(result.text);

    const inputTokens = result.usage?.inputTokens || 0;
    const outputTokens = result.usage?.outputTokens || 0;
    const cachedInputTokens = result.usage?.cachedInputTokens || 0;
    const cacheWriteInputTokens =
      (result as GenerateTextResultWithMetadata).experimental_providerMetadata?.anthropic?.cacheCreationInputTokens || 0;

    const usage = result.usage
      ? {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: inputTokens + cachedInputTokens + cacheWriteInputTokens + outputTokens,
          cachedInputTokens,
          cacheWriteInputTokens,
        }
      : undefined;

    if (!d2Code && textContent) {
      return { success: true, text: textContent, usage };
    }

    if (!d2Code) {
      return {
        success: false,
        error: "Failed to extract D2 code from response",
        details: "The AI response did not contain valid D2 code blocks.",
        text: textContent || undefined,
        usage,
      };
    }

    return { success: true, d2Code, text: textContent || undefined, usage };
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
      const mockResult = MockResponseService.generateNonStreamingMockResponse(enhancedPrompt);
      const { d2Code, textContent } = this.extractD2CodeAndText(mockResult.text);

      // If there's no D2 code, return text-only response (e.g., clarifying questions)
      if (!d2Code) {
        return {
          success: true,
          text: textContent || undefined
        };
      }

      const compilationResult: D2CompilationResult = await compileD2ServerSide(d2Code);

      if (compilationResult.error) {
        console.error("Mock D2 compilation error:", compilationResult.error);
        return {
          success: false,
          error: "Failed to compile D2 code",
          details: compilationResult.details || compilationResult.error,
          d2Code,
          text: textContent || undefined
        };
      }

      return {
        success: true,
        svg: compilationResult.svg,
        d2Code,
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

