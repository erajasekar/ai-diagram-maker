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
 * Get consent cookie value
 * @param request - Next.js request object
 * @returns Consent value or null if not present
 */
function getConsentCookie(request: NextRequest | Request): string | null {
  try {
    let consentValue: string | undefined

    if ('cookies' in request && typeof request.cookies.get === 'function') {
      // NextRequest with cookies API
      const cookie = request.cookies.get('acquisition_tracking_consent')
      consentValue = cookie?.value
    } else {
      // Standard Request - parse from headers
      const cookieHeader = request.headers.get('cookie')
      if (cookieHeader) {
        const cookies = cookieHeader.split(';').map(c => c.trim())
        const consentCookie = cookies.find(c => c.startsWith('acquisition_tracking_consent='))
        if (consentCookie) {
          // Handle cookie values that may contain '=' by using substring
          consentValue = consentCookie.substring('acquisition_tracking_consent='.length)
        }
      }
    }

    return consentValue || null
  } catch (error) {
    return null
  }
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

    if ('cookies' in request && typeof request.cookies.get === 'function') {
      // NextRequest with cookies API
      const cookie = request.cookies.get('acquisition_tracking')
      cookieValue = cookie?.value
    } else {
      // Standard Request - parse from headers
      const cookieHeader = request.headers.get('cookie')
      if (cookieHeader) {
        const cookies = cookieHeader.split(';').map(c => c.trim())
        const trackingCookie = cookies.find(c => c.startsWith('acquisition_tracking='))
        if (trackingCookie) {
          // Handle cookie values that may contain '=' by using substring
          cookieValue = trackingCookie.substring('acquisition_tracking='.length)
        }
      }
    }

    if (!cookieValue) {
      // Check if user has given consent but cookie is still missing
      const consent = getConsentCookie(request)
      if (!consent || consent !== 'accepted') {
        console.warn('User tracking not available: acquisition_tracking cookie not found and consent not accepted', {
          consentStatus: consent || 'not_set'
        })
      }
      return null
    }

    // Decode and parse the JSON value
    const decoded = decodeURIComponent(cookieValue)
    const data = JSON.parse(decoded) as TrackingData

    // Validate that we have at least some tracking data
    if (!data || typeof data !== 'object') {
      return null
    }

    return data
  } catch (error) {
    // Log error but don't throw - tracking should never break the app
    console.error('Error parsing acquisition_tracking cookie:', error)
    return null
  }
}
