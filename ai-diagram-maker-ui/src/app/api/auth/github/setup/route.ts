/**
 * GitHub App Installation Setup Route
 * 
 * Completes the installation setup by:
 * 1. Generating installation access token from installation ID
 * 2. Fetching user/organization details from GitHub
 * 3. Creating SourceControlConnection record
 * 4. Syncing accessible repositories to database
 * 5. Redirecting to appropriate page (repository selection or settings)
 * 
 * This route is called by the callback route after state validation.
 * 
 * Query Parameters:
 * - installation_id: GitHub App installation ID (required)
 * - workspace_id: Optional workspace ID to associate
 * - return_url: Optional URL to redirect to after setup
 */

import { NextRequest, NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import {
  generateInstallationToken,
  getInstallation,
  listInstallationRepositories,
} from '@/lib/server/github-app-service'
import {
  syncRepositoriesToDatabase,
} from '@/lib/server/github-api-service'
import {
  createSourceControlConnection,
  findSourceControlConnectionByInstallationId,
} from '@/prisma/sourceControlFunctions'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const installationId = searchParams.get('installation_id')
    const workspaceId = searchParams.get('workspace_id')
    const returnUrl = searchParams.get('return_url')

    console.log('[RAJA] GitHub App setup started:', {
      installationId,
      workspaceId,
      returnUrl,
    })

    // Validate required parameters
    if (!installationId) {
      console.error('[RAJA] Missing installation_id in setup')
      return NextResponse.json(
        {
          error: 'Invalid Request',
          message: 'Missing installation ID',
        },
        { status: 400 }
      )
    }

    // Get authenticated user
    const userId = await getUserId()
    if (!userId) {
      console.error('[RAJA] User not authenticated in setup')
      return NextResponse.json(
        {
          error: 'Unauthorized',
          message: 'You must be logged in to complete installation',
        },
        { status: 401 }
      )
    }

    console.log('[RAJA] User authenticated:', userId)

    // Check if installation already exists
    const existingConnection = await findSourceControlConnectionByInstallationId(
      installationId
    )

    if (existingConnection) {
      console.log('[RAJA] Installation already exists:', existingConnection.id)

      // Verify it belongs to this user
      if (existingConnection.userId !== userId) {
        console.error('[RAJA] Installation belongs to different user')
        return NextResponse.json(
          {
            error: 'Forbidden',
            message: 'This installation belongs to another user',
          },
          { status: 403 }
        )
      }

      // Installation already exists, redirect to success
      return redirectToSuccess(request, existingConnection.id, workspaceId, returnUrl)
    }

    // Generate installation access token
    let accessToken: string
    try {
      console.log('[RAJA] Generating installation access token')
      accessToken = await generateInstallationToken(installationId)
    } catch (error) {
      console.error('[RAJA] Failed to generate installation token:', error)
      return NextResponse.json(
        {
          error: 'Installation Error',
          message: 'Failed to generate installation access token. Please try again.',
        },
        { status: 500 }
      )
    }

    // Get installation details from GitHub
    let installation
    try {
      console.log('[RAJA] Fetching installation details from GitHub')
      installation = await getInstallation(installationId)
    } catch (error) {
      console.error('[RAJA] Failed to fetch installation details:', error)
      return NextResponse.json(
        {
          error: 'GitHub API Error',
          message: 'Failed to fetch installation details from GitHub',
        },
        { status: 500 }
      )
    }

    console.log('[RAJA] Installation details retrieved:', {
      accountType: installation.account.type,
      accountLogin: installation.account.login,
      accountId: installation.account.id,
    })

    // Create SourceControlConnection record
    let connection
    try {
      console.log('[RAJA] Creating source control connection in database')

      // For GitHub App, we store installation ID (not access token)
      // Access tokens are generated on-demand from installation ID
      connection = await createSourceControlConnection({
        userId,
        provider: 'github',
        accessToken: '', // Empty access token - not used for GitHub App
        displayName: installation.account.login,
        metadata: {
          account_type: installation.account.type,
          account_login: installation.account.login,
          account_id: String(installation.account.id),
          avatar_url: installation.account.avatar_url,
          profile_url: `https://github.com/${installation.account.login}`,
          installation_id: installationId,
        },
        githubInstallationId: installationId, // GitHub App installation ID
      })

      console.log('[RAJA] Source control connection created:', connection.id)
    } catch (error) {
      console.error('[RAJA] Failed to create source control connection:', error)
      return NextResponse.json(
        {
          error: 'Database Error',
          message: 'Failed to save connection to database',
        },
        { status: 500 }
      )
    }

    // Fetch and sync repositories
    try {
      console.log('[RAJA] Fetching and syncing repositories from GitHub')

      const result = await listInstallationRepositories(installationId, {
        perPage: 100,
      })

      console.log('[RAJA] Found', result.repositories.length, 'repositories')

      // Sync repositories to database
      await syncRepositoriesToDatabase(connection.id, result.repositories)

      console.log('[RAJA] Repositories synced successfully')
    } catch (error) {
      console.error('[RAJA] Failed to sync repositories:', error)
      // Non-critical error - connection is created, repositories can be synced later
      console.log('[RAJA] Continuing despite repository sync failure')
    }

    // Redirect to success page
    return redirectToSuccess(request, connection.id, workspaceId, returnUrl)
  } catch (error) {
    console.error('[RAJA] Error in GitHub App setup:', error)

    return NextResponse.json(
      {
        error: 'Internal Server Error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to complete installation setup',
      },
      { status: 500 }
    )
  }
}

/**
 * Redirect to appropriate success page based on context
 */
function redirectToSuccess(
  request: NextRequest,
  connectionId: string,
  workspaceId?: string | null,
  returnUrl?: string | null
): NextResponse {
  // If return URL provided, use it
  if (returnUrl) {
    const url = new URL(returnUrl, request.url)
    url.searchParams.set('connection_id', connectionId)
    url.searchParams.set('github_connected', 'true')
    console.log('[RAJA] Redirecting to return URL:', url.toString())
    return NextResponse.redirect(url)
  }

  // If workspace ID provided, redirect to chat with repository selection prompt
  if (workspaceId) {
    const url = new URL('/chat', request.url)
    url.searchParams.set('workspace_id', workspaceId)
    url.searchParams.set('connection_id', connectionId)
    url.searchParams.set('select_repo', 'true')
    console.log('[RAJA] Redirecting to chat for repository selection')
    return NextResponse.redirect(url)
  }

  // Default: redirect to source control settings page
  const url = new URL('/account/source-control', request.url)
  url.searchParams.set('success', 'true')
  url.searchParams.set('connection_id', connectionId)
  console.log('[RAJA] Redirecting to source control settings')
  return NextResponse.redirect(url)
}

