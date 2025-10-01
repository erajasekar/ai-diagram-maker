import { NextRequest, NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import { revokeApiKey, deleteApiKey, getApiKeyById } from '@/prisma/apiKeyFunctions'

/**
 * GET /api/api-keys/[id]
 * Gets a specific API key
 */
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params
    const userId = await getUserId()
    const apiKey = await getApiKeyById(params.id, userId)

    if (!apiKey) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 })
    }

    return NextResponse.json({ apiKey })
  } catch (error) {
    console.error('Error getting API key:', error)
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Failed to get API key' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/api-keys/[id]
 * Revokes (deactivates) an API key
 */
export async function PATCH(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params
    const userId = await getUserId()
    const result = await revokeApiKey(params.id, userId)

    if (result.count === 0) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 })
    }

    return NextResponse.json({ 
      message: 'API key revoked successfully',
      id: params.id 
    })
  } catch (error) {
    console.error('Error revoking API key:', error)
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Failed to revoke API key' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/api-keys/[id]
 * Permanently deletes an API key
 */
export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params
    const userId = await getUserId()
    const result = await deleteApiKey(params.id, userId)

    if (result.count === 0) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 })
    }

    return NextResponse.json({ 
      message: 'API key deleted successfully',
      id: params.id 
    })
  } catch (error) {
    console.error('Error deleting API key:', error)
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Failed to delete API key' },
      { status: 500 }
    )
  }
}

