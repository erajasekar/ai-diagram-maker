import { NextRequest, NextResponse } from 'next/server'
import { 
  getMostUsedIcons, 
  getTotalSuccessfulSearches, 
  getTotalMissingRequests 
} from '@/prisma/iconAnalyticsFunctions'

/**
 * GET /api/admin/icon-stats
 * Get icon search statistics and most used icons
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '100')
    
    // Get total counts and most used icons in parallel
    const [totalSearches, totalMissing, mostUsed] = await Promise.all([
      getTotalSuccessfulSearches(),
      getTotalMissingRequests(),
      getMostUsedIcons(limit)
    ])
    
    // Calculate success rate
    const total = totalSearches + totalMissing
    const successRate = total > 0 
      ? ((totalSearches / total) * 100).toFixed(2) + '%'
      : '0%'
    
    return NextResponse.json({
      totalSearches,
      totalMissingRequests: totalMissing,
      successRate,
      mostUsedIcons: mostUsed
    })
  } catch (error) {
    console.error('RAJA Failed to get icon stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    )
  }
}
