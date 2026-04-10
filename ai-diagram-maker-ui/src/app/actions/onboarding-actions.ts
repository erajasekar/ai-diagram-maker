'use server'

import { getUser } from '@/lib/auth'
import { recordOnboardingProductTourCompleted } from '@/prisma/userEventFunctions'

export async function recordOnboardingProductTourCompletedAction(): Promise<{
  ok: boolean
}> {
  try {
    const user = await getUser()
    if (!user) {
      return { ok: false }
    }
    await recordOnboardingProductTourCompleted(user.id)
    return { ok: true }
  } catch (error) {
    console.error('Failed to record onboarding tour completion:', error)
    return { ok: false }
  }
}
