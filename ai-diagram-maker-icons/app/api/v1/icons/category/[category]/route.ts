import { NextRequest, NextResponse } from "next/server";
import { iconStorage } from "@/lib/services/icon-storage";
import { validateApiKey } from "@/lib/utils/auth";
import { createErrorResponse } from "@/lib/utils/errors";
import { ErrorCode } from "@/lib/types/api";
import { ICON_CATEGORIES, IconCategory } from "@/lib/types/icon";

/**
 * GET /api/v1/icons/category/{category}
 * Get all icons in a specific category
 * 
 * Requires API key authentication via x-api-key header
 * 
 * Path parameter:
 * - category: One of the valid icon categories (arrows, aws, azure, dev, emotions, essentials, gcp, icons, images, infra, social, tech)
 * 
 * Query parameters:
 * - subcategory (optional): Filter by subcategory
 * - limit (optional): Number of results to return (default: 50, max: 500)
 * - offset (optional): Number of results to skip (default: 0)
 * 
 * Response:
 * {
 *   "icons": [...],
 *   "category": "aws",
 *   "subcategory": "compute",
 *   "total": 42,
 *   "limit": 50,
 *   "offset": 0
 * }
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ category: string }> }
) {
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

    const params = await context.params;
    const category = params.category;

    // Validate category
    if (!ICON_CATEGORIES.includes(category as IconCategory)) {
      return createErrorResponse(
        ErrorCode.INVALID_REQUEST,
        `Invalid category: ${category}`,
        400,
        { 
          validCategories: ICON_CATEGORIES,
          provided: category
        }
      );
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const subcategory = searchParams.get("subcategory") || undefined;
    const limit = Math.min(
      parseInt(searchParams.get("limit") || "50"),
      500
    );
    const offset = parseInt(searchParams.get("offset") || "0");

    // Get all icons
    const allIcons = await iconStorage.getAllIcons();

    // Filter by category and optionally by subcategory
    let filteredIcons = allIcons.filter((icon) => icon.category === category);
    
    if (subcategory) {
      filteredIcons = filteredIcons.filter(
        (icon) => icon.subcategory === subcategory
      );
    }

    // Apply pagination
    const total = filteredIcons.length;
    const paginatedIcons = filteredIcons.slice(offset, offset + limit);

    return NextResponse.json(
      {
        icons: paginatedIcons,
        category,
        subcategory,
        total,
        limit,
        offset,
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
    console.error(`[API /api/v1/icons/category/${(await context.params).category}] Internal error:`, error);
    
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
