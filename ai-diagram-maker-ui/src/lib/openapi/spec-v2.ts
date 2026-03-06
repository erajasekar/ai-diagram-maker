import { OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";
import { registry } from "./registry";

// Import schemas to trigger their registration with the registry
import "./schemas/v2";

registry.registerPath({
  method: "post",
  path: "/api/v2/diagrams/generate",
  summary: "Generate a diagram",
  description:
    "Generates a D2 diagram (SVG + source code) from multiple input types — natural language text, ASCII art, JSON, or an image. Optimised for MCP server usage.",
  tags: ["Diagrams"],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: {
            $ref: "#/components/schemas/GenerateDiagramV2Request",
          },
        },
      },
    },
  },
  responses: {
    200: {
      description: "Diagram generated successfully.",
      content: {
        "application/json": {
          schema: {
            $ref: "#/components/schemas/GenerateDiagramV2Response",
          },
        },
      },
    },
    400: {
      description: "Bad Request — invalid or missing input fields.",
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ErrorResponse" },
        },
      },
    },
    401: {
      description:
        "Unauthorized — missing or invalid API key. Provide your key via `Authorization: Bearer <api_key>`.",
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ErrorResponse" },
        },
      },
    },
    402: {
      description: "Payment Required — account has insufficient credits.",
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ErrorResponse" },
        },
      },
    },
    422: {
      description:
        "Unprocessable Entity — the AI generated D2 code that failed to compile.",
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ErrorResponse" },
        },
      },
    },
    429: {
      description: "Too Many Requests — rate limit exceeded.",
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/RateLimitError" },
        },
      },
    },
    500: {
      description: "Internal Server Error — unexpected failure.",
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/ErrorResponse" },
        },
      },
    },
  },
});

export function generateV2OpenAPISpec() {
  const generator = new OpenApiGeneratorV31(registry.definitions);

  return generator.generateDocument({
    openapi: "3.1.0",
    info: {
      title: "AI Diagram Maker API",
      version: "2.0.0",
      description:
        "Generate D2 diagrams from natural language, ASCII art, JSON, or images. Designed for use with MCP servers and direct API integrations.",
      contact: {
        url: "https://aidiagrammaker.com",
      },
    },
    servers: [
      {
        url: "https://aidiagrammaker.com",
        description: "Production",
      },
      {
        url: "http://localhost:3000",
        description: "Local development",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description:
            "API key obtained from your account dashboard. Pass as `Authorization: Bearer <api_key>`.",
        },
      },
    },
  });
}
