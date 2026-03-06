/**
 * API Route: /api/v2/diagrams/generate
 *
 * MCP-oriented diagram generation endpoint.
 * Supports multiple input types: text, ascii, json, image.
 * Authenticates exclusively via API key in the Authorization header.
 * No browser fingerprint or CORS browser logic.
 *
 * Version: v2
 */

import { getUserIdFromRequest } from "@/lib/server/unified-auth";
import { generateDiagramFromPrompt, type DiagramInputType } from "@/lib/server/diagram-generation-service";
import { createDiagramConversation } from "@/prisma/diagramFunctions";
import { calculateAICredits } from "@/lib/pricing/model-pricing";
import { NextResponse } from "next/server";

export const maxDuration = 60;

export type { DiagramInputType };

export interface GenerateDiagramRequestV2 {
  /**
   * Type of input being provided.
   * - text: plain natural language prompt
   * - ascii: ASCII art / text-based diagram to convert
   * - json: JSON structure to visualise as a diagram
   * - image: image URL or base64 data URI to convert to a diagram
   * Defaults to "text" when omitted.
   */
  inputType?: DiagramInputType;

  /**
   * The main input content.
   * - text:  the prompt text
   * - ascii: raw ASCII diagram
   * - json:  JSON string or stringified object
   * - image: publicly accessible URL or base64 data URI (data:image/...;base64,...)
   */
  content: string;

  /**
   * Optional additional instruction to accompany ascii / json / image inputs.
   * For text inputs this is merged with content.
   */
  prompt?: string;

  /** Preferred diagram type (flowchart, sequence, erd, etc.) */
  diagramType?: string;

  /** Whether to include icons in the generated diagram */
  isIconEnabled?: boolean;

  /** Color theme ID to apply */
  colorTheme?: string;

  /** Rendering color mode */
  colorMode?: "light" | "dark";
}

const VALID_INPUT_TYPES: DiagramInputType[] = ["text", "ascii", "json", "image"];

