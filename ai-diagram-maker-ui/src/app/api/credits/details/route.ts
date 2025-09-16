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
    
    // Get detailed credit information
    const [hasCredits, remainingCredits] = await Promise.all([
      SimpleCreditValidationService.hasCreditsRemaining(userId),
      SimpleCreditValidationService.getRemainingCreditsCount(userId)
    ]);
    
    // For total credits, we'd need to query the plan limit
    // For now, we'll calculate it from remaining + used
    // This could be optimized with the boolean field approach
    
    return Response.json({
      hasCredits,
      remainingCredits,
      totalCredits: remainingCredits > 0 ? remainingCredits : 0, // Simplified for now
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    console.error("Error in credit details API:", error);
    
    // Return fallback data on error
    return Response.json({
      hasCredits: true,
      remainingCredits: 0,
      totalCredits: 0,
      error: "Unable to fetch credit details"
    }, { status: 200 });
  }
}
