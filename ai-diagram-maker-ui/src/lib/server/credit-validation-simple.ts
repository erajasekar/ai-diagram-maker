/**
 * Simple Credit Validation Service
 * 
 * Minimal implementation that just checks if user has remaining credits.
 * Optimized for database performance without complex caching.
 */

import { prismaClient } from "@/prisma/db";
import { ChatErrorHandler } from "./chat-error-handler";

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
    try {
      const result = await prismaClient.userCreditBalance.findUnique({
        where: { userId },
        select: {
          totalCreditsLimit: true,
          totalCreditsUsed: true,
          billingCycleEndDate: true
        }
      });

      if (!result) {
        console.log(`No credit balance found for user ${userId}`);
        return false;
      }

      // Check if billing cycle expired
      const now = new Date();
      if (now > result.billingCycleEndDate) {
        // Billing cycle expired - assume they have credits until reset
        // The actual reset will happen on next credit consumption
        return true;
      }

      // Simple calculation: remaining = limit - used
      const remainingCredits = Number(result.totalCreditsLimit) - Number(result.totalCreditsUsed);
      return remainingCredits > 0;

    } catch (error) {
      console.error("Error checking user credits:", error);
      return false; // Fail closed - no credits if error
    }
  }

  /**
   * Get remaining credits count (for display purposes)
   */
  public static async getRemainingCreditsCount(userId: string): Promise<number> {
    try {
      const result = await prismaClient.userCreditBalance.findUnique({
        where: { userId },
        select: {
          totalCreditsLimit: true,
          totalCreditsUsed: true,
          billingCycleEndDate: true
        }
      });

      if (!result) return 0;

      // Check if billing cycle expired
      const now = new Date();
      if (now > result.billingCycleEndDate) {
        // Return full limit if cycle expired (will reset on next consumption)
        return Number(result.totalCreditsLimit);
      }

      const remainingCredits = Number(result.totalCreditsLimit) - Number(result.totalCreditsUsed);
      return Math.max(0, remainingCredits);

    } catch (error) {
      console.error("Error getting remaining credits:", error);
      return 0;
    }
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

/**
 * Alternative with Boolean Field Optimization
 * Adds a computed boolean field to avoid calculation on each query
 */
export class BooleanOptimizedCreditValidation {
  
  /**
   * Ultra-fast credit check using boolean field
   * Requires adding hasCreditsRemaining boolean to UserCreditBalance table
   */
  public static async hasCreditsRemainingFast(userId: string): Promise<boolean> {
    try {
      const result = await prismaClient.userCreditBalance.findUnique({
        where: { userId },
        select: {
          hasCreditsRemaining: true, // This would be the new boolean field
          billingCycleEndDate: true
        }
      });

      if (!result) return false;

      // Check if billing cycle expired
      const now = new Date();
      if (now > result.billingCycleEndDate) {
        // Assume they have credits until reset
        return true;
      }

      // @ts-ignore - This field doesn't exist yet, just showing the concept
      return result.hasCreditsRemaining;

    } catch (error) {
      console.error("Error checking user credits:", error);
      return false;
    }
  }

  /**
   * Update the boolean field when credits are consumed
   * This would be called after updateUserCreditBalance
   */
  public static async updateHasCreditsFlag(userId: string): Promise<void> {
    try {
      // Get current state
      const balance = await prismaClient.userCreditBalance.findUnique({
        where: { userId },
        select: {
          totalCreditsLimit: true,
          totalCreditsUsed: true
        }
      });

      if (!balance) return;

      const hasCredits = Number(balance.totalCreditsLimit) > Number(balance.totalCreditsUsed);

      // Update the boolean field
      await prismaClient.userCreditBalance.update({
        where: { userId },
        data: {
          // @ts-ignore - This field doesn't exist yet
          hasCreditsRemaining: hasCredits
        }
      });

    } catch (error) {
      console.error("Error updating hasCredits flag:", error);
    }
  }
}