export async function POST(req: Request) {
  const startTime = Date.now();

  try {
    // Authenticate — API key required (session auth is still accepted as a fallback)
    const auth = await getUserIdFromRequest();

    if (!auth) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          details:
            "Valid API key required. Provide your key via the Authorization header: 'Authorization: Bearer <api_key>'",
        },
        { status: 401 }
      );
    }

    console.log("=== V2 Diagram Generation Request ===");
    console.log("Auth source:", auth.source);
    console.log("User ID:", auth.userId);

    let body: GenerateDiagramRequestV2;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request",
          details: "Request body must be valid JSON",
        },
        { status: 400 }
      );
    }

    // --- Validation ---

    const inputType: DiagramInputType = body.inputType ?? "text";

    if (!VALID_INPUT_TYPES.includes(inputType)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request",
          details: `inputType must be one of: ${VALID_INPUT_TYPES.join(", ")}`,
        },
        { status: 400 }
      );
    }

    if (!body.content || typeof body.content !== "string" || body.content.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request",
          details: "content is required and must be a non-empty string",
        },
        { status: 400 }
      );
    }

    if (inputType === "image") {
      const isUrl = body.content.startsWith("http://") || body.content.startsWith("https://");
      const isDataUri = body.content.startsWith("data:image/");
      if (!isUrl && !isDataUri) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid request",
            details:
              "For inputType 'image', content must be a valid URL (http/https) or a base64 data URI (data:image/...;base64,...)",
          },
          { status: 400 }
        );
      }
    }

    if (inputType === "json") {
      try {
        JSON.parse(body.content);
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid request",
            details: "For inputType 'json', content must be valid JSON",
          },
          { status: 400 }
        );
      }
    }

    if (body.diagramType !== undefined && typeof body.diagramType !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request",
          details: "diagramType must be a string",
        },
        { status: 400 }
      );
    }

    console.log("Input type:", inputType);
    console.log("Content length:", body.content.length);
    console.log("Diagram type:", body.diagramType ?? "unspecified");

    // --- Generate diagram ---
    const result = await generateDiagramFromPrompt({
      userPrompt: body.content,
      inputType,
      additionalPrompt: body.prompt,
      diagramType: body.diagramType,
      userId: auth.userId,
      colorTheme: body.colorTheme,
      colorMode: body.colorMode,
    });

    // --- Error responses ---
    if (!result.success) {
      let statusCode = 500;

      if (result.error === "Insufficient credits") {
        statusCode = 402;
      } else if (result.rateLimitError) {
        statusCode = 429;
      } else if (result.error === "Failed to compile D2 code") {
        statusCode = 422;

        console.error("=== D2 Compilation Error ===");
        console.error("Error:", result.error);
        console.error("Details:", result.details);
        if (result.d2Code) {
          console.error("D2 Code that failed:\n", result.d2Code);
        }
      }

      return NextResponse.json(result, { status: statusCode });
    }

    // --- Success: track usage & credits ---
    console.log("=== V2 Diagram Generation Successful ===");
    console.log("SVG length:", result.svg?.length ?? 0);
    console.log("D2 code length:", result.d2Code?.length ?? 0);

    if (result.usage && result.usage.totalTokens > 0) {
      const creditCalculation = calculateAICredits(
        result.modelUsed ?? "unknown",
        result.usage.promptTokens,
        result.usage.completionTokens,
        result.usage.cachedInputTokens ?? 0,
        result.usage.cacheWriteInputTokens ?? 0
      );

      const processingTime = Date.now() - startTime;

      try {
        await createDiagramConversation({
          userId: auth.userId,
          diagramId: undefined,
          workspaceId: undefined,
          prompt: body.content,
          llmResponse: result.text,
          conversationType: "text",
          isIconEnabled: body.isIconEnabled ?? false,
          inputTokens: result.usage.promptTokens,
          outputTokens: result.usage.completionTokens,
          cachedInputTokens: result.usage.cachedInputTokens ?? 0,
          cacheWriteInputTokens: result.usage.cacheWriteInputTokens ?? 0,
          totalTokens: result.usage.totalTokens,
          creditsUsed: creditCalculation.credits,
          costUsd: creditCalculation.costUsd,
          modelUsed: result.modelUsed,
          processingTime,
          errorMessage: undefined,
        });

        console.log("Conversation record created and credits updated:", {
          credits: creditCalculation.credits,
          costUsd: creditCalculation.costUsd,
          processingTime,
        });
      } catch (error) {
        console.error("Failed to create conversation record:", error);
      }
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("V2 diagram generation API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    endpoint: "/api/v2/diagrams/generate",
    version: "v2",
    method: "POST",
    description: "Generate D2 diagrams from multiple input types — optimised for MCP server usage",
    authentication: "API key via Authorization header: 'Authorization: Bearer <api_key>'",
    requestBody: {
      inputType:
        "string (optional, default: 'text') — one of: text | ascii | json | image",
      content:
        "string (required) — the input: plain prompt, ASCII art, JSON string, image URL, or base64 data URI",
      prompt:
        "string (optional) — additional instruction to accompany ascii / json / image inputs",
      diagramType:
        "string (optional) — preferred diagram type: flowchart | sequence | erd | system_architecture | network_architecture | uml",
      isIconEnabled: "boolean (optional) — include icons in the diagram",
      colorTheme: "string (optional) — color theme ID",
      colorMode: "string (optional) — 'light' or 'dark'",
    },
    response: {
      success: "boolean — whether generation succeeded",
      svg: "string — generated SVG diagram (on success)",
      d2Code: "string — generated D2 code (on success)",
      text: "string — LLM explanation text (on success)",
      error: "string — error message (on failure)",
      details: "string — detailed error information (on failure)",
      usage: "object — token usage breakdown",
      modelUsed: "string — AI model identifier used",
    },
    statusCodes: {
      200: "Success",
      400: "Bad Request — invalid input",
      401: "Unauthorized — missing or invalid API key",
      402: "Payment Required — insufficient credits",
      422: "Unprocessable Entity — D2 code compilation failed",
      429: "Too Many Requests — rate limit exceeded",
      500: "Internal Server Error",
    },
    examples: {
      text: {
        inputType: "text",
        content: "Create a microservices architecture with API gateway, auth service, and database",
        diagramType: "system_architecture",
      },
      ascii: {
        inputType: "ascii",
        content: "[Web] --> [API] --> [DB]",
        prompt: "Make this a proper system architecture diagram with labels",
      },
      json: {
        inputType: "json",
        content: '{"users": {"id": "int", "name": "string"}, "orders": {"id": "int", "userId": "int"}}',
        prompt: "Generate an ERD from this schema",
        diagramType: "erd",
      },
      image: {
        inputType: "image",
        content: "https://example.com/whiteboard-photo.png",
        prompt: "Convert this whiteboard diagram to a clean D2 diagram",
      },
    },
  });
}
