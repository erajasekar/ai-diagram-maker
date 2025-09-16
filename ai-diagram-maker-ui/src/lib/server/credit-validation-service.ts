/**
 * Credit Validation Service
 * 
 * Provides optimized credit validation and management for chat requests.
 * Minimizes database queries through efficient caching and early validation.
 */

import { getUserCreditBalance, updateUserCreditBalance } from "@/prisma/subscriptionFunctions";
import { ChatErrorHandler } from "./chat-error-handler";

export interface CreditValidationResult {
  isValid: boolean;
  remainingCredits: number;
  totalCreditsLimit: number;
  errorMessage?: string;
}

export interface CreditUsageContext {
  userId: string;
  creditsRequired: number;
  creditBalance?: UserCreditBalanceWithCache;
}

interface UserCreditBalanceWithCache {
  id: string;
  userId: string;
  billingCycleStartDate: Date;
  billingCycleEndDate: Date;
  planCreditsLimit: number;
  planCreditsUsed: number;
  topupCreditsAvailable: number;
  topupCreditsUsed: number;
  totalCreditsLimit: number;
  totalCreditsUsed: number;
  totalCostUsd: number;
  remainingCredits: number; // Computed field for convenience
  cachedAt: Date; // Timestamp when cached
}

/**
 * Credit Validation Service class
 */
export class CreditValidationService {
  private static readonly CACHE_DURATION_MS = 30000; // 30 seconds cache
  private static readonly DEFAULT_CHAT_CREDIT_COST = 1; // Default cost per chat message

  /**
   * Validate if user has sufficient credits for the operation
   * This is the main entry point that should be called before processing chat requests
   */
  public static async validateCreditsForUser(
    userId: string, 
    estimatedCredits: number = this.DEFAULT_CHAT_CREDIT_COST
  ): Promise<CreditValidationResult> {
    try {
      // Get user's current credit balance
      const creditBalance = await this.getUserCreditBalanceWithCache(userId);
      
      if (!creditBalance) {
        return {
          isValid: false,
          remainingCredits: 0,
          totalCreditsLimit: 0,
          errorMessage: "Credit balance not found. Please contact support."
        };
      }

      // Check if billing cycle has expired (should be handled by updateUserCreditBalance)
      const now = new Date();
      if (now > creditBalance.billingCycleEndDate) {
        // Billing cycle expired - need to refresh from database
        return this.validateCreditsForUser(userId, estimatedCredits);
      }

      const remainingCredits = creditBalance.remainingCredits;
      const hasEligibleCredits = remainingCredits >= estimatedCredits;

      if (!hasEligibleCredits) {
        return {
          isValid: false,
          remainingCredits,
          totalCreditsLimit: creditBalance.totalCreditsLimit,
          errorMessage: `Insufficient credits. You need ${estimatedCredits} credits but only have ${remainingCredits} remaining.`
        };
      }

      return {
        isValid: true,
        remainingCredits,
        totalCreditsLimit: creditBalance.totalCreditsLimit
      };

    } catch (error) {
      console.error("Error validating user credits:", error);
      return {
        isValid: false,
        remainingCredits: 0,
        totalCreditsLimit: 0,
        errorMessage: "Failed to validate credits. Please try again."
      };
    }
  }

  /**
   * Consume credits after successful AI operation
   * Should be called after the AI request is successfully processed
   */
  public static async consumeCredits(
    userId: string, 
    creditsUsed: number, 
    costUsd?: number
  ): Promise<void> {
    try {
      await updateUserCreditBalance(userId, creditsUsed, costUsd);
      
      // Clear any cached credit balance to ensure fresh data on next request
      this.clearCachedCreditBalance(userId);
      
    } catch (error) {
      console.error("Error consuming user credits:", error);
      throw new Error("Failed to update credit balance after usage");
    }
  }

