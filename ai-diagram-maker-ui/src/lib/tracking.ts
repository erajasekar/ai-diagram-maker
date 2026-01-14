import { NextRequest } from 'next/server'

/**
 * Tracking data structure from the acquisition_tracking cookie
 */
export interface TrackingData {
  referrer?: string | null
  utm_source?: string | null
  utm_medium?: string | null
  utm_campaign?: string | null
  utm_term?: string | null
  utm_content?: string | null
  landing_page?: string | null
  timestamp?: string | null
  affiliateCode?: string | null
}

/**
 * Parse and retrieve tracking data from the acquisition_tracking cookie
 * @param request - Next.js request object
 * @returns Parsed tracking data or null if cookie is not present or invalid
 */
export function getTrackingCookie(request: NextRequest | Request): TrackingData | null {
  try {
    // Handle both NextRequest and standard Request objects
    let cookieValue: string | undefined
    let cookieSource: 'NextRequest' | 'StandardRequest' | undefined

    if ('cookies' in request && typeof request.cookies.get === 'function') {
      // NextRequest with cookies API
      const cookie = request.cookies.get('acquisition_tracking')
      cookieValue = cookie?.value
      cookieSource = 'NextRequest'
    } else {
      // Standard Request - parse from headers
      const cookieHeader = request.headers.get('cookie')
      cookieSource = 'StandardRequest'
      if (cookieHeader) {
        const cookies = cookieHeader.split(';').map(c => c.trim())
        const trackingCookie = cookies.find(c => c.startsWith('acquisition_tracking='))
        if (trackingCookie) {
          cookieValue = trackingCookie.split('=')[1]
        }
      }
    }

    if (!cookieValue) {
      console.log('RAJA: No acquisition_tracking cookie found', {
        cookieSource,
        requestUrl: request.url,
        hasCookieHeader: !!request.headers.get('cookie')
      })
      return null
    }

    // Decode and parse the JSON value
    const decoded = decodeURIComponent(cookieValue)
    const data = JSON.parse(decoded) as TrackingData

    // Validate that we have at least some tracking data
    if (!data || typeof data !== 'object') {
      console.error('RAJA: Invalid tracking data structure', {
        cookieSource,
        dataType: typeof data,
        cookieValueLength: cookieValue.length
      })
      return null
    }

    console.log('RAJA: Successfully parsed tracking cookie', {
      cookieSource,
      hasReferrer: !!data.referrer,
      hasUtmSource: !!data.utm_source,
      hasUtmMedium: !!data.utm_medium,
      hasUtmCampaign: !!data.utm_campaign,
      hasLandingPage: !!data.landing_page,
      hasAffiliateCode: !!data.affiliateCode
    })

    return data
  } catch (error) {
    // Log error but don't throw - tracking should never break the app
    console.error('RAJA: CRITICAL - Error parsing acquisition_tracking cookie', {
      errorName: error instanceof Error ? error.name : 'Unknown',
      errorMessage: error instanceof Error ? error.message : String(error),
      requestUrl: request.url,
      hasCookieHeader: !!request.headers.get('cookie')
    })
    return null
  }
}
