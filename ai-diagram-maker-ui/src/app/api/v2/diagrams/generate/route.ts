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
import { getRateLimiter } from "@/lib/server/rate-limiter";
import { createDiagram, createDiagramConversation } from "@/prisma/diagramFunctions";
import { getCurrentWorkspace, findWorkspaceById } from "@/prisma/workspaceFunctions";
import { calculateAICredits } from "@/lib/pricing/model-pricing";
import { GenerateDiagramV2RequestSchema } from "@/lib/openapi/schemas/v2";
import { svgToPngBase64 } from "@/lib/server/svg-to-png";
import { generateDiagramTitle } from "@/lib/diagram-utils";
import { NextResponse } from "next/server";

export const maxDuration = 60;

const ALLOWED_ORIGINS = ["http://localhost:3000"];

function getCorsHeaders(requestOrigin: string | null): HeadersInit {
  const origin = requestOrigin && ALLOWED_ORIGINS.includes(requestOrigin) ? requestOrigin : "";
  if (!origin) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export async function OPTIONS(req: Request) {
  const origin = req.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

export type { DiagramInputType };

export async function POST(req: Request) {
  const startTime = Date.now();
  const corsHeaders = getCorsHeaders(req.headers.get("origin"));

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
        { status: 401, headers: { ...corsHeaders, "X-Browser-Fingerprint-Received": "false" } }
      );
    }

    console.log("=== V2 Diagram Generation Request ===");
    console.log("Auth source:", auth.source);
    console.log("User ID:", auth.userId);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request",
          details: "Request body must be valid JSON",
        },
        { status: 400, headers: { ...corsHeaders, "X-Browser-Fingerprint-Received": "false" } }
      );
    }

    // --- Validation via shared Zod schema ---

    const parsed = GenerateDiagramV2RequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          success: false,
          error: "Invalid request",
          details: firstIssue
            ? `${firstIssue.path.join(".") || "body"}: ${firstIssue.message}`
            : "Invalid request body",
        },
        { status: 400, headers: { ...corsHeaders, "X-Browser-Fingerprint-Received": "false" } }
      );
    }

    const body = parsed.data;
    const inputType: DiagramInputType = body.inputType ?? "text";
    const outputFormat = body.format ?? "png";

    const hasFingerprint = Boolean(body.browserFingerprint?.trim());
    const fingerprintHeader: Record<string, string> = {
      "X-Browser-Fingerprint-Received": hasFingerprint ? "true" : "false",
    };

    // Extra semantic validations that Zod cannot express in a single schema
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
          { status: 400, headers: { ...corsHeaders, ...fingerprintHeader } }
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
          { status: 400, headers: { ...corsHeaders, ...fingerprintHeader } }
        );
      }
    }

    console.log("Input type:", inputType);
    console.log("Content length:", body.content.length);
    console.log("Diagram type:", body.diagramType ?? "unspecified");
    console.log(
      "Browser fingerprint:",
      hasFingerprint ? `present (${body.browserFingerprint!.trim().slice(0, 8)}...)` : "not provided"
    );

    const opts = body.options ?? {};
    const useMock = opts.useMock ?? false;
    const debug = opts.debug ?? false;
    const isIconEnabled = opts.isIconEnabled ?? false;
    const colorTheme = opts.colorTheme;
    const colorMode = opts.colorMode;
    // Save is opt-in only — must be explicitly true to persist diagram to workspace
    const saveDiagramEnabled = opts.saveDiagramEnabled === true;

    // --- Rate limiting (match v1: only when browserFingerprint is present) ---
    const fingerprint = body.browserFingerprint?.trim() ? body.browserFingerprint.trim() : undefined;
    const rateLimiter = getRateLimiter();
    let rateLimitHeaders: Record<string, string> = {};

    if (fingerprint) {
      const rateLimitResult = await rateLimiter.checkRateLimit(fingerprint);
      if (!rateLimitResult.allowed) {
        return NextResponse.json(
          {
            success: false,
            error: "Rate limit exceeded",
            details: `Maximum ${rateLimitResult.total} requests per day exceeded. Please try again after ${rateLimitResult.resetAt.toISOString()}`,
            rateLimitError: {
              limit: rateLimitResult.total,
              remaining: rateLimitResult.remaining,
              resetAt: rateLimitResult.resetAt.toISOString(),
              retryAfter: Math.ceil((rateLimitResult.resetAt.getTime() - Date.now()) / 1000),
            },
          },
          {
            status: 429,
            headers: {
              ...corsHeaders,
              ...fingerprintHeader,
              "X-RateLimit-Limit": rateLimitResult.total.toString(),
              "X-RateLimit-Remaining": rateLimitResult.remaining.toString(),
              "X-RateLimit-Reset": rateLimitResult.resetAt.toISOString(),
              "Retry-After": Math.ceil((rateLimitResult.resetAt.getTime() - Date.now()) / 1000).toString(),
            },
          }
        );
      }

      // Mirror v1: include headers on success when fingerprint provided
      try {
        const status = await rateLimiter.getRateLimitStatus(fingerprint);
        rateLimitHeaders = {
          "X-RateLimit-Limit": status.total.toString(),
          "X-RateLimit-Remaining": status.remaining.toString(),
          "X-RateLimit-Reset": status.resetAt.toISOString(),
        };
      } catch {
        // ignore
      }
    }

    // --- Generate diagram ---
    const result = await generateDiagramFromPrompt({
      userPrompt: body.content,
      inputType,
      additionalPrompt: body.prompt,
      diagramType: body.diagramType,
      userId: auth.userId,
      browserFingerprint: body.browserFingerprint,
      colorTheme,
      colorMode,
      useMock,
      isIconEnabled,
      layout: 'elk',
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

        // Track credits and record error conversation even on compilation failure,
        // mirroring the client-side errorMessage format: error + fenced D2 code block
        if (result.usage && result.usage.totalTokens > 0) {
          const compilationError = result.details || result.error;
          const errorMessage = result.d2Code
            ? `${compilationError}\n\n\`\`\`d2\n${result.d2Code}\n\`\`\``
            : compilationError;

          try {
            const creditCalculation = calculateAICredits(
              result.modelUsed ?? "unknown",
              result.usage.promptTokens,
              result.usage.completionTokens,
              result.usage.cachedInputTokens ?? 0,
              result.usage.cacheWriteInputTokens ?? 0,
            );
            await createDiagramConversation({
              userId: auth.userId,
              diagramId: undefined,
              workspaceId: undefined,
              prompt: body.content,
              llmResponse: undefined,
              conversationType: "text",
              isIconEnabled: opts.isIconEnabled ?? false,
              inputTokens: result.usage.promptTokens,
              outputTokens: result.usage.completionTokens,
              cachedInputTokens: result.usage.cachedInputTokens ?? 0,
              cacheWriteInputTokens: result.usage.cacheWriteInputTokens ?? 0,
              totalTokens: result.usage.totalTokens,
              creditsUsed: creditCalculation.credits,
              costUsd: creditCalculation.costUsd,
              modelUsed: result.modelUsed,
              processingTime: Date.now() - startTime,
              errorMessage,
            });
            console.log("Compilation error conversation record created with credits tracked.");
          } catch (e) {
            console.error("Failed to create error conversation record:", e);
          }
        }
      }

      // d2Code is only exposed in debug mode. `details` is always included for
      // Insufficient credits (safe, user-facing); other failures include details only when debug.
      const exposeErrorDetails =
        result.details !== undefined &&
        (debug || result.error === "Insufficient credits");
      const errorResponse = {
        success: result.success,
        error: result.error,
        ...(result.rateLimitError ? { rateLimitError: result.rateLimitError } : {}),
        ...(exposeErrorDetails ? { details: result.details } : {}),
        ...(debug && result.d2Code ? { d2Code: result.d2Code } : {}),
      };

      return NextResponse.json(errorResponse, { status: statusCode, headers: { ...corsHeaders, ...fingerprintHeader } });
    }

    // --- Success: track usage & credits ---
    console.log("=== V2 Diagram Generation Successful ===");
    console.log("SVG length:", result.svg?.length ?? 0);
    console.log("Output format:", outputFormat);

    let diagramId: string | undefined;
    let workspaceId: string | undefined;
    let diagramUrl: string | undefined;

    if (saveDiagramEnabled && result.d2Code) {
      try {
        let workspace = opts.workspaceId
          ? await findWorkspaceById(opts.workspaceId, auth.userId)
          : null;
        if (!workspace) {
          workspace = await getCurrentWorkspace(auth.userId);
        }

        if (workspace) {
          const title = generateDiagramTitle(body.content, result.d2Code);
          const diagram = await createDiagram({
            title,
            workspaceId: workspace.id,
            initialD2Code: result.d2Code,
            colorThemeId: opts.colorTheme ?? undefined,
            colorMode: opts.colorMode ?? undefined,
          });
          diagramId = diagram.id;
          workspaceId = workspace.id;
          diagramUrl = `/diagram/${diagram.id}`;
        }
      } catch (err) {
        console.error("Failed to save diagram:", err);
      }
    }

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
          diagramId,
          workspaceId,
          prompt: body.content,
          llmResponse: result.text,
          conversationType: "text",
          isIconEnabled: opts.isIconEnabled ?? false,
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

    // Build the success response.
    // d2Code is intentionally excluded from the public API unless debug mode is on.
    // The output diagram is either a raw SVG string or a base64-encoded PNG depending on `format`.
    let diagramField: { svg: string } | { png: string };
    if (outputFormat === "svg") {
      diagramField = { svg: result.svg! };
    } else {
      const png = await svgToPngBase64(result.svg!);
      diagramField = { png };
    }

    const successResponse = {
      success: true,
      ...diagramField,
      text: result.text,
      ...(diagramUrl != null ? { diagramUrl } : {}),
      ...(debug && result.d2Code ? { d2Code: result.d2Code } : {}),
      usage: result.usage,
      modelUsed: result.modelUsed,
    };

    return NextResponse.json(successResponse, { status: 200, headers: { ...corsHeaders, ...fingerprintHeader, ...rateLimitHeaders } });
  } catch (error) {
    console.error("V2 diagram generation API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function GET(req: Request) {
  const corsHeaders = getCorsHeaders(req.headers.get("origin"));
  return NextResponse.json({
    endpoint: "/api/v2/diagrams/generate",
    version: "v2",
    method: "POST",
    description: "Generate D2 diagrams from multiple input types — optimised for MCP server usage",
    authentication: "API key via Authorization header: 'Authorization: Bearer <api_key>'",
    requestBody: {
      inputType:
        "string (optional, default: 'text') — one of: text | ascii | json | image | mermaid",
      content:
        "string (required) — the input: plain prompt, ASCII art, JSON string, image URL, base64 data URI, or Mermaid diagram definition",
      prompt:
        "string (optional) — additional instruction to accompany ascii / json / image inputs",
      diagramType:
        "string (optional) — preferred diagram type: flowchart | sequence | erd | system_architecture | network_architecture | uml",
      format:
        "string (optional, default: 'png') — output format: 'png' returns base64-encoded PNG, 'svg' returns raw SVG markup",
      options: {
        saveDiagramEnabled:
          "boolean (optional) — when true, persists the diagram to the user's workspace and returns diagramUrl in the response",
        workspaceId:
          "string (optional) — target workspace ID when saving; defaults to user's current workspace if omitted",
        useMock:
          "boolean (optional) — when true, returns a mock diagram response instead of calling the AI model (useful for development/testing)",
        isIconEnabled: "boolean (optional) — when true, post-processes the generated D2 code to add icons to diagram nodes",
        debug:
          "boolean (optional) — when true, includes the generated D2 source code in the response; on compilation failure, also returns d2Code and full error details",
        colorTheme: "string (optional) — color theme ID",
        colorMode: "string (optional) — 'light' or 'dark'",
      },
    },
    response: {
      success: "boolean — whether generation succeeded",
      png: "string — base64-encoded PNG of the diagram (present when format='png', the default)",
      svg: "string — raw SVG markup (present when format='svg')",
      text: "string — LLM explanation text (on success)",
      diagramUrl:
        "string (optional) — URL to open the saved diagram; present only when options.saveDiagramEnabled was true",
      d2Code:
        "string (optional) — generated D2 source code; present only when options.debug is true",
      error: "string — error message (on failure)",
      details: "string (optional) — detailed error information; present on failure only when options.debug is true",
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
      textWithSave: {
        inputType: "text",
        content: "Create a flowchart for user login flow",
        diagramType: "flowchart",
        format: "png",
        options: { saveDiagramEnabled: true },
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
      mermaid: {
        inputType: "mermaid",
        content: "graph TD\n  A[Start] --> B{Decision}\n  B -->|Yes| C[Action]\n  B -->|No| D[End]",
        prompt: "Convert this Mermaid flowchart to a D2 diagram",
        diagramType: "flowchart",
      },
    },
  }, { headers: corsHeaders });
}
