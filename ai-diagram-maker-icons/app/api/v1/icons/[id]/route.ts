import { NextRequest, NextResponse } from "next/server";
import { iconStorage } from "@/lib/services/icon-storage";
import { validateApiKey } from "@/lib/utils/auth";
import { createErrorResponse } from "@/lib/utils/errors";
import { ErrorCode } from "@/lib/types/api";

/**
 * GET /api/v1/icons/[id]
 * Retrieve a specific icon by its ID
 * 
 * Requires API key authentication via x-api-key header
 * 
 * Response:
 * {
 *   "id": "terrastruct-database-postgres-7f3a91",
 *   "name": "PostgreSQL Database",
 *   "keywords": ["database", "db", "postgres"],
 *   "category": "database",
 *   "storageSource": "terrastruct",
 *   "url": "https://icons.terrastruct.com/dev/postgresql.svg",
 *   "attribution": "Terrastruct",
 *   "license": "MIT",
 *   "importedAt": "2026-02-01T10:30:00Z"
 * }
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // T039: API key authentication
    if (!validateApiKey(request)) {
      return createErrorResponse(
        ErrorCode.UNAUTHORIZED,
        "Invalid or missing API key",
        401,
        { header: "x-api-key", required: true }
      );
    }

    // Get icon ID from URL params (await because params is now async in Next.js 15)
    const { id } = await params;

    // Validate ID format
    if (!id || typeof id !== "string") {
      return createErrorResponse(
        ErrorCode.INVALID_REQUEST,
        "Invalid icon ID format",
        400,
        { iconId: id }
      );
    }

    // T038: Lookup icon by ID
    const icon = await iconStorage.getIconById(id);

    if (!icon) {
      return createErrorResponse(
        ErrorCode.NOT_FOUND,
        `Icon with id '${id}' not found`,
        404,
        { iconId: id }
      );
    }

    return NextResponse.json(icon, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "X-API-Version": "v1",
        "X-API-Spec": "/specs/openapi-v1.yaml",
      },
    });

  } catch (error) {
    console.error(`[API /api/v1/icons/${(await params).id}] Internal error:`, error);
    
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
