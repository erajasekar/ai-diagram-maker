import { prismaClient } from './db'
import { Prisma } from '@prisma/client'
import { 
  SUBSCRIPTION_PLAN_CONSTANTS, 
  USER_PLAN_STATUS,
  PLAN_PROPERTY_NAMES 
} from './constants'
import { recordCreditLimitHitForBasicUserIfApplicable } from './userEventFunctions'

// Re-export constants for backward compatibility
export const BASIC_PLAN_NAME = SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME
export const BASIC_PLAN_LEMON_ORDER_ID = SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_LEMON_ORDER_ID

export interface ExportCapabilities {
  canExportPng: boolean
  canExportPdf: boolean
  canExportMermaid: boolean
  canExportDrawio: boolean
  canPublishImage: boolean
}

const DEFAULT_FREE_EXPORT_CAPABILITIES: ExportCapabilities = {
  canExportPng: false,
  canExportPdf: false,
  canExportMermaid: false,
  canExportDrawio: false,
  canPublishImage: false,
}

/** Pay-as-you-go / top-up credits unlock export & publish on any plan (including Basic). */
const ALL_EXPORT_CAPABILITIES: ExportCapabilities = {
  canExportPng: true,
  canExportPdf: true,
  canExportMermaid: true,
  canExportDrawio: true,
  canPublishImage: true,
}

/**
 * True when the user still has unused pay-as-you-go (top-up) credits.
 * `topupCreditsAvailable` is the granted pool; usage is tracked in `topupCreditsUsed`
 * (see `getRemainingCreditsCount` / billing logic) — so we use the remainder, not the raw column alone.
 */
function hasUnusedPayAsYouGoCredits(
  balance: { topupCreditsAvailable: Prisma.Decimal; topupCreditsUsed: Prisma.Decimal } | null
): boolean {
  if (!balance) return false
  const unused = Number(balance.topupCreditsAvailable) - Number(balance.topupCreditsUsed)
  return unused > 0
}

function parseBooleanPlanProperty(value: string | null | undefined): boolean | null {
  if (!value) return null
  const normalized = value.trim().toLowerCase()
  if (['true', '1', 'yes', 'y', 'on'].includes(normalized)) return true
  if (['false', '0', 'no', 'n', 'off'].includes(normalized)) return false
  return null
}

/**
 * Get the Basic subscription plan with its properties
 */
export async function getBasicSubscriptionPlan() {
  return await prismaClient.subscriptionPlan.findFirst({
    where: { name: SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME },
    include: {
      properties: true
    }
  })
}

/**
 * Get the AI credit limit for a plan
 */
export async function getPlanCreditLimit(planId: string): Promise<number> {
  const property = await prismaClient.planProperty.findFirst({
    where: {
      planId,
      propertyName: PLAN_PROPERTY_NAMES.AI_CREDIT_LIMIT
    }
  })
  
  return property ? parseInt(property.value, 10) : 0
}

/**
 * Calculate billing cycle dates for a new user
 * Billing cycle starts from the current date and runs for 30 days
 */
function calculateBillingCycleDates() {
  const now = new Date()
  const billingCycleStartDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const billingCycleEndDate = new Date(billingCycleStartDate)
  billingCycleEndDate.setDate(billingCycleEndDate.getDate() + 30)
  
  return {
    billingCycleStartDate,
    billingCycleEndDate
  }
}

/**
 * Create initial credit balance data structure
 */
async function createCreditBalanceData(
  userId: string, 
  planCreditLimit: number, 
  topupCreditsAvailable: number = 0
) {
  const { billingCycleStartDate, billingCycleEndDate } = calculateBillingCycleDates()
  
  return {
    userId,
    billingCycleStartDate,
    billingCycleEndDate,
    planCreditsLimit: planCreditLimit,
    planCreditsUsed: 0,
    planCostUsd: 0,
    topupCreditsAvailable,
    topupCreditsUsed: 0,
    topupCostUsd: 0,
    totalCreditsLimit: planCreditLimit + topupCreditsAvailable,
    totalCreditsUsed: 0,
    totalCostUsd: 0
  }
}

/**
 * Create history record for completed billing cycle
 */
async function createCreditBalanceHistory(
  tx: Parameters<Parameters<typeof prismaClient.$transaction>[0]>[0],
  userId: string,
  currentBalance:  Prisma.UserCreditBalanceGetPayload<Record<string, never>>
) {
  const carryOverTopupCredits = Math.max(0, Number(currentBalance.topupCreditsAvailable) - Number(currentBalance.topupCreditsUsed))
  await tx.userCreditHistory.create({
    data: {
      userId,
      billingCycleStartDate: currentBalance.billingCycleStartDate,
      billingCycleEndDate: currentBalance.billingCycleEndDate,
      planCreditsLimit: currentBalance.planCreditsLimit,
      planCreditsUsed: currentBalance.planCreditsUsed,
      planCostUsd: currentBalance.planCostUsd,
      topupCreditsAvailable: currentBalance.topupCreditsAvailable,
      topupCreditsUsed: currentBalance.topupCreditsUsed,
      topupCostUsd: currentBalance.topupCostUsd,
      topupCreditsCarried: carryOverTopupCredits,
      totalCreditsLimit: currentBalance.totalCreditsLimit,
      totalCreditsUsed: currentBalance.totalCreditsUsed,
      totalCostUsd: currentBalance.totalCostUsd
    }
  })
  
  return carryOverTopupCredits
}

