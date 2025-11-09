'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { initiateOAuthFlow } from '@/lib/server/github-oauth-service'
import type { ActionResult } from '@/types/source-control'

/**
 * Server action to initiate GitHub OAuth flow
 * 
 * Generates OAuth URL with CSRF state parameter and stores state in database.
 * Client should redirect user to the returned authUrl.
 * 
 * @param workspaceId - Optional workspace ID to associate after OAuth completion
 * @returns ActionResult with authUrl and state, or error
 */
export async function initiateGitHubOAuthAction(
  workspaceId?: string
): Promise<ActionResult<{ authUrl: string; state: string }>> {
  try {
    // Verify user is authenticated
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to connect GitHub',
      }
    }

    console.log('[RAJA] Initiating GitHub OAuth for user:', userId, workspaceId ? `workspace: ${workspaceId}` : '')

    // Generate OAuth URL with CSRF state parameter
    const { authUrl, state } = await initiateOAuthFlow(userId, workspaceId)

    console.log('[RAJA] OAuth flow initiated, state:', state)

    return {
      success: true,
      data: { authUrl, state },
    }
  } catch (error) {
    console.error('[RAJA] Error initiating GitHub OAuth:', error)
    
    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to initiate GitHub OAuth flow',
    }
  }
}

