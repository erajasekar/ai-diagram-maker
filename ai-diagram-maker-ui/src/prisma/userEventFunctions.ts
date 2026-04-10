import { prismaClient } from './db'

/** Written when the user finishes the product tour (last step) or skips it; suppresses auto-tour on future visits. */
export const ONBOARDING_PRODUCT_TOUR_COMPLETED_EVENT = 'onboarding_product_tour_completed'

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
