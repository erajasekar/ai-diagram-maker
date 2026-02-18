import { NextRequest, NextResponse } from "next/server";
import { iconStorage } from "@/lib/services/icon-storage";
import { validateApiKey } from "@/lib/utils/auth";
import { createErrorResponse } from "@/lib/utils/errors";
import { ErrorCode } from "@/lib/types/api";

/**
 * GET /api/v1/icons/categories
 * List all icon categories with their icon counts
 * 
 * Requires API key authentication via x-api-key header
 * 
 * Response:
 * {
 *   "categories": [
 *     {
 *       "id": "database",
 *       "name": "Database",
 *       "iconCount": 42
 *     },
 *     {
 *       "id": "server",
 *       "name": "Server",
 *       "iconCount": 38
 *     }
 *   ],
 *   "total": 2
 * }
 */
export async function GET(request: NextRequest) {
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

    // List categories
    const categories = await iconStorage.listCategories();

    return NextResponse.json(
      {
        categories,
        total: categories.length,
      },
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "X-API-Version": "v1",
          "X-API-Spec": "/specs/openapi-v1.yaml",
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );

  } catch (error) {
    console.error("[API /api/v1/icons/categories] Internal error:", error);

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
