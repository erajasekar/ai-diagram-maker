/**
 * API Route: Credit Details
 * 
 * Detailed credit information for user display.
 * Used by SWR for dashboard and credit display components.
 */

import { getUserId } from "@/lib/server/unified-auth";
import { SimpleCreditValidationService } from "@/lib/server/credit-validation-simple";
import { getUserCreditBalance } from "@/prisma/creditFunctions";
import { getUserPlanDetails, getUserExportCapabilities } from "@/prisma/subscriptionFunctions";
import { subscriptionPlanQualifiesForBasicCreditWarnings } from "@/lib/credit-warning-plan";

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
    const [{ planName }, exportCapabilities] = await Promise.all([
      getUserPlanDetails(userId),
      getUserExportCapabilities(userId),
    ]);
    const isBasicPlan = subscriptionPlanQualifiesForBasicCreditWarnings(planName);
    
    return Response.json({
      hasCredits,
      remainingCredits,
      totalCredits,
      usedCredits,
      planName,
      isBasicPlan,
      exportCapabilities,
      lastUpdated: new Date().toISOString()
    });

  } catch (error) {
    console.error("Error in credit details API:", error);

    // Auth not ready or invalid — return 401 so client can show loading/retry instead of "0 credits"
    const message = error instanceof Error ? error.message : String(error);
    if (message === "Unauthorized" || message.includes("Unauthorized")) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Other errors — 500 so client doesn't treat as valid "0 credits"
    return Response.json(
      { error: "Unable to fetch credit details" },
      { status: 500 }
    );
  }
}
