import { NextRequest, NextResponse } from "next/server";
import { SearchRequestSchema, ErrorCode } from "@/lib/types/api";
import { iconSearch } from "@/lib/services/icon-search";
import { validateApiKey } from "@/lib/utils/auth";
import { createErrorResponse } from "@/lib/utils/errors";
import { ZodError } from "zod";

/**
 * POST /api/v1/icons/search
 * Search for icons by query with optional filters
 * 
 * Requires API key authentication via x-api-key header
 * 
 * Query searches across: name, keywords, and subcategory (fuzzy matched)
 * 
 * Request body:
 * {
 *   "query": "database server",  // searches name, keywords, subcategory
 *   "category": "database",      // optional filter
 *   "source": "terrastruct",     // optional filter - see priority behavior below
 *   "limit": 10,                 // optional, default 20
 *   "offset": 0                  // optional, default 0
 * }
 * 
 * Source Priority Behavior:
 * - If "source" is specified: searches only that source
 * - If "source" is omitted: uses priority order (custom -> terrastruct -> local)
 *   Returns results from first source with matches
 * 
 * Note: subcategory is NOT a filter parameter - it's automatically searched
 * 
 * Response:
 * {
 *   "icons": [...],
 *   "total": 42,
 *   "query": "database server",
 *   "took": 3.2
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // T032: API key authentication
    if (!validateApiKey(request)) {
      return createErrorResponse(
        ErrorCode.UNAUTHORIZED,
        "Invalid or missing API key",
        401,
        { header: "x-api-key", required: true }
      );
    }

    // T033: Request validation with Zod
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
    const validationResult = SearchRequestSchema.safeParse(body);
    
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

    const searchRequest = validationResult.data;

    // T035: Performance timing (built into search service)
    const result = await iconSearch.search(searchRequest);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "X-API-Version": "v1",
        "X-API-Spec": "/specs/openapi-v1.yaml",
        "X-Response-Time": `${result.took}ms`,
      },
    });

  } catch (error) {
    // T034: Error handling - 500 Internal Error
    console.error("[API /api/v1/icons/search] Internal error:", error);
    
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
