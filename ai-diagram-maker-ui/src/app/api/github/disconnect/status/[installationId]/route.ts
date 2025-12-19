import { NextRequest, NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import { findSourceControlConnectionByInstallationId } from '@/prisma/sourceControlFunctions'

/**
 * GET /api/github/disconnect/status/:installationId
 * 
 * Checks if a GitHub App installation connection still exists in the database.
 * Returns 404 if not found (indicating successful deletion by webhook).
 * 
 * This endpoint is polled by the frontend to detect when the webhook has processed
 * the GitHub App uninstall event and deleted the connection.
 * 
 * Response (if found):
 * - exists: true
 * - displayName: Connection display name
 * 
 * Response (if not found):
 * - 404 status (indicating successful deletion)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ installationId: string }> }
) {
  try {
    // Verify user authentication
    const userId = await getUserId()
    if (!userId) {
      return NextResponse.json(
        { error: 'You must be logged in to check connection status' },
        { status: 401 }
      )
    }

    // Get installation ID from route params
    const { installationId } = await params

    if (!installationId) {
      return NextResponse.json(
        { error: 'Installation ID is required' },
        { status: 400 }
      )
    }

    // Look up connection by installation ID
    const connection = await findSourceControlConnectionByInstallationId(installationId)

    // If not found, return 404 (success indicator for polling)
    if (!connection) {
      return NextResponse.json(
        { exists: false, message: 'Connection successfully deleted' },
        { status: 404 }
      )
    }

    // Verify user ownership
    if (connection.userId !== userId) {
      return NextResponse.json(
        { error: 'You do not have permission to view this connection' },
        { status: 403 }
      )
    }

    // Connection still exists
    return NextResponse.json({
      exists: true,
      displayName: connection.displayName,
    })
  } catch (error) {
    console.error('RAJA: Error checking GitHub connection status:', error)

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to check connection status',
      },
      { status: 500 }
    )
  }
}

