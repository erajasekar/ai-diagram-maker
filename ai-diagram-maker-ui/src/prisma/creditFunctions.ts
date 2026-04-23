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
        planCreditsLimit: true,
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
      // Billing cycle expired — user gets fresh planCreditsLimit credits on next consumption.
      // Only allow access if the plan actually grants credits (prevents zero-credit plans slipping through).
      return Number(result.planCreditsLimit) > 0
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
        planCreditsLimit: true,
        topupCreditsAvailable: true,
        topupCreditsUsed: true,
        billingCycleEndDate: true
      }
    })

    if (!result) return 0

    const now = new Date()
    const cycleExpired = now > result.billingCycleEndDate

    if (!cycleExpired) {
      // Active cycle: remaining is simply what hasn't been consumed yet.
      return Math.max(0, Number(result.totalCreditsLimit) - Number(result.totalCreditsUsed))
    }

    // Cycle has expired but the row hasn't been lazily reset yet (reset happens on next
    // consumption via updateUserCreditBalance). Show what the user will actually have after
    // the reset: a fresh plan allocation plus any unused topup credits carried forward.
    const freshPlanCredits = Number(result.planCreditsLimit)
    const unusedTopupCredits = Math.max(0, Number(result.topupCreditsAvailable) - Number(result.topupCreditsUsed))
    return freshPlanCredits + unusedTopupCredits

  } catch (error) {
    console.error("Error getting remaining credits:", error)
    return 0
  }
}

/**
 * Internal helper function to update UserCreditBalance with new plan limits
 * Reduces code duplication between active and basic plan updates
 * Can work with or without a transaction
 */
async function updateUserCreditBalanceInternal(
  userId: string,
  planId: string,
  additionalTopupCredits: number = 0,
  logMessage: string,
  tx?: Parameters<Parameters<typeof prismaClient.$transaction>[0]>[0]
): Promise<void> {
  // Get the credit limit for the plan
  const planCreditLimit = await getPlanCreditLimit(planId)
  
  // Use transaction client if provided, otherwise use regular client
  const client = tx || prismaClient
  
  // Get current credit balance
  const currentBalance = await client.userCreditBalance.findUnique({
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
  
  const newPlanCreditsUsed = Number(0)
  // Calculate new total credit limit
  const existingTopupCredits = Number(currentBalance.topupCreditsAvailable)
  const newTopupCredits = existingTopupCredits + additionalTopupCredits
  const totalCreditsLimit = planCreditLimit + newTopupCredits
  
  // Update the credit balance
  await client.userCreditBalance.update({
    where: { userId },
    data: {
      planCreditsLimit: planCreditLimit,
      topupCreditsAvailable: newTopupCredits,
      totalCreditsLimit: totalCreditsLimit,
      planCreditsUsed: newPlanCreditsUsed,
      totalCreditsUsed: newPlanCreditsUsed + Number(currentBalance.topupCreditsUsed),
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
 * Update UserCreditBalance with new plan credit limits
 * Used when user upgrades to a paid subscription
 * Can work with or without a transaction
 */
export async function updateCreditBalanceForActivePlan(
  userId: string, 
  planId: string,
  additionalTopupCredits: number = 0,
  tx?: Parameters<Parameters<typeof prismaClient.$transaction>[0]>[0]
): Promise<void> {
  try {
    await updateUserCreditBalanceInternal(
      userId, 
      planId, 
      additionalTopupCredits, 
      'Updated UserCreditBalance for active plan upgrade',
      tx
    )
  } catch (error) {
    console.error('Error updating credit balance for active plan:', error)
    throw error
  }
}

/**
 * Update UserCreditBalance back to Basic plan limits
 * Used when user's subscription expires
 * Can work with or without a transaction
 */
export async function updateCreditBalanceForBasicPlan(
  userId: string, 
  basicPlanId: string,
  tx?: Parameters<Parameters<typeof prismaClient.$transaction>[0]>[0]
): Promise<void> {
  try {
    await updateUserCreditBalanceInternal(
      userId, 
      basicPlanId, 
      0, // No additional topup credits when reverting to basic
      'Updated UserCreditBalance back to Basic plan',
      tx
    )
  } catch (error) {
    console.error('Error updating credit balance for Basic plan:', error)
    throw error
  }
}

const LEMON_PAYG_PROVIDER = 'lemonsqueezy'

/** Legacy idempotency key (before we stored raw Lemon Squeezy `data.id`). */
const legacyLemonPaygOrderKey = (orderId: string) => `lemonsqueezy_order_${orderId}`

/**
 * Idempotent PAYG fulfillment: adds top-up credits and records CreditTopup. Safe to retry on webhook replay.
 */
export async function addPaygTopupCreditsFromOrder(params: {
  userId: string
  creditsAmount: number
  priceUsd: number
  externalOrderId: string
}): Promise<void> {
  await prismaClient.$transaction(async (tx) => {
    const existing = await tx.creditTopup.findFirst({
      where: {
        paymentProvider: LEMON_PAYG_PROVIDER,
        OR: [
          { externalOrderId: params.externalOrderId },
          { externalOrderId: legacyLemonPaygOrderKey(params.externalOrderId) },
        ],
      },
    })
    if (existing) {
      console.log('RAJA payg: duplicate Lemon order skipped', params.externalOrderId)
      return
    }

    const balance = await tx.userCreditBalance.findUnique({
      where: { userId: params.userId },
    })
    if (!balance) {
      throw new Error(`UserCreditBalance not found for user ${params.userId}`)
    }

    await tx.creditTopup.create({
      data: {
        userId: params.userId,
        creditsAmount: params.creditsAmount,
        priceUsd: params.priceUsd,
        paymentProvider: LEMON_PAYG_PROVIDER,
        externalOrderId: params.externalOrderId,
        status: 'completed',
      },
    })

    const newTopupAvail = Number(balance.topupCreditsAvailable) + params.creditsAmount
    const newTotalLimit = Number(balance.totalCreditsLimit) + params.creditsAmount
    const newTopupCost = Number(balance.topupCostUsd) + params.priceUsd
    const newTotalCost = Number(balance.totalCostUsd) + params.priceUsd

    await tx.userCreditBalance.update({
      where: { userId: params.userId },
      data: {
        topupCreditsAvailable: newTopupAvail,
        totalCreditsLimit: newTotalLimit,
        topupCostUsd: newTopupCost,
        totalCostUsd: newTotalCost,
        updatedAt: new Date(),
      },
    })
  })
}
