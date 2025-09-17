import { prismaClient } from './db'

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
