import { NextRequest, NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import { getSourceControlConnection, getRepositoriesWithWorkspaces } from '@/prisma/sourceControlFunctions'

/**
 * POST /api/github/disconnect/initiate
 * 
 * Initiates the GitHub App disconnect process by providing the GitHub settings URL
 * and information about affected workspaces.
 * 
 * Request body:
 * - connectionId: string
 * 
 * Response:
 * - githubSettingsUrl: URL to GitHub App installation settings
 * - installationId: GitHub installation ID
 * - displayName: Connection display name
 * - affectedWorkspaces: Number of workspaces using repositories from this connection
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

    // Verify this is a GitHub App connection
    if (!connection.githubInstallationId) {
      return NextResponse.json(
        { error: 'This connection is not a GitHub App installation' },
        { status: 400 }
      )
    }

    // Generate GitHub settings URL
    const githubSettingsUrl = `https://github.com/settings/installations/${connection.githubInstallationId}`

    // Count affected workspaces
    const repositories = await getRepositoriesWithWorkspaces(connectionId, userId)
    const affectedWorkspaces = repositories.reduce(
      (count, repo) => count + repo.workspaces.length,
      0
    )

    console.log('RAJA: GitHub disconnect initiated', {
      connectionId,
      installationId: connection.githubInstallationId,
      affectedWorkspaces,
      userId,
    })

    return NextResponse.json({
      githubSettingsUrl,
      installationId: connection.githubInstallationId,
      displayName: connection.displayName,
      affectedWorkspaces,
    })
  } catch (error) {
    console.error('RAJA: Error initiating GitHub disconnect:', error)

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to initiate disconnect',
      },
      { status: 500 }
    )
  }
}

