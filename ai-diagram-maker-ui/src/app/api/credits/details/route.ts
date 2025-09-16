/**
 * API Route: Credit Details
 * 
 * Detailed credit information for user display.
 * Used by SWR for dashboard and credit display components.
 */

import { NextRequest } from "next/server";
import { getUserId } from "@/lib/server/session-utils";
import { SimpleCreditValidationService } from "@/lib/server/credit-validation-simple";

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const userId = await getUserId();
    
    // Get detailed credit information from a single query
    const remainingCredits = await SimpleCreditValidationService.getRemainingCreditsCount(userId);
    const hasCredits = remainingCredits > 0;
    
    return Response.json({
      hasCredits,
      remainingCredits,
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    console.error("Error in credit details API:", error);
    
    // Return fallback data on error
    return Response.json({
      hasCredits: true,
      remainingCredits: 0,
      error: "Unable to fetch credit details"
    }, { status: 200 });
  }
}
