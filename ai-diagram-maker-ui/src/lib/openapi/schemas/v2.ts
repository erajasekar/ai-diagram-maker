import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { registry } from "../registry";

extendZodWithOpenApi(z);

// -------------------------------------------------------------------------
// Common schemas
// -------------------------------------------------------------------------

export const ErrorResponseSchema = registry.register(
  "ErrorResponse",
  z.object({
    success: z.literal(false).openapi({ example: false }),
    error: z.string().openapi({ example: "Invalid request" }),
    details: z.string().optional().openapi({
      example: "content is required and must be a non-empty string",
    }),
  })
);

export const RateLimitErrorSchema = registry.register(
  "RateLimitError",
  z.object({
    success: z.literal(false).openapi({ example: false }),
    error: z.literal("Rate limit exceeded").openapi({ example: "Rate limit exceeded" }),
    details: z.string().openapi({ example: "Maximum 100 requests per day exceeded." }),
    rateLimitError: z.object({
      limit: z.number().openapi({ example: 100 }),
      remaining: z.number().openapi({ example: 0 }),
      resetAt: z.string().openapi({ example: "2026-03-07T00:00:00.000Z" }),
      retryAfter: z.number().openapi({ example: 3600 }),
    }),
  })
);

// -------------------------------------------------------------------------
// Token usage schema (shared across responses)
// -------------------------------------------------------------------------

const TokenUsageSchema = z.object({
  promptTokens: z.number().openapi({ example: 1200 }),
  completionTokens: z.number().openapi({ example: 450 }),
  cachedInputTokens: z.number().optional().openapi({ example: 0 }),
  cacheWriteInputTokens: z.number().optional().openapi({ example: 0 }),
  totalTokens: z.number().openapi({ example: 1650 }),
});

// -------------------------------------------------------------------------
// POST /api/v2/diagrams/generate
// -------------------------------------------------------------------------

const GenerateDiagramV2OptionsSchema = registry.register(
  "GenerateDiagramV2Options",
  z
    .object({
      saveDiagramEnabled: z.boolean().optional().openapi({
        description:
          "When `true`, persists the diagram to the user's workspace and returns `diagramUrl` in the response.",
        example: false,
      }),
      workspaceId: z.string().optional().openapi({
        description:
          "Target workspace ID when saving. Defaults to the user's current workspace if omitted.",
        example: "uuid-here",
      }),
      useMock: z.boolean().optional().openapi({
        description:
          "When `true`, returns a mock diagram response instead of calling the AI model. Useful for development and testing.",
        example: false,
      }),
      isIconEnabled: z.boolean().optional().openapi({
        description: "Whether to include icons in the generated diagram.",
        example: false,
      }),
      debug: z.boolean().optional().openapi({
        description:
          "When `true`, the response includes the generated D2 source code. On compilation failure, the D2 code and full error details are also returned.",
        example: false,
      }),
      colorTheme: z.string().optional().openapi({
        description: "Color theme ID to apply to the diagram.",
        example: "default",
      }),
      colorMode: z
        .enum(["light", "dark"])
        .optional()
        .openapi({
          description: "Rendering color mode.",
          example: "light",
        }),
    })
    .optional()
    .openapi({ description: "Optional settings for diagram generation and saving." })
);

export const GenerateDiagramV2RequestSchema = registry.register(
  "GenerateDiagramV2Request",
  z
    .object({
      inputType: z
        .enum(["text", "ascii", "json", "image", "mermaid"])
        .optional()
        .openapi({
          description:
            "Type of input being provided. Defaults to `text` when omitted.",
          example: "text",
        }),
      content: z.string().min(1).openapi({
        description:
          "The main input content. For `text`: a natural-language prompt. For `ascii`: raw ASCII art. For `json`: a JSON string. For `image`: a public URL or base64 data URI (`data:image/...;base64,...`). For `mermaid`: a Mermaid diagram definition to convert to D2.",
        example:
          "Create a microservices architecture with API gateway, auth service, and database",
      }),
      browserFingerprint: z.string().optional().openapi({
        description:
          "Browser fingerprint used for per-browser rate limiting. If omitted, the API falls back to a per-user rate limit key.",
        example: "9f2c2d5b4b0d7a3e",
      }),
      prompt: z.string().optional().openapi({
        description:
          "Optional additional instruction to accompany `ascii`, `json`, or `image` inputs. For `text` inputs this is merged with `content`.",
        example: "Make the layout left-to-right",
      }),
      diagramType: z
        .enum([
          "flowchart",
          "sequence",
          "erd",
          "system_architecture",
          "network_architecture",
          "uml",
          "mindmap",
          "workflow",
        ])
        .optional()
        .openapi({
          description: "Preferred diagram type.",
          example: "system_architecture",
        }),
      format: z
        .enum(["svg", "png"])
        .optional()
        .openapi({
          description:
            "Output format. `png` returns a base64-encoded PNG string. `svg` returns the raw SVG markup. Defaults to `png`.",
          example: "png",
        }),
      options: GenerateDiagramV2OptionsSchema,
    })
    .openapi({ description: "Request body for the v2 diagram generation endpoint." })
);

export const GenerateDiagramV2ResponseSchema = registry.register(
  "GenerateDiagramV2Response",
  z.object({
    success: z.literal(true).openapi({ example: true }),
    svg: z.string().optional().openapi({
      description: "Generated SVG diagram string. Present only when `format=svg`.",
      example: "<svg xmlns='http://www.w3.org/2000/svg'>...</svg>",
    }),
    png: z.string().optional().openapi({
      description:
        "Base64-encoded PNG of the diagram (no data URI prefix). Present only when `format=png` (the default).",
      example: "iVBORw0KGgoAAAANS...",
    }),
    text: z.string().openapi({
      description: "LLM explanation text (D2 code blocks removed).",
      example: "Here is a simple system architecture diagram...",
    }),
    diagramUrl: z.string().optional().openapi({
      description:
        "URL to open the saved diagram in the editor. Present only when `options.saveDiagramEnabled` was `true`.",
      example: "/diagram/abc123",
    }),
    d2Code: z.string().optional().openapi({
      description:
        "Generated D2 source code. Present only when `options.debug` is `true`.",
      example: "direction: right\nAPI Gateway -> Auth Service\nAPI Gateway -> Database",
    }),
    usage: TokenUsageSchema.optional().openapi({
      description: "Token usage breakdown for this request.",
    }),
    modelUsed: z.string().optional().openapi({
      description: "Identifier of the AI model that generated the diagram.",
      example: "claude-3-5-sonnet-20241022",
    }),
  })
);
