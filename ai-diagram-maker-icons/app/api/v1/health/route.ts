import { NextResponse } from "next/server";
import { iconSearch } from "@/lib/services/icon-search";

/**
 * GET /api/v1/health
 * Health check endpoint - no authentication required
 * 
 * Returns service health status, version information, and basic statistics
 * 
 * Response:
 * {
 *   "status": "healthy",
 *   "timestamp": "2026-02-01T12:00:00Z",
 *   "version": {
 *     "current": "v1",
 *     "spec": "/specs/openapi-v1.yaml"
 *   },
 *   "icons": {
 *     "total": 523,
 *     "lastIndexed": "2026-02-01T11:00:00Z"
 *   }
 * }
 */
export async function GET() {
  try {
    const stats = await iconSearch.getStats();
    
    return NextResponse.json(
      {
        status: "healthy",
        timestamp: new Date().toISOString(),
        version: {
          current: "v1",
          spec: "/specs/openapi-v1.yaml",
        },
        icons: stats ? {
          total: stats.totalIcons,
          lastIndexed: stats.lastBuiltAt,
        } : null,
      },
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      }
    );
  } catch (error) {
    // Even if there's an error, return a response indicating unhealthy status
    console.error("[API /api/v1/health] Error:", error);
    
    return NextResponse.json(
      {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        error: (error as Error).message,
      },
      {
        status: 503,
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
  }
}
