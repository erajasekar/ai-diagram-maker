'use server'

import type { Prisma } from '@prisma/client'
import { getUser } from '@/lib/auth'
import {
  recordSubscriptionCancellationReasonEvent,
  recordUserUpgradeClickEvent,
} from '@/prisma/userEventFunctions'
import {
  SUBSCRIPTION_CANCEL_REASON_KEYS,
  getCancelReasonLabel,
  type SubscriptionCancelReasonKey,
} from '@/lib/constants/subscription-cancel-reasons'

/**
 * Client-triggered upgrade funnel events (`upgrade_click`). Metadata should include `location`
 * (and optionally `action`, `planName`, `billingCycle`) for analytics.
 */
export async function recordUpgradeClickAction(
  metadata: Prisma.InputJsonValue
): Promise<{ ok: boolean }> {
  try {
    const user = await getUser()
    if (!user) {
      return { ok: false }
    }
    await recordUserUpgradeClickEvent(user.id, metadata)
    return { ok: true }
  } catch (error) {
    console.error('Failed to record upgrade click event:', error)
    return { ok: false }
  }
}

const cancelReasonKeySet = new Set<string>(SUBSCRIPTION_CANCEL_REASON_KEYS)

export type RecordSubscriptionCancelReasonInput = {
  reasonKey: SubscriptionCancelReasonKey
  /** Required when reasonKey is `other`. */
  otherDetail?: string | null
  /** Current plan display name for context in analytics. */
  planName?: string | null
}

/**
 * Persists cancellation feedback to `UserEvent` (`subscription_cancel_reason`) before the client
 * opens the Lemon Squeezy customer portal.
 */
export async function recordSubscriptionCancelReasonAction(
  input: RecordSubscriptionCancelReasonInput
): Promise<{ ok: boolean; error?: string }> {
  try {
    const user = await getUser()
    if (!user) {
      return { ok: false, error: 'Not signed in' }
    }

    if (!cancelReasonKeySet.has(input.reasonKey)) {
      return { ok: false, error: 'Invalid cancellation reason' }
    }

    const trimmedOther = input.otherDetail?.trim() ?? ''
    if (input.reasonKey === 'other' && trimmedOther.length === 0) {
      return { ok: false, error: 'Please describe your reason when selecting Other' }
    }

    await recordSubscriptionCancellationReasonEvent(user.id, {
      location: 'account_page',
      reasonKey: input.reasonKey,
      reasonLabel: getCancelReasonLabel(input.reasonKey),
      otherDetail: input.reasonKey === 'other' ? trimmedOther : undefined,
      planName: input.planName ?? undefined,
    })

    return { ok: true }
  } catch (error) {
    console.error('Failed to record subscription cancel reason:', error)
    return { ok: false, error: 'Failed to save cancellation reason' }
  }
}
