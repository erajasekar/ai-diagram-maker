import { NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import { config } from '@/lib/config'
import { handleOAuthCallback, validateOAuthState } from '@/lib/server/github-oauth-service'

/**
 * GitHub OAuth callback handler
 * 
 * This route is called by GitHub after user authorizes the OAuth app.
 * It exchanges the authorization code for an access token and stores
 * the encrypted token in the database.
 * 
 * @route GET /api/auth/github/callback
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  // Handle OAuth errors from GitHub
  if (error) {
    console.error('[RAJA] GitHub OAuth error:', error, errorDescription)
    const errorMessage = encodeURIComponent(
      errorDescription || 'GitHub authorization failed'
    )
    return NextResponse.redirect(`${origin}/error?message=${errorMessage}`)
  }

  // Validate required parameters
  if (!code || !state) {
    console.error('[RAJA] Missing code or state parameter in OAuth callback')
    return NextResponse.redirect(
      `${origin}/error?message=${encodeURIComponent('Invalid OAuth callback parameters')}`
    )
  }

  try {
    // Get authenticated user ID
    const userId = await getUserId()
    if (!userId) {
      console.error('[RAJA] No authenticated user in OAuth callback')
      return NextResponse.redirect(
        `${origin}/auth/login?next=${encodeURIComponent('/diagram/new')}`
      )
    }

    // Validate OAuth state (CSRF protection)
    const stateData = await validateOAuthState(state, userId)
    if (!stateData) {
      console.error('[RAJA] Invalid or expired OAuth state:', state)
      return NextResponse.redirect(
        `${origin}/error?message=${encodeURIComponent('Invalid or expired OAuth state. Please try again.')}`
      )
    }

    console.log('[RAJA] OAuth state validated, exchanging code for token')

    // Exchange code for access token and create connection
    const connection = await handleOAuthCallback(code, state, userId)

    console.log('[RAJA] GitHub connection created:', connection.id, connection.displayName)

    // Determine redirect URL based on where OAuth was initiated
    let redirectUrl = '/diagram/new'
    if (stateData.workspaceId) {
      // If initiated from a specific workspace, redirect back to it
      redirectUrl = `/workspace/${stateData.workspaceId}/settings?tab=source-control&success=true`
    } else {
      // Default: redirect to diagram creation with success message
      redirectUrl = '/diagram/new?github_connected=true'
    }

    // Handle different environments (local vs production with load balancer)
    const forwardedHost = request.headers.get('x-forwarded-host')
    const isLocalEnv = config.env.isDevelopment

    if (isLocalEnv) {
      return NextResponse.redirect(`${origin}${redirectUrl}`)
    } else if (forwardedHost) {
      return NextResponse.redirect(`https://${forwardedHost}${redirectUrl}`)
    } else {
      return NextResponse.redirect(`${origin}${redirectUrl}`)
    }
  } catch (error) {
    console.error('[RAJA] Error handling GitHub OAuth callback:', error)
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Failed to complete GitHub authorization'
    
    return NextResponse.redirect(
      `${origin}/error?message=${encodeURIComponent(errorMessage)}`
    )
  }
}

