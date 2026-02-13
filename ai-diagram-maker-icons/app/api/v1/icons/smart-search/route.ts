import { NextRequest, NextResponse } from "next/server";
import { 
  BatchSmartSearchRequestSchema,
  ErrorCode 
} from "@/lib/types/api";
import { batchSmartIconSearch } from "@/lib/services/smart-icon-search";
import { validateApiKey } from "@/lib/utils/auth";
import { createErrorResponse } from "@/lib/utils/errors";
import { ZodError } from "zod";

/**
 * POST /api/v1/icons/smart-search
 * AI-powered batch smart icon search with LLM-based selection
 * 
 * Requires API key authentication via x-api-key header
 * 
 * Process:
 * 1. Performs batch search for all node labels in parallel
 * 2. Uses LLM with structured output to select best icon for each node
 * 3. Returns icon mapping for all nodes with detailed metadata
 * 
 * The LLM considers:
 * - Overall diagram context and purpose
 * - Relationships between nodes
 * - Node-specific context (role, region, etc.)
 * - Platform consistency (AWS, Azure, GCP)
 * 
 * Request body:
 * {
 *   "nodes": [                      // required: array of nodes (1-50)
 *     {
 *       "id": "db1",
 *       "label": "database",
 *       "context": { "role": "primary", "region": "us-east-1" }  // optional single-level context
 *     }
 *   ],
 *   "diagramContext": {             // optional: single-level diagram context
 *     "title": "E-commerce Architecture",
 *     "platform": "aws",
 *     "environment": "production"
 *   },
 *   "topK": 10,                     // optional: per-node search limit (default: 10, max: 20)
 *   "category": "aws",              // optional: filter by category
 *   "source": "terrastruct"         // optional: filter by source
 * }
 * 
 * Response:
 * {
 *   "results": {
 *     "db1": { 
 *       "iconUrl": "https://...", 
 *       "iconName": "AWS RDS PostgreSQL", 
 *       "nodeLabel": "database",
 *       "iconId": "terrastruct-aws-rds-postgres-..."
 *     }
 *   },
 *   "metadata": {
 *     "totalNodes": 1,
 *     "successCount": 1,
 *     "llmProvider": "Anthropic Claude 3.5 Sonnet",
 *     "executionTimeMs": 420,
 *     "searchTimeMs": 180,
 *     "llmTimeMs": 240
 *   }
 * }
 * 
 * Headers:
 * - X-API-Version: v1
 * - X-API-Spec: /specs/openapi-v1.yaml
 * - X-Response-Time: Response time in milliseconds
 * - X-LLM-Used: LLM provider used for selection
 * - X-Batch-Size: Number of nodes processed
 * - X-Search-Time: Search time in milliseconds
 * - X-LLM-Time: LLM time in milliseconds
 */
export async function POST(request: NextRequest) {
  try {
    // API key authentication
    if (!validateApiKey(request)) {
      return createErrorResponse(
        ErrorCode.UNAUTHORIZED,
        "Invalid or missing API key",
        401,
        { header: "x-api-key", required: true }
      );
    }

    // Parse request body
    let body;
    try {
      body = await request.json();
    } catch (error) {
      return createErrorResponse(
        ErrorCode.INVALID_REQUEST,
        "Invalid JSON in request body",
        400,
        { parseError: (error as Error).message }
      );
    }

    // Validate batch request
    const validation = BatchSmartSearchRequestSchema.safeParse(body);
    
    if (!validation.success) {
      const zodError = validation.error as ZodError;
      return createErrorResponse(
        ErrorCode.INVALID_REQUEST,
        "Request validation failed",
        400,
        { 
          errors: zodError.errors.map(err => ({
            path: err.path.join("."),
            message: err.message,
          }))
        }
      );
    }

    const batchRequest = validation.data;

    console.log(`RAJA [API] Processing batch request with ${batchRequest.nodes.length} nodes`);

    // Perform batch smart search
    const result = await batchSmartIconSearch(batchRequest);

    // Build response headers
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-API-Version": "v1",
      "X-API-Spec": "/specs/openapi-v1.yaml",
      "X-Response-Time": `${result.metadata.executionTimeMs}ms`,
      "X-Batch-Size": result.metadata.totalNodes.toString(),
    };

    // Add optional headers
    if (result.metadata.llmProvider) {
      headers["X-LLM-Used"] = result.metadata.llmProvider;
    }
    if (result.metadata.searchTimeMs !== undefined) {
      headers["X-Search-Time"] = `${result.metadata.searchTimeMs}ms`;
    }
    if (result.metadata.llmTimeMs !== undefined) {
      headers["X-LLM-Time"] = `${result.metadata.llmTimeMs}ms`;
    }

    return NextResponse.json(result, {
      status: 200,
      headers,
    });

  } catch (error) {
    // Handle internal errors
    console.error("[API /api/v1/icons/smart-search] Internal error:", error);
    
    return createErrorResponse(
      ErrorCode.INTERNAL_ERROR,
      "An internal server error occurred",
      500,
      { 
        message: (error as Error).message,
        timestamp: new Date().toISOString(),
      }
    );
  }
}
