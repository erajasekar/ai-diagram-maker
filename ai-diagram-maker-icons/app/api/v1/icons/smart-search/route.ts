import { NextRequest, NextResponse } from "next/server";
import { SmartSearchRequestSchema, ErrorCode } from "@/lib/types/api";
import { smartIconSearch } from "@/lib/services/smart-icon-search";
import { validateApiKey } from "@/lib/utils/auth";
import { createErrorResponse } from "@/lib/utils/errors";
import { ZodError } from "zod";

/**
 * POST /api/v1/icons/smart-search
 * AI-powered smart icon search with LLM-based selection
 * 
 * Requires API key authentication via x-api-key header
 * 
 * Process:
 * 1. Performs regular fuzzy search to get topK results
 * 2. Uses LLM to intelligently select the best icon based on context
 * 3. Returns single best icon that matches query and context
 * 
 * Request body:
 * {
 *   "query": "database",           // required: search query
 *   "category": "aws",              // optional: filter by category
 *   "source": "terrastruct",        // optional: filter by source
 *   "topK": 10,                     // optional: number of results to fetch before LLM selection (default: 10, max: 20)
 *   "context": {                    // optional: free-form context for LLM
 *     "diagramTitle": "AWS Architecture",
 *     "parentNode": "VPC",
 *     "description": "Need storage for user data",
 *     // ... any other contextual information
 *   }
 * }
 * 
 * Response:
 * {
 *   "icons": [Icon],  // Single best icon selected by LLM
 *   "total": 1,
 *   "query": "database",
 *   "took": 156.7      // Total time in ms (includes search + LLM)
 * }
 * 
 * Headers:
 * - X-API-Version: v1
 * - X-API-Spec: /specs/openapi-v1.yaml
 * - X-Response-Time: Response time in milliseconds
 * - X-LLM-Used: Which LLM provider was used (if applicable)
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

    // Validate request against schema
    const validationResult = SmartSearchRequestSchema.safeParse(body);
    
    if (!validationResult.success) {
      const zodError = validationResult.error as ZodError;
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

    const smartSearchRequest = validationResult.data;

    // Perform smart search with LLM
    const result = await smartIconSearch(smartSearchRequest);

    // Build response headers
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-API-Version": "v1",
      "X-API-Spec": "/specs/openapi-v1.yaml",
      "X-Response-Time": `${result.took}ms`,
    };

    // Add LLM provider header if available
    if (result.llmProvider) {
      headers["X-LLM-Used"] = result.llmProvider;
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
