import { prismaClient } from './db'

// Constants for Basic subscription plan
export const BASIC_PLAN_NAME = 'Basic'
export const BASIC_PLAN_LEMON_ORDER_ID = 'basic-plan-free'

/**
 * Get the Basic subscription plan with its properties
 */
export async function getBasicSubscriptionPlan() {
  return await prismaClient.subscriptionPlan.findFirst({
    where: { name: BASIC_PLAN_NAME },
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
      propertyName: 'AI_CREDIT_LIMIT'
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
 * Setup complete subscription for a new user
 * Creates both UserPlan and UserCreditBalance
 */
export async function setupNewUserSubscription(userId: string) {
  // Use transaction to ensure both records are created atomically
  return await prismaClient.$transaction(async (tx) => {
    // Create UserPlan
    const userPlan = await tx.userPlan.create({
      data: {
        userId,
        planId: (await getBasicSubscriptionPlan())!.id,
        lemonOrderId: BASIC_PLAN_LEMON_ORDER_ID,
        lemonProductId: (await getBasicSubscriptionPlan())!.productId,
        lemonPlanName: BASIC_PLAN_NAME,
        lemonPlanPrice: (await getBasicSubscriptionPlan())!.price,
        status: 'active'
      }
    })

    // Create UserCreditBalance
    const basicPlan = await getBasicSubscriptionPlan()
    const planCreditLimit = await getPlanCreditLimit(basicPlan!.id)
    const { billingCycleStartDate, billingCycleEndDate } = calculateBillingCycleDates()

    const creditBalance = await tx.userCreditBalance.create({
      data: {
        userId,
        billingCycleStartDate,
        billingCycleEndDate,
        planCreditsLimit: planCreditLimit,
        planCreditsUsed: 0,
        planCostUsd: 0,
        topupCreditsAvailable: 0,
        topupCreditsUsed: 0,
        topupCostUsd: 0,
        totalCreditsLimit: planCreditLimit + 0,
        totalCreditsUsed: 0,
        totalCostUsd: 0
      }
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
