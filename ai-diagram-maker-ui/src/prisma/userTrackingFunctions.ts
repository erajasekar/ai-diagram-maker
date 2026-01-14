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
    console.log('RAJA: Attempting to add tracking data', {
      userId,
      hasReferrer: !!trackingData.referrer,
      hasUtmSource: !!trackingData.utm_source,
      hasUtmMedium: !!trackingData.utm_medium,
      hasUtmCampaign: !!trackingData.utm_campaign,
      hasLandingPage: !!trackingData.landing_page,
      hasAffiliateCode: !!trackingData.affiliateCode,
      trackingDataKeys: Object.keys(trackingData)
    })

    // Check if tracking data already exists for this user
    const existingTracking = await prismaClient.userTracking.findUnique({
      where: { userId }
    })

    // Don't overwrite existing tracking data
    if (existingTracking) {
      console.log('RAJA: Tracking data already exists for user, skipping insert', {
        userId,
        existingTrackingId: existingTracking.id,
        existingTrackingCreatedAt: existingTracking.createdAt
      })
      return
    }

    // Parse timestamp if provided
    let firstVisitDate: Date | undefined
    if (trackingData.timestamp) {
      try {
        firstVisitDate = new Date(trackingData.timestamp)
      } catch (e) {
        console.error('RAJA: Error parsing timestamp', {
          userId,
          timestamp: trackingData.timestamp,
          error: e instanceof Error ? e.message : String(e)
        })
      }
    }

    // Insert tracking data
    const newTracking = await prismaClient.userTracking.create({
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

    console.log('RAJA: Successfully added tracking data', {
      userId,
      trackingId: newTracking.id,
      utmSource: newTracking.utmSource,
      utmMedium: newTracking.utmMedium,
      utmCampaign: newTracking.utmCampaign,
      affiliateCode: newTracking.affiliateCode
    })
  } catch (error) {
    // Log error but don't throw - tracking should never break the user flow
    console.error('RAJA: CRITICAL - Error adding tracking data', {
      userId,
      errorName: error instanceof Error ? error.name : 'Unknown',
      errorMessage: error instanceof Error ? error.message : String(error),
      errorStack: error instanceof Error ? error.stack : undefined,
      trackingDataSnapshot: {
        referrer: trackingData.referrer?.substring(0, 100), // Truncate for logging
        utm_source: trackingData.utm_source,
        utm_medium: trackingData.utm_medium,
        utm_campaign: trackingData.utm_campaign,
        landing_page: trackingData.landing_page?.substring(0, 100),
        affiliateCode: trackingData.affiliateCode
      }
    })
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
