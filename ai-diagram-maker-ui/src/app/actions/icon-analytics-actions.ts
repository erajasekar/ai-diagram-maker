'use server'

import {
  logSuccessfulIconSearch,
  trackMissingIcon
} from '@/prisma/iconAnalyticsFunctions'

/**
 * Server action to log a successful icon search
 * This must run on the server as it uses Prisma
 */
export async function logIconSearchAction(query: string, iconUrl: string): Promise<void> {
  try {
    await logSuccessfulIconSearch(query, iconUrl)
  } catch (error) {
    // Silently fail - analytics shouldn't block user experience
    console.error('Failed to log icon search:', error)
  }
}

/**
 * Server action to track a missing icon request
 * This must run on the server as it uses Prisma
 */
export async function trackMissingIconAction(query: string): Promise<void> {
  try {
    await trackMissingIcon(query)
  } catch (error) {
    // Silently fail - analytics shouldn't block user experience
    console.error('Failed to track missing icon:', error)
  }
}
