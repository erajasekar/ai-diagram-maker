import { prismaClient } from './db'
import { getPlanCreditLimit } from './subscriptionFunctions'
import { CreditSyncService } from '@/lib/client/credit-sync'

/**
 * Credit-related database operations
 * Following the same pattern as other prisma function files
 */

export interface CreditBalanceData {
  totalCreditsLimit: number
  totalCreditsUsed: number
  billingCycleEndDate: Date
}

/**
 * Get user's credit balance information
 * Returns null if no credit balance found
 */
export async function getUserCreditBalance(userId: string): Promise<CreditBalanceData | null> {
  try {
    const result = await prismaClient.userCreditBalance.findUnique({
      where: { userId },
      select: {
        totalCreditsLimit: true,
        totalCreditsUsed: true,
        billingCycleEndDate: true
      }
    })

    if (!result) {
      return null
    }

    return {
      totalCreditsLimit: Number(result.totalCreditsLimit),
      totalCreditsUsed: Number(result.totalCreditsUsed),
      billingCycleEndDate: result.billingCycleEndDate
    }
  } catch (error) {
    console.error("Error getting user credit balance:", error)
    return null
  }
}

/**
 * Check if user has any credits remaining
 * Single optimized database query
 */
export async function hasCreditsRemaining(userId: string): Promise<boolean> {
  try {
    const result = await prismaClient.userCreditBalance.findUnique({
      where: { userId },
      select: {
        totalCreditsLimit: true,
        totalCreditsUsed: true,
        billingCycleEndDate: true
      }
    })

    if (!result) {
      console.log(`No credit balance found for user ${userId}`)
      return false
    }

    // Check if billing cycle expired
    const now = new Date()
    if (now > result.billingCycleEndDate) {
      // Billing cycle expired - assume they have credits until reset
      // The actual reset will happen on next credit consumption
      return true
    }

    // Simple calculation: remaining = limit - used
    const remainingCredits = Number(result.totalCreditsLimit) - Number(result.totalCreditsUsed)
    return remainingCredits > 0

  } catch (error) {
    console.error("Error checking user credits:", error)
    return false // Fail closed - no credits if error
  }
}

/**
 * Get remaining credits count (for display purposes)
 */
export async function getRemainingCreditsCount(userId: string): Promise<number> {
  try {
    const result = await prismaClient.userCreditBalance.findUnique({
      where: { userId },
      select: {
        totalCreditsLimit: true,
        totalCreditsUsed: true,
        billingCycleEndDate: true
      }
    })

    if (!result) return 0

    // Check if billing cycle expired
    const now = new Date()
    if (now > result.billingCycleEndDate) {
      // Return full limit if cycle expired (will reset on next consumption)
      return Number(result.totalCreditsLimit)
    }

    const remainingCredits = Number(result.totalCreditsLimit) - Number(result.totalCreditsUsed)
    return Math.max(0, remainingCredits)

  } catch (error) {
    console.error("Error getting remaining credits:", error)
    return 0
  }
}

/**
 * Internal helper function to update UserCreditBalance with new plan limits
 * Reduces code duplication between active and basic plan updates
 */
async function updateUserCreditBalanceInternal(
  userId: string,
  planId: string,
  additionalTopupCredits: number = 0,
  logMessage: string
): Promise<void> {
  // Get the credit limit for the plan
  const planCreditLimit = await getPlanCreditLimit(planId)
  
  // Get current credit balance
  const currentBalance = await prismaClient.userCreditBalance.findUnique({
    where: { userId },
    select: {
      topupCreditsAvailable: true,
      topupCreditsUsed: true,
      planCreditsUsed: true,
      planCostUsd: true,
      topupCostUsd: true
    }
  })
  
  if (!currentBalance) {
    throw new Error(`UserCreditBalance not found for user ${userId}`)
  }
  
  // Calculate new total credit limit
  const existingTopupCredits = Number(currentBalance.topupCreditsAvailable)
  const newTopupCredits = existingTopupCredits + additionalTopupCredits
  const totalCreditsLimit = planCreditLimit + newTopupCredits
  
  // Update the credit balance
  await prismaClient.userCreditBalance.update({
    where: { userId },
    data: {
      planCreditsLimit: planCreditLimit,
      topupCreditsAvailable: newTopupCredits,
      totalCreditsLimit: totalCreditsLimit,
      totalCreditsUsed: Number(currentBalance.planCreditsUsed) + Number(currentBalance.topupCreditsUsed),
      totalCostUsd: Number(currentBalance.planCostUsd) + Number(currentBalance.topupCostUsd),
      updatedAt: new Date()
    }
  })
  
  console.log(`✅ ${logMessage} for user ${userId}:`, {
    planCreditLimit,
    totalCreditsLimit,
    topupCreditsAvailable: newTopupCredits
  })
}

/**
 * Invalidate credit cache after UserCreditBalance update
 * This should be called after any credit balance modification
 */
export async function invalidateCreditCacheAfterUpdate(): Promise<void> {
  try {
    // Use the existing credit sync service to invalidate cache
    await CreditSyncService.invalidateCreditCache()
  } catch (error) {
    // Don't throw - cache invalidation failure shouldn't break business logic
    console.error('❌ Error invalidating credit cache after update:', error)
  }
}

/**
 * Update UserCreditBalance with new plan credit limits
 * Used when user upgrades to a paid subscription
 */
export async function updateCreditBalanceForActivePlan(
  userId: string, 
  planId: string,
  additionalTopupCredits: number = 0
): Promise<void> {
  try {
    await updateUserCreditBalanceInternal(
      userId, 
      planId, 
      additionalTopupCredits, 
      'Updated UserCreditBalance for active plan upgrade'
    )
  } catch (error) {
    console.error('Error updating credit balance for active plan:', error)
    throw error
  }
}

/**
 * Update UserCreditBalance back to Basic plan limits
 * Used when user's subscription expires
 */
export async function updateCreditBalanceForBasicPlan(
  userId: string, 
  basicPlanId: string
): Promise<void> {
  try {
    await updateUserCreditBalanceInternal(
      userId, 
      basicPlanId, 
      0, // No additional topup credits when reverting to basic
      'Updated UserCreditBalance back to Basic plan'
    )
  } catch (error) {
    console.error('Error updating credit balance for Basic plan:', error)
    throw error
  }
}
