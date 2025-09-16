/**
 * API Route: Credit Check
 * 
 * Simple endpoint to check if user has any credits remaining.
 * Used by SWR for client-side UI state management.
 */

import { NextRequest } from "next/server";
import { getUserId } from "@/lib/server/session-utils";
import { SimpleCreditValidationService } from "@/lib/server/credit-validation-simple";

export async function GET(request: NextRequest) {
  try {
    // Get authenticated user
    const userId = await getUserId();
    
    // Simple credit check
    const hasCredits = await SimpleCreditValidationService.hasCreditsRemaining(userId);
    
    return Response.json({
      hasCredits,
      userId // For debugging (remove in production)
    });

  } catch (error) {
    console.error("Error in credit check API:", error);
    
    // Return optimistic result on error (better UX)
    return Response.json({
      hasCredits: true,
      error: "Unable to verify credits"
    }, { status: 200 }); // Don't return error status for SWR
  }
}
