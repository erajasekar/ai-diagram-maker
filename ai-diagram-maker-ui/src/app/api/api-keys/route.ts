import { NextRequest, NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import { createApiKey, listApiKeys } from '@/prisma/apiKeyFunctions'

/**
 * GET /api/api-keys
 * Lists all API keys for the authenticated user
 */
export async function GET() {
  try {
    const userId = await getUserId()
    const apiKeys = await listApiKeys(userId)

    return NextResponse.json({ apiKeys })
  } catch (error) {
    console.error('Error listing API keys:', error)
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Failed to list API keys' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/api-keys
 * Creates a new API key for the authenticated user
 * 
 * Body:
 * {
 *   "name": "My API Key",
 *   "expiresAt": "2025-12-31T23:59:59Z" // optional
 * }
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId()
    const body = await request.json()

    const { name, expiresAt } = body

    if (!name || typeof name !== 'string') {
      return NextResponse.json(
        { error: 'Name is required and must be a string' },
        { status: 400 }
      )
    }

    const expiresAtDate = expiresAt ? new Date(expiresAt) : undefined

    const { apiKey, record } = await createApiKey(userId, name, expiresAtDate)

    return NextResponse.json({
      apiKey, // Plain text key - only shown once!
      id: record.id,
      name: record.name,
      expiresAt: record.expiresAt,
      createdAt: record.createdAt,
      message: 'API key created successfully. Save this key securely - it will not be shown again.',
    })
  } catch (error) {
    console.error('Error creating API key:', error)
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.json(
      { error: 'Failed to create API key' },
      { status: 500 }
    )
  }
}

