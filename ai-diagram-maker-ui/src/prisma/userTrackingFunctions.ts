import { prismaClient } from './db'
import type { TrackingData } from '@/lib/tracking'

/**
 * Add tracking data for a user
 * This should only be called for new users during signup
 * 
 * @param userId - The user's ID from Supabase auth
 * @param trackingData - Parsed tracking data from the acquisition_tracking cookie
 * @returns The created UserTracking record or null if creation fails
 */
export async function addTrackingData(
  userId: string,
  trackingData: TrackingData
): Promise<void> {
  try {
    // Check if tracking data already exists for this user
    const existingTracking = await prismaClient.userTracking.findUnique({
      where: { userId }
    })

    // Don't overwrite existing tracking data
    if (existingTracking) {
      console.log(`Tracking data already exists for user ${userId}, skipping insert`)
      return
    }

    // Parse timestamp if provided
    let firstVisitDate: Date | undefined
    if (trackingData.timestamp) {
      try {
        firstVisitDate = new Date(trackingData.timestamp)
      } catch (e) {
        console.error('Error parsing timestamp:', e)
      }
    }

    // Insert tracking data
    await prismaClient.userTracking.create({
      data: {
        userId,
        referrer: trackingData.referrer || null,
        utmSource: trackingData.utm_source || null,
        utmMedium: trackingData.utm_medium || null,
        utmCampaign: trackingData.utm_campaign || null,
        landingPage: trackingData.landing_page || null,
        firstVisitTimestamp: firstVisitDate || null,
        affiliateCode: trackingData.affiliateCode || null,
      }
    })

    console.log(`Successfully added tracking data for user ${userId}`)
  } catch (error) {
    // Log error but don't throw - tracking should never break the user flow
    console.error('Error adding tracking data:', error)
  }
}

/**
 * Check if tracking data exists for a user
 * 
 * @param userId - The user's ID
 * @returns True if tracking data exists, false otherwise
 */
export async function hasTrackingData(userId: string): Promise<boolean> {
  try {
    const tracking = await prismaClient.userTracking.findUnique({
      where: { userId }
    })
    return tracking !== null
  } catch (error) {
    console.error('Error checking tracking data:', error)
    return false
  }
}
