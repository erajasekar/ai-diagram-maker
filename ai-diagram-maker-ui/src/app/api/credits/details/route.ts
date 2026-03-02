/**
 * API Route: Credit Details
 * 
 * Detailed credit information for user display.
 * Used by SWR for dashboard and credit display components.
 */

import { getUserId } from "@/lib/server/unified-auth";
import { SimpleCreditValidationService } from "@/lib/server/credit-validation-simple";
import { getUserCreditBalance } from "@/prisma/creditFunctions";

export async function GET() {
  try {
    // Get authenticated user
    const userId = await getUserId();
    
    // Get detailed credit information
    const remainingCredits = await SimpleCreditValidationService.getRemainingCreditsCount(userId);
    const hasCredits = remainingCredits > 0;
    const balance = await getUserCreditBalance(userId);
    const totalCredits = balance?.totalCreditsLimit ?? 0;
    const usedCredits = balance?.totalCreditsUsed ?? 0;
    
    return Response.json({
      hasCredits,
      remainingCredits,
      totalCredits,
      usedCredits,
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
