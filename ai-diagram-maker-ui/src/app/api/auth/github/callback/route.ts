import { NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
// TODO: Replace with GitHub App installation callback handler (Task T012)
// import { handleInstallationCallback, validateInstallationState } from '@/lib/server/github-app-service'

/**
 * GitHub App installation callback handler
 * 
 * This route is called by GitHub after user installs the GitHub App.
 * It processes the installation and redirects to setup route.
 * 
 * @route GET /api/auth/github/callback
 * @see specs/001-private-repo-support/contracts/github-app-api.yaml
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  
  // TODO: Implement GitHub App installation callback (Task T012)
  // Expected parameters: installation_id, setup_action, state
  // See: specs/001-private-repo-support/contracts/github-app-api.yaml
  
  const installationId = searchParams.get('installation_id')
  const setupAction = searchParams.get('setup_action')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  console.log('[RAJA] GitHub App callback received:', { 
    installationId, 
    setupAction, 
    state,
    error 
  })

  // Handle installation errors from GitHub
  if (error) {
    console.error('[RAJA] GitHub App installation error:', error, errorDescription)
    const errorMessage = encodeURIComponent(
      errorDescription || 'GitHub App installation failed'
    )
    return NextResponse.redirect(`${origin}/error?message=${errorMessage}`)
  }

  try {
    // Get authenticated user ID
    const userId = await getUserId()
    if (!userId) {
      console.error('[RAJA] No authenticated user in GitHub App callback')
      return NextResponse.redirect(
        `${origin}/auth/login?next=${encodeURIComponent('/diagram/new')}`
      )
    }

    // TODO: Validate state and process installation (Task T012, T012b, T014)
    // For now, return error indicating feature not implemented
    console.error('[RAJA] GitHub App installation callback not yet implemented')
    
    return NextResponse.redirect(
      `${origin}/error?message=${encodeURIComponent(
        'GitHub App installation not yet implemented. Please complete Phase 3 setup (Tasks T012, T012b, T014).'
      )}`
    )

    /* Implementation plan:
    1. Validate state parameter (CSRF protection) - Task T014
    2. Verify installation_id is present
    3. Redirect to /api/auth/github/setup with installation_id and state - Task T012b
    4. Setup route will:
       - Generate installation token
       - Fetch installation details
       - Create SourceControlConnection with githubInstallationId
       - Sync repositories
       - Redirect to appropriate page
    */

  } catch (error) {
    console.error('[RAJA] Error handling GitHub App callback:', error)
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : 'Failed to complete GitHub App installation'
    
    return NextResponse.redirect(
      `${origin}/error?message=${encodeURIComponent(errorMessage)}`
    )
  }
}