/**
 * Calculate new credit balance data after consumption and billing cycle reset (if needed)
 */
function calculateNewCreditBalanceData(
  currentBalance: Prisma.UserCreditBalanceGetPayload<Record<string, never>>,
  creditsUsed: number,
  costUsd: number,
  needsBillingCycleReset: boolean,
  carryOverTopupCredits?: number
) {
  const now = new Date()
  
  if (needsBillingCycleReset) {
    // Reset for new billing cycle with consumed credits
    const { billingCycleStartDate, billingCycleEndDate } = calculateBillingCycleDates()
    const topupCredits = carryOverTopupCredits || 0
    const planCreditsLimit = Number(currentBalance.planCreditsLimit)
    
    // Split credits between plan and topup
    const planCreditsToUse = Math.min(creditsUsed, planCreditsLimit)
    const topupCreditsToUse = Math.max(0, creditsUsed - planCreditsLimit)
    
    return {
      billingCycleStartDate,
      billingCycleEndDate,
      planCreditsUsed: planCreditsToUse,
      planCostUsd: costUsd * (planCreditsToUse / creditsUsed),
      topupCreditsAvailable: topupCredits,
      topupCreditsUsed: topupCreditsToUse,
      topupCostUsd: costUsd * (topupCreditsToUse / creditsUsed),
      totalCreditsLimit: planCreditsLimit + topupCredits,
      totalCreditsUsed: creditsUsed,
      totalCostUsd: costUsd,
      updatedAt: now
    }
  } else {
    // Normal credit consumption - split between plan and topup
    const planCreditsLimit = Number(currentBalance.planCreditsLimit)
    const currentPlanCreditsUsed = Number(currentBalance.planCreditsUsed)
    const currentTopupCreditsUsed = Number(currentBalance.topupCreditsUsed)
    
    // Calculate remaining plan credits
    const planCreditsRemaining = Math.max(0, planCreditsLimit - currentPlanCreditsUsed)
    
    // Split the new credits between plan and topup
    const planCreditsToUse = Math.min(creditsUsed, planCreditsRemaining)
    const topupCreditsToUse = Math.max(0, creditsUsed - planCreditsRemaining)
    
    // Calculate cost split proportionally
    const planCostToAdd = creditsUsed > 0 ? costUsd * (planCreditsToUse / creditsUsed) : 0
    const topupCostToAdd = creditsUsed > 0 ? costUsd * (topupCreditsToUse / creditsUsed) : 0
    
    return {
      planCreditsUsed: currentPlanCreditsUsed + planCreditsToUse,
      planCostUsd: Number(currentBalance.planCostUsd) + planCostToAdd,
      topupCreditsUsed: currentTopupCreditsUsed + topupCreditsToUse,
      topupCostUsd: Number(currentBalance.topupCostUsd) + topupCostToAdd,
      totalCreditsUsed: Number(currentBalance.totalCreditsUsed) + creditsUsed,
      totalCostUsd: Number(currentBalance.totalCostUsd) + costUsd,
      updatedAt: now
    }
  }
}

/**
 * Setup complete subscription for a new user
 * Creates both UserPlan and UserCreditBalance
 */
export async function setupNewUserSubscription(userId: string) {
  // Use transaction to ensure both records are created atomically
  return await prismaClient.$transaction(async (tx) => {
    // Get basic plan once to avoid multiple calls
    const basicPlan = await getBasicSubscriptionPlan()
    if (!basicPlan) {
      throw new Error('Basic subscription plan not found')
    }
    
    // Create UserPlan
    const userPlan = await tx.userPlan.create({
      data: {
        userId,
        planId: basicPlan.id,
        lemonOrderId: SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_LEMON_ORDER_ID,
        lemonProductId: basicPlan.productId,
        lemonPlanName: SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME,
        lemonPlanPrice: basicPlan.price,
        status: USER_PLAN_STATUS.ACTIVE
      }
    })

    // Create UserCreditBalance using helper function
    const planCreditLimit = await getPlanCreditLimit(basicPlan.id)
    const creditBalanceData = await createCreditBalanceData(userId, planCreditLimit)
    const creditBalance = await tx.userCreditBalance.create({
      data: creditBalanceData
    })

    return { userPlan, creditBalance }
  })
}

/**
 * Get user's current credit balance
 */
export async function getUserCreditBalance(userId: string) {
  return await prismaClient.userCreditBalance.findUnique({
    where: { userId }
  })
}

/**
 * Get user's subscription plan details
 */
export async function getUserPlan(userId: string) {
  return await prismaClient.userPlan.findUnique({
    where: { userId },
    include: {
      plan: {
        include: {
          properties: true
        }
      }
    }
  })
}

/**
 * Get user's subscription plan name
 */
