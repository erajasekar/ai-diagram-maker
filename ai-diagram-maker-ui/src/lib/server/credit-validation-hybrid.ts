/**
 * Hybrid Credit Validation Service
 * 
 * Combines database optimizations with request-scoped caching.
 * Best balance of performance and simplicity without external dependencies.
 */

import { getUserCreditBalance, updateUserCreditBalance } from "@/prisma/subscriptionFunctions";
import { ChatErrorHandler } from "./chat-error-handler";

export interface CreditValidationResult {
  isValid: boolean;
  remainingCredits: number;
  totalCreditsLimit: number;
  errorMessage?: string;
}

interface CachedCreditData {
  remainingCredits: number;
  totalCreditsLimit: number;
  billingCycleEndDate: Date;
  cachedAt: number; // timestamp
}

/**
 * Hybrid Credit Validation Service
 * Uses request-scoped caching + database optimizations
 */
export class HybridCreditValidationService {
  private static readonly DEFAULT_CHAT_CREDIT_COST = 1;
  private static readonly REQUEST_CACHE_DURATION_MS = 5000; // 5 seconds for request-level cache
  
  // Request-scoped cache (cleared between requests)
  private static requestCache = new Map<string, CachedCreditData>();
  
  /**
   * Main validation method with hybrid caching
   */
  public static async validateCreditsForUser(
    userId: string, 
    estimatedCredits: number = this.DEFAULT_CHAT_CREDIT_COST
  ): Promise<CreditValidationResult> {
    try {
      // Check request-level cache first
      const cached = this.getFromRequestCache(userId);
      if (cached && this.isRequestCacheValid(cached.cachedAt)) {
        const hasEligibleCredits = cached.remainingCredits >= estimatedCredits;
        
        if (hasEligibleCredits) {
          return {
            isValid: true,
            remainingCredits: cached.remainingCredits,
            totalCreditsLimit: cached.totalCreditsLimit
          };
        } else {
          return {
            isValid: false,
            remainingCredits: cached.remainingCredits,
            totalCreditsLimit: cached.totalCreditsLimit,
            errorMessage: `Insufficient credits. You need ${estimatedCredits} credits but only have ${cached.remainingCredits} remaining.`
          };
        }
      }
      
      // Fetch fresh data from database
      const creditBalance = await getUserCreditBalance(userId);
      
      if (!creditBalance) {
        return {
          isValid: false,
          remainingCredits: 0,
          totalCreditsLimit: 0,
          errorMessage: "Credit balance not found. Please contact support."
        };
      }

      // Calculate remaining credits
      const totalCreditsLimit = Number(creditBalance.totalCreditsLimit);
      const totalCreditsUsed = Number(creditBalance.totalCreditsUsed);
      const remainingCredits = Math.max(0, totalCreditsLimit - totalCreditsUsed);

      // Cache the fresh data for this request
      this.setRequestCache(userId, {
        remainingCredits,
        totalCreditsLimit,
        billingCycleEndDate: creditBalance.billingCycleEndDate,
        cachedAt: Date.now()
      });

      const hasEligibleCredits = remainingCredits >= estimatedCredits;

      if (!hasEligibleCredits) {
        return {
          isValid: false,
          remainingCredits,
          totalCreditsLimit,
          errorMessage: `Insufficient credits. You need ${estimatedCredits} credits but only have ${remainingCredits} remaining.`
        };
      }

      return {
        isValid: true,
        remainingCredits,
        totalCreditsLimit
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
   * Consume credits and clear cache
   */
  public static async consumeCredits(
    userId: string, 
    creditsUsed: number, 
    costUsd?: number
  ): Promise<void> {
    try {
      await updateUserCreditBalance(userId, creditsUsed, costUsd);
      
      // Clear cache for this user to force fresh data on next request
      this.clearUserFromRequestCache(userId);
      
    } catch (error) {
      console.error("Error consuming user credits:", error);
      throw new Error("Failed to update credit balance after usage");
    }
  }

  /**
   * Request-level cache management
   */
  private static getFromRequestCache(userId: string): CachedCreditData | undefined {
    return this.requestCache.get(userId);
  }
  
  private static setRequestCache(userId: string, data: CachedCreditData): void {
    this.requestCache.set(userId, data);
  }
  
  private static clearUserFromRequestCache(userId: string): void {
    this.requestCache.delete(userId);
  }
  
  private static isRequestCacheValid(cachedAt: number): boolean {
    return (Date.now() - cachedAt) < this.REQUEST_CACHE_DURATION_MS;
  }
  
  /**
   * Clear all request cache (call this between requests in development)
   */
  public static clearAllRequestCache(): void {
    this.requestCache.clear();
  }

  /**
   * Estimate credit cost
   */
  public static estimateCreditCost(messages: any[]): number {
    const messageCount = messages?.length || 1;
    const baseCost = Math.max(1, Math.ceil(messageCount * 0.5));
    
    const complexityMultiplier = messages.some(msg => 
      msg.content?.includes('diagram') || 
      msg.content?.includes('code') ||
      msg.content?.length > 1000
    ) ? 1.5 : 1;
    
    return Math.ceil(baseCost * complexityMultiplier);
  }

  /**
   * Create error response for insufficient credits
   */
  public static createInsufficientCreditsResponse(
    validationResult: CreditValidationResult
  ): Response {
    const errorMessage = validationResult.errorMessage || "Insufficient credits";
    
    return ChatErrorHandler.createErrorResponse(
      new Error(errorMessage), 
      "Credit Validation",
      {
        statusCode: 402,
        errorCode: "INSUFFICIENT_CREDITS",
        details: {
          remainingCredits: validationResult.remainingCredits,
          totalCreditsLimit: validationResult.totalCreditsLimit
        }
      }
    );
  }

  /**
   * Get user credit summary (always fresh from database)
   */
  public static async getUserCreditSummary(userId: string): Promise<{
    remainingCredits: number;
    totalCreditsLimit: number;
    billingCycleEndDate: Date;
    planCreditsUsed: number;
    topupCreditsUsed: number;
  } | null> {
    const balance = await getUserCreditBalance(userId);
    if (!balance) return null;

    const totalCreditsLimit = Number(balance.totalCreditsLimit);
    const totalCreditsUsed = Number(balance.totalCreditsUsed);

    return {
      remainingCredits: Math.max(0, totalCreditsLimit - totalCreditsUsed),
      totalCreditsLimit,
      billingCycleEndDate: balance.billingCycleEndDate,
      planCreditsUsed: Number(balance.planCreditsUsed),
      topupCreditsUsed: Number(balance.topupCreditsUsed)
    };
  }
}
