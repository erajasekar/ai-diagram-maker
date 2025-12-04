import { NextRequest, NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import {
  getSourceControlConnection,
  deleteSourceControlConnection,
  getRepositoriesWithWorkspaces,
} from '@/prisma/sourceControlFunctions'

/**
 * POST /api/github/disconnect/manual
 * 
 * Manual cleanup fallback for when the webhook doesn't fire within the timeout period.
 * Performs the same hard delete as the webhook handler, but initiated by user action.
 * 
 * This is a safety mechanism for webhook delivery failures (rare but possible).
 * 
 * Request body:
 * - connectionId: string
 * 
 * Response:
 * - success: true
 * - message: Confirmation message
 * - deletedRecords: Count of deleted repositories and workspace settings
 */
export async function POST(request: NextRequest) {
  try {
    // Verify user authentication
    const userId = await getUserId()
    if (!userId) {
      return NextResponse.json(
        { error: 'You must be logged in to disconnect a GitHub connection' },
        { status: 401 }
      )
    }

    // Parse request body
    const body = await request.json()
    const { connectionId } = body

    if (!connectionId || typeof connectionId !== 'string') {
      return NextResponse.json(
        { error: 'Invalid request: connectionId is required' },
        { status: 400 }
      )
    }

    // Verify user owns this connection
    const connection = await getSourceControlConnection(connectionId, userId)
    if (!connection) {
      return NextResponse.json(
        { error: 'Connection not found or access denied' },
        { status: 404 }
      )
    }

    // Count repositories and workspace settings before deletion (for feedback)
    const repositories = await getRepositoriesWithWorkspaces(connectionId, userId)
    const workspaceSettingsCount = repositories.reduce(
      (count, repo) => count + repo.workspaces.length,
      0
    )

    console.log('RAJA: Manual cleanup initiated', {
      connectionId,
      installationId: connection.githubInstallationId,
      repositories: repositories.length,
      workspaceSettings: workspaceSettingsCount,
      userId,
    })

    // Delete the connection (cascade deletes repositories and workspace settings)
    await deleteSourceControlConnection(connectionId, userId)

    console.log('RAJA: Manual cleanup completed', {
      connectionId,
      installationId: connection.githubInstallationId,
      userId,
    })

    return NextResponse.json({
      success: true,
      message: 'GitHub connection deleted successfully',
      deletedRecords: {
        repositories: repositories.length,
        workspaceSettings: workspaceSettingsCount,
      },
    })
  } catch (error) {
    console.error('RAJA: Error during manual cleanup:', error)

    // Check if connection was already deleted (Prisma P2025 error)
    if (error instanceof Error && error.message.includes('not found')) {
      return NextResponse.json({
        success: true,
        message: 'Connection already deleted',
        deletedRecords: {
          repositories: 0,
          workspaceSettings: 0,
        },
      })
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to delete connection',
      },
      { status: 500 }
    )
  }
}