export async function getUserPlanName(userId: string): Promise<string> {
  const userPlan = await prismaClient.userPlan.findUnique({
    where: { userId },
    include: {
      plan: true
    }
  })
  
  return userPlan?.plan?.name || 'Basic Plan'
}

/**
 * Get user's subscription plan details including subscriptionId, status, and validUntil
 */
export async function getUserPlanDetails(userId: string): Promise<{ 
  planName: string; 
  subscriptionId: string | null;
  status: string | null;
  validUntil: Date | null;
}> {
  const userPlan = await prismaClient.userPlan.findUnique({
    where: { userId },
    include: {
      plan: true
    }
  })
  
  return {
    planName: userPlan?.plan?.name || SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME,
    subscriptionId: userPlan?.lemonSubscriptionId || null,
    status: userPlan?.status || null,
    validUntil: userPlan?.validUntil || null
  }
}

/**
 * Resolve export and publish entitlements for a user's plan.
 * Basic users are always treated as free/locked. For paid plans, missing keys default to true
 * to avoid accidentally downgrading existing paid users during rollout.
 */
export async function getUserExportCapabilities(userId: string): Promise<ExportCapabilities> {
  const creditBalance = await prismaClient.userCreditBalance.findUnique({
    where: { userId },
    select: { topupCreditsAvailable: true, topupCreditsUsed: true },
  })
  if (hasUnusedPayAsYouGoCredits(creditBalance)) {
    return ALL_EXPORT_CAPABILITIES
  }

  const userPlan = await getUserPlan(userId)
  if (!userPlan) {
    return DEFAULT_FREE_EXPORT_CAPABILITIES
  }

  const isBasicPlan = userPlan.plan?.name === SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME
  const paidPlanFallback = !isBasicPlan
  const properties = userPlan.plan?.properties ?? []

  const getCapability = (propertyName: string) => {
    const parsed = parseBooleanPlanProperty(
      properties.find((prop) => prop.propertyName === propertyName)?.value
    )
    return parsed ?? paidPlanFallback
  }

  return {
    canExportPng: getCapability(PLAN_PROPERTY_NAMES.CAN_EXPORT_PNG),
    canExportPdf: getCapability(PLAN_PROPERTY_NAMES.CAN_EXPORT_PDF),
    canExportMermaid: getCapability(PLAN_PROPERTY_NAMES.CAN_EXPORT_MERMAID),
    canExportDrawio: getCapability(PLAN_PROPERTY_NAMES.CAN_EXPORT_DRAWIO),
    canPublishImage: getCapability(PLAN_PROPERTY_NAMES.CAN_PUBLISH_IMAGE),
  }
}

/**
 * Update user credit balance when credits are consumed
 * Handles billing cycle reset if needed
 */
export async function updateUserCreditBalance(
  userId: string, 
  creditsUsed: number, 
  costUsd?: number
) {
  return await prismaClient.$transaction(async (tx) => {
    const now = new Date()
    
    // Get current credit balance
    const currentBalance = await tx.userCreditBalance.findUnique({
      where: { userId }
    })
    
    // At this point currentBalance is guaranteed to exist, but TypeScript needs assurance
    if (!currentBalance) {
      throw new Error(`Failed to create or retrieve credit balance for user ${userId}`)
    }
    
    // Check if billing cycle has ended and handle accordingly
    const needsBillingCycleReset = now > currentBalance.billingCycleEndDate
    let carryOverTopupCredits: number | undefined
    
    if (needsBillingCycleReset) {
      // Create history record and get carry-over credits (calculated only once)
      carryOverTopupCredits = await createCreditBalanceHistory(tx, userId, currentBalance)
    }
    
    // Calculate new credit balance data (single calculation)
    const updateData = calculateNewCreditBalanceData(
      currentBalance,
      creditsUsed,
      costUsd || 0,
      needsBillingCycleReset,
      carryOverTopupCredits
    )

    let preRemaining: number
    let postRemaining: number
    if (needsBillingCycleReset) {
      const newLimit = Number(updateData.totalCreditsLimit)
      const newUsed = Number(updateData.totalCreditsUsed)
      preRemaining = newLimit
      postRemaining = newLimit - newUsed
    } else {
      const limit = Number(currentBalance.totalCreditsLimit)
      const usedBefore = Number(currentBalance.totalCreditsUsed)
      preRemaining = limit - usedBefore
      postRemaining = limit - (usedBefore + creditsUsed)
    }

    const crossedToNoCredits = preRemaining > 0 && postRemaining <= 0

    // Single database update combining billing cycle reset (if needed) and credit consumption
    const updated = await tx.userCreditBalance.update({
      where: { userId },
      data: updateData
    })

    if (crossedToNoCredits) {
      await recordCreditLimitHitForBasicUserIfApplicable(tx, userId, {
        reason: 'free_tier_credits_exhausted',
        creditsUsedThisRequest: creditsUsed,
        billingCycleReset: needsBillingCycleReset,
        remainingCreditsAfter: postRemaining,
        billingCycleEndDate: updated.billingCycleEndDate.toISOString(),
      })
    }

    return updated
  })
}
