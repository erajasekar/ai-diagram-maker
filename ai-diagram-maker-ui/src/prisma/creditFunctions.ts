import { prismaClient } from './db'
import { getPlanCreditLimit } from './subscriptionFunctions'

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
 * Update UserCreditBalance with new plan credit limits
 * Used when user upgrades to a paid subscription
 */
export async function updateCreditBalanceForActivePlan(
  userId: string, 
  planId: string,
  topupCreditsAvailable: number = 0
): Promise<void> {
  try {
    // Get the credit limit for the new plan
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
    const totalCreditsLimit = planCreditLimit + existingTopupCredits + topupCreditsAvailable
    
    // Update the credit balance
    const updatedBalance = await prismaClient.userCreditBalance.update({
      where: { userId },
      data: {
        planCreditsLimit: planCreditLimit,
        topupCreditsAvailable: existingTopupCredits + topupCreditsAvailable,
        totalCreditsLimit: totalCreditsLimit,
        totalCreditsUsed: Number(currentBalance.planCreditsUsed) + Number(currentBalance.topupCreditsUsed),
        totalCostUsd: Number(currentBalance.planCostUsd) + Number(currentBalance.topupCostUsd),
        updatedAt: new Date()
      }
    })
    
    console.log(`✅ Updated UserCreditBalance for active plan upgrade for user ${userId}:`, {
      planCreditLimit,
      totalCreditsLimit,
      topupCreditsAvailable: existingTopupCredits + topupCreditsAvailable
    })
    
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
    // Get the credit limit for the Basic plan
    const basicPlanCreditLimit = await getPlanCreditLimit(basicPlanId)
    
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
    
    // Calculate new total credit limit (Basic plan + existing topups)
    const existingTopupCredits = Number(currentBalance.topupCreditsAvailable)
    const totalCreditsLimit = basicPlanCreditLimit + existingTopupCredits
    
    // Update the credit balance back to Basic plan
    const updatedBalance = await prismaClient.userCreditBalance.update({
      where: { userId },
      data: {
        planCreditsLimit: basicPlanCreditLimit,
        totalCreditsLimit: totalCreditsLimit,
        totalCreditsUsed: Number(currentBalance.planCreditsUsed) + Number(currentBalance.topupCreditsUsed),
        totalCostUsd: Number(currentBalance.planCostUsd) + Number(currentBalance.topupCostUsd),
        updatedAt: new Date()
      }
    })
    
    console.log(`✅ Updated UserCreditBalance back to Basic plan for user ${userId}:`, {
      basicPlanCreditLimit,
      totalCreditsLimit,
      topupCreditsAvailable: existingTopupCredits
    })
    
  } catch (error) {
    console.error('Error updating credit balance for Basic plan:', error)
    throw error
  }
}