  /**
   * Get user credit balance with simple in-memory caching
   * Reduces DB queries for the same user within the cache duration
   */
  private static async getUserCreditBalanceWithCache(
    userId: string
  ): Promise<UserCreditBalanceWithCache | null> {
    const cacheKey = `credit_balance_${userId}`;
    
    // Check if we have cached data (simple static cache for request lifecycle)
    const cached = this.getCachedCreditBalance(userId);
    if (cached && this.isCacheValid(cached.cachedAt)) {
      return cached;
    }

    // Fetch fresh data from database
    const freshBalance = await getUserCreditBalance(userId);
    if (!freshBalance) {
      return null;
    }

    // Transform and cache the result
    const balanceWithCache: UserCreditBalanceWithCache = {
      ...freshBalance,
      planCreditsLimit: Number(freshBalance.planCreditsLimit),
      planCreditsUsed: Number(freshBalance.planCreditsUsed),
      topupCreditsAvailable: Number(freshBalance.topupCreditsAvailable),
      topupCreditsUsed: Number(freshBalance.topupCreditsUsed),
      totalCreditsLimit: Number(freshBalance.totalCreditsLimit),
      totalCreditsUsed: Number(freshBalance.totalCreditsUsed),
      totalCostUsd: Number(freshBalance.totalCostUsd),
      remainingCredits: Number(freshBalance.totalCreditsLimit) - Number(freshBalance.totalCreditsUsed),
      cachedAt: new Date()
    };

    this.setCachedCreditBalance(userId, balanceWithCache);
    return balanceWithCache;
  }

  /**
   * Simple static cache implementation for request lifecycle
   * Note: This is a simple in-memory cache. For production scale, 
   * consider Redis or other distributed caching solutions.
   */
  private static creditBalanceCache = new Map<string, UserCreditBalanceWithCache>();

  private static getCachedCreditBalance(userId: string): UserCreditBalanceWithCache | undefined {
    return this.creditBalanceCache.get(userId);
  }

  private static setCachedCreditBalance(userId: string, balance: UserCreditBalanceWithCache): void {
    this.creditBalanceCache.set(userId, balance);
  }

  private static clearCachedCreditBalance(userId: string): void {
    this.creditBalanceCache.delete(userId);
  }

  private static isCacheValid(cachedAt: Date): boolean {
    const now = new Date();
    return (now.getTime() - cachedAt.getTime()) < this.CACHE_DURATION_MS;
  }

  /**
   * Create an error response for insufficient credits
   */
  public static createInsufficientCreditsResponse(
    validationResult: CreditValidationResult
  ): Response {
    const errorMessage = validationResult.errorMessage || "Insufficient credits";
    
    return ChatErrorHandler.createErrorResponse(
      new Error(errorMessage), 
      "Credit Validation",
      {
        statusCode: 402, // Payment Required
        errorCode: "INSUFFICIENT_CREDITS",
        details: {
          remainingCredits: validationResult.remainingCredits,
          totalCreditsLimit: validationResult.totalCreditsLimit
        }
      }
    );
  }

  /**
   * Estimate credit cost based on message content
   * This can be enhanced to provide more accurate estimates based on:
   * - Message length
   * - Complexity of the request
   * - Historical usage patterns
   */
  public static estimateCreditCost(messages: any[]): number {
    // Simple estimation: 1 credit per message exchange
    // This can be enhanced with more sophisticated logic
    const messageCount = messages?.length || 1;
    const baseCost = Math.max(1, Math.ceil(messageCount * 0.5));
    
    // Add cost for complex operations (diagram generation, code analysis)
    const complexityMultiplier = messages.some(msg => 
      msg.content?.includes('diagram') || 
      msg.content?.includes('code') ||
      msg.content?.length > 1000
    ) ? 1.5 : 1;
    
    return Math.ceil(baseCost * complexityMultiplier);
  }

  /**
   * Get user's credit summary for display purposes
   */
  public static async getUserCreditSummary(userId: string): Promise<{
    remainingCredits: number;
    totalCreditsLimit: number;
    billingCycleEndDate: Date;
    planCreditsUsed: number;
    topupCreditsUsed: number;
  } | null> {
    const balance = await this.getUserCreditBalanceWithCache(userId);
    if (!balance) return null;

    return {
      remainingCredits: balance.remainingCredits,
      totalCreditsLimit: balance.totalCreditsLimit,
      billingCycleEndDate: balance.billingCycleEndDate,
      planCreditsUsed: balance.planCreditsUsed,
      topupCreditsUsed: balance.topupCreditsUsed
    };
  }
}
