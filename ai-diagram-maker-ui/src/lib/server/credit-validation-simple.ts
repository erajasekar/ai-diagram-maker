/**
 * Simple Credit Validation Service
 * 
 * Minimal implementation that just checks if user has remaining credits.
 * Optimized for database performance without complex caching.
 */

import { ChatErrorHandler } from "./chat-error-handler";
import { hasCreditsRemaining as checkCreditsRemaining, getRemainingCreditsCount as getCreditsCount } from "@/prisma/creditFunctions";

/**
 * Simple Credit Validation Service
 * Just checks if user has any credits remaining
 */
export class SimpleCreditValidationService {
  
  /**
   * Simple check: Does user have any credits remaining?
   * Single optimized database query
   */
  public static async hasCreditsRemaining(userId: string): Promise<boolean> {
    return await checkCreditsRemaining(userId);
  }

  /**
   * Get remaining credits count (for display purposes)
   */
  public static async getRemainingCreditsCount(userId: string): Promise<number> {
    return await getCreditsCount(userId);
  }

  /**
   * Create error response for no credits
   */
  public static createNoCreditsResponse(): Response {
    return ChatErrorHandler.createErrorResponse(
      new Error("No credits remaining"), 
      "Credit Validation",
      {
        statusCode: 402,
        errorCode: "NO_CREDITS_REMAINING",
        details: {
          message: "You have no credits remaining. Please upgrade your plan or purchase additional credits."
        }
      }
    );
  }
}

