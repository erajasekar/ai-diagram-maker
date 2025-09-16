/**
 * Alternative Credit Validation Service - Database Optimized
 * 
 * Uses database optimizations instead of in-memory caching.
 * Suitable for production without Redis dependency.
 */

import { getUserCreditBalance, updateUserCreditBalance } from "@/prisma/subscriptionFunctions";
import { ChatErrorHandler } from "./chat-error-handler";

export interface CreditValidationResult {
  isValid: boolean;
  remainingCredits: number;
  totalCreditsLimit: number;
  errorMessage?: string;
}

/**
 * Database-optimized Credit Validation Service
 * No in-memory caching, relies on database optimizations
 */
export class OptimizedCreditValidationService {
  private static readonly DEFAULT_CHAT_CREDIT_COST = 1;

  /**
   * Validate credits with optimized database query
   * Uses a single query with computed fields
   */
  public static async validateCreditsForUser(
    userId: string, 
    estimatedCredits: number = this.DEFAULT_CHAT_CREDIT_COST
  ): Promise<CreditValidationResult> {
    try {
      // Single optimized query with computed remaining credits
      const creditBalance = await getUserCreditBalance(userId);
      
      if (!creditBalance) {
        return {
          isValid: false,
          remainingCredits: 0,
          totalCreditsLimit: 0,
          errorMessage: "Credit balance not found. Please contact support."
        };
      }

      // Check billing cycle expiry on each request (handles reset automatically)
      const now = new Date();
      if (now > creditBalance.billingCycleEndDate) {
        // This will trigger billing cycle reset in updateUserCreditBalance
        // We don't need to handle it here, just return current state
        console.log(`Billing cycle expired for user ${userId}, will reset on next update`);
      }

      // Calculate remaining credits
      const totalCreditsLimit = Number(creditBalance.totalCreditsLimit);
      const totalCreditsUsed = Number(creditBalance.totalCreditsUsed);
      const remainingCredits = Math.max(0, totalCreditsLimit - totalCreditsUsed);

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
   * Consume credits after successful operation
   */
  public static async consumeCredits(
    userId: string, 
    creditsUsed: number, 
    costUsd?: number
  ): Promise<void> {
    try {
      await updateUserCreditBalance(userId, creditsUsed, costUsd);
    } catch (error) {
      console.error("Error consuming user credits:", error);
      throw new Error("Failed to update credit balance after usage");
    }
  }

  /**
   * Estimate credit cost based on message content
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
   * Get fresh credit summary (always from database)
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

/**
 * Session-based Request Cache (Alternative to Static Cache)
 * Caches data for the duration of a single request only
 */
export class RequestLevelCache {
  private cache = new Map<string, any>();
  
  set<T>(key: string, value: T): void {
    this.cache.set(key, value);
  }
  
  get<T>(key: string): T | undefined {
    return this.cache.get(key);
  }
  
  has(key: string): boolean {
    return this.cache.has(key);
  }
  
  clear(): void {
    this.cache.clear();
  }
}

/**
 * Request-scoped credit validation with per-request caching
 * This ensures no duplicate DB calls within a single API request
 */
export class RequestScopedCreditValidation {
  private requestCache: RequestLevelCache;
  
  constructor() {
    this.requestCache = new RequestLevelCache();
  }
  
  async validateCreditsForUser(
    userId: string, 
    estimatedCredits: number = 1
  ): Promise<CreditValidationResult> {
    const cacheKey = `credits_${userId}`;
    
    // Check request-level cache first
    if (this.requestCache.has(cacheKey)) {
      const cached = this.requestCache.get<CreditValidationResult>(cacheKey);
      if (cached && cached.remainingCredits >= estimatedCredits) {
        return cached;
      }
    }
    
    // Fetch fresh data
    const result = await OptimizedCreditValidationService.validateCreditsForUser(
      userId, 
      estimatedCredits
    );
    
    // Cache for this request only
    this.requestCache.set(cacheKey, result);
    
    return result;
  }
  
  async consumeCredits(userId: string, creditsUsed: number, costUsd?: number): Promise<void> {
    await OptimizedCreditValidationService.consumeCredits(userId, creditsUsed, costUsd);
    
    // Clear cache after consumption to force fresh data on next validation
    this.requestCache.clear();
  }
}
