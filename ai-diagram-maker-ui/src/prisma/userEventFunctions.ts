import type { Prisma } from '@prisma/client'
import { prismaClient } from './db'
import { SUBSCRIPTION_PLAN_CONSTANTS } from './constants'

/** Written when the user finishes the product tour (last step) or skips it; suppresses auto-tour on future visits. */
export const ONBOARDING_PRODUCT_TOUR_COMPLETED_EVENT = 'onboarding_product_tour'

/** Schema comment: high-signal funnel — Basic/free tier pool hits zero after consumption. */
export const USER_EVENT_CREDIT_LIMIT_HIT = 'credit_limit_hit'

/** Upgrade intent: pricing modal entry points, checkout CTAs (metadata carries `location`, `action`, etc.). */
export const USER_EVENT_UPGRADE_CLICK = 'upgrade_click'

/** Logged when a paid user submits a cancellation reason before opening the billing portal. */
export const USER_EVENT_SUBSCRIPTION_CANCEL_REASON = 'subscription_cancel_reason'

export type PrismaTransactionClient = Parameters<
  Parameters<typeof prismaClient.$transaction>[0]
>[0]

export async function hasUserCompletedOnboardingProductTour(
  userId: string
): Promise<boolean> {
  const row = await prismaClient.userEvent.findFirst({
    where: { userId, eventType: ONBOARDING_PRODUCT_TOUR_COMPLETED_EVENT },
    select: { id: true },
  })
  return !!row
}

/**
 * Idempotent: one completion row per user for this event type.
 */
export async function recordOnboardingProductTourCompleted(
  userId: string
): Promise<{ created: boolean }> {
  const existing = await prismaClient.userEvent.findFirst({
    where: { userId, eventType: ONBOARDING_PRODUCT_TOUR_COMPLETED_EVENT },
    select: { id: true },
  })
  if (existing) {
    return { created: false }
  }
  await prismaClient.userEvent.create({
    data: {
      userId,
      eventType: ONBOARDING_PRODUCT_TOUR_COMPLETED_EVENT,
      metadata: { source: 'product_tour' },
    },
  })
  return { created: true }
}

/**
 * Records `credit_limit_hit` when a Basic-plan user's remaining credits cross from above zero
 * to zero or below in the same consumption transaction (including fresh cycle + depleting in one request).
 */
export async function recordCreditLimitHitForBasicUserIfApplicable(
  tx: PrismaTransactionClient,
  userId: string,
  metadata: Prisma.InputJsonValue
): Promise<void> {
  const userPlan = await tx.userPlan.findUnique({
    where: { userId },
    include: { plan: { select: { name: true } } },
  })
  const planName = userPlan?.plan?.name ?? SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME
  if (planName !== SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME) {
    return
  }
  await tx.userEvent.create({
    data: {
      userId,
      eventType: USER_EVENT_CREDIT_LIMIT_HIT,
      metadata,
    },
  })
}

export async function recordUserUpgradeClickEvent(
  userId: string,
  metadata: Prisma.InputJsonValue
): Promise<void> {
  await prismaClient.userEvent.create({
    data: {
      userId,
      eventType: USER_EVENT_UPGRADE_CLICK,
      metadata,
    },
  })
}

export async function recordSubscriptionCancellationReasonEvent(
  userId: string,
  metadata: Prisma.InputJsonValue
): Promise<void> {
  await prismaClient.userEvent.create({
    data: {
      userId,
      eventType: USER_EVENT_SUBSCRIPTION_CANCEL_REASON,
      metadata,
    },
  })
}
