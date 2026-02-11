import { prismaClient } from './db'

/**
 * Icon analytics database operations
 * Following the same pattern as other prisma function files
 */

export interface MissingIconData {
  id: string
  query: string
  requestCount: number
  lastRequestedAt: Date
  createdAt: Date
}

export interface IconUsageData {
  iconUrl: string
  query: string
  count: number
}

/**
 * Log a successful icon search
 */
export async function logSuccessfulIconSearch(query: string, iconUrl: string): Promise<void> {
  try {
    await prismaClient.iconSearchLog.create({ 
      data: { query, iconUrl }
    })
  } catch (error) {
    console.error('RAJA Failed to log icon search:', error)
  }
}

/**
 * Track a missing icon request (upsert with increment)
 */
export async function trackMissingIcon(query: string): Promise<void> {
  try {
    await prismaClient.missingIconRequest.upsert({
      where: { query },
      update: {
        requestCount: { increment: 1 },
        lastRequestedAt: new Date()
      },
      create: {
        query,
        lastRequestedAt: new Date(),
        requestCount: 1
      }
    })
  } catch (error) {
    console.error('RAJA Failed to track missing icon:', error)
  }
}

/**
 * Get top missing icons by request count
 */
export async function getTopMissingIcons(limit: number = 50): Promise<MissingIconData[]> {
  try {
    const results = await prismaClient.missingIconRequest.findMany({
      where: { status: 'pending' },
      orderBy: { requestCount: 'desc' },
      take: limit,
      select: {
        id: true,
        query: true,
        requestCount: true,
        lastRequestedAt: true,
        createdAt: true
      }
    })
    
    return results
  } catch (error) {
    console.error('RAJA Failed to get top missing icons:', error)
    return []
  }
}

/**
 * Get most used icon URLs with their usage count
 */
export async function getMostUsedIcons(limit: number = 100): Promise<IconUsageData[]> {
  try {
    const results = await prismaClient.iconSearchLog.groupBy({
      by: ['iconUrl', 'query'],
      _count: {
        iconUrl: true
      },
      orderBy: {
        _count: {
          iconUrl: 'desc'
        }
      },
      take: limit
    })
    
    return results.map(r => ({
      iconUrl: r.iconUrl,
      query: r.query,
      count: r._count.iconUrl
    }))
  } catch (error) {
    console.error('RAJA Failed to get most used icons:', error)
    return []
  }
}

/**
 * Get total successful search count
 */
export async function getTotalSuccessfulSearches(): Promise<number> {
  try {
    return await prismaClient.iconSearchLog.count()
  } catch (error) {
    console.error('RAJA Failed to get total successful searches:', error)
    return 0
  }
}

/**
 * Get total missing icon request count
 */
export async function getTotalMissingRequests(): Promise<number> {
  try {
    const result = await prismaClient.missingIconRequest.aggregate({
      _sum: { requestCount: true }
    })
    return result._sum.requestCount || 0
  } catch (error) {
    console.error('RAJA Failed to get total missing requests:', error)
    return 0
  }
}

/**
 * Update missing icon request status
 */
export async function updateMissingIconStatus(
  id: string,
  status: string,
  resolvedIconUrl?: string,
  notes?: string
): Promise<boolean> {
  try {
    await prismaClient.missingIconRequest.update({
      where: { id },
      data: {
        status,
        resolvedIconUrl,
        notes
      }
    })
    return true
  } catch (error) {
    console.error('RAJA Failed to update missing icon status:', error)
    return false
  }
}
