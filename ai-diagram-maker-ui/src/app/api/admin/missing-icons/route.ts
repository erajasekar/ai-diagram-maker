import { NextRequest, NextResponse } from 'next/server'
import { getTopMissingIcons, updateMissingIconStatus } from '@/prisma/iconAnalyticsFunctions'

/**
 * GET /api/admin/missing-icons
 * Get top missing icons by request count
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '50')
    
    const missingIcons = await getTopMissingIcons(limit)
    
    return NextResponse.json({
      missingIcons,
      total: missingIcons.length
    })
  } catch (error) {
    console.error('RAJA Failed to get missing icons:', error)
    return NextResponse.json(
      { error: 'Failed to fetch missing icons' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/admin/missing-icons
 * Update missing icon request status
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, status, resolvedIconUrl, notes } = body
    
    if (!id || !status) {
      return NextResponse.json(
        { error: 'Missing required fields: id and status' },
        { status: 400 }
      )
    }
    
    const success = await updateMissingIconStatus(id, status, resolvedIconUrl, notes)
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update missing icon' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('RAJA Failed to update missing icon:', error)
    return NextResponse.json(
      { error: 'Failed to update missing icon' },
      { status: 500 }
    )
  }
}
