'use server'

import type { Prisma } from '@prisma/client'
import { getUser } from '@/lib/auth'
import { recordUserUpgradeClickEvent } from '@/prisma/userEventFunctions'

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
