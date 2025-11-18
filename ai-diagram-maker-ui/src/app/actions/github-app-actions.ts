'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { randomBytes } from 'crypto'
import prisma from '@/lib/db'
import type { ActionResult } from '@/types/source-control'

/**
 * CSRF State Management for GitHub App Installation
 * 
 * States are stored in database with 10-minute expiration to prevent CSRF attacks.
 * Each state is tied to a specific user and optionally a workspace ID.
 */

export interface InstallationState {
  state: string
  userId: string
  workspaceId?: string
  returnUrl?: string
  createdAt: Date
}

/**
 * Generate and store a CSRF state parameter for GitHub App installation
 * 
 * The state parameter is used to:
 * 1. Prevent CSRF attacks
 * 2. Associate the installation with the correct user
 * 3. Track optional context (workspace ID, return URL)
 * 
 * @param workspaceId - Optional workspace ID to associate after installation
 * @param returnUrl - Optional URL to redirect to after installation
 * @returns State string to pass to GitHub
 */
export async function createInstallationState(
  workspaceId?: string,
  returnUrl?: string
): Promise<string> {
  const userId = await getUserId()
  if (!userId) {
    throw new Error('You must be logged in to install GitHub App')
  }

  // Generate cryptographically secure random state (32 bytes = 64 hex chars)
  const state = randomBytes(32).toString('hex')

  console.log('[RAJA] Creating installation state:', {
    state: state.substring(0, 16) + '...',
    userId,
    workspaceId,
    returnUrl,
  })

  // Store state in database with 10-minute expiration
  await prisma.$executeRaw`
    INSERT INTO installation_states (state, user_id, workspace_id, return_url, created_at, expires_at)
    VALUES (
      ${state},
      ${userId},
      ${workspaceId || null},
      ${returnUrl || null},
      NOW(),
      NOW() + INTERVAL '10 minutes'
    )
  `

  return state
}

/**
 * Validate and retrieve installation state
 * 
 * Checks that:
 * 1. State exists in database
 * 2. State has not expired (10-minute window)
 * 3. State belongs to the current user
 * 
 * After validation, the state is deleted to prevent reuse.
 * 
 * @param state - State parameter from GitHub callback
 * @returns Installation state data
 * @throws {Error} If state is invalid, expired, or doesn't belong to user
 */
export async function validateInstallationState(
  state: string
): Promise<InstallationState> {
  const userId = await getUserId()
  if (!userId) {
    throw new Error('You must be logged in to complete installation')
  }

  console.log('[RAJA] Validating installation state:', state.substring(0, 16) + '...')

  // Retrieve and delete state in single transaction (prevents replay attacks)
  const result = await prisma.$queryRaw<
    Array<{
      state: string
      user_id: string
      workspace_id: string | null
      return_url: string | null
      created_at: Date
      expires_at: Date
    }>
  >`
    DELETE FROM installation_states
    WHERE state = ${state}
      AND user_id = ${userId}
      AND expires_at > NOW()
    RETURNING *
  `

  if (result.length === 0) {
    console.error('[RAJA] Installation state validation failed: not found or expired')
    throw new Error(
      'Invalid or expired installation state. Please try again. This may be a CSRF attack attempt.'
    )
  }

  const stateData = result[0]

  console.log('[RAJA] Installation state validated successfully:', {
    userId: stateData.user_id,
    workspaceId: stateData.workspace_id,
    returnUrl: stateData.return_url,
  })

  return {
    state: stateData.state,
    userId: stateData.user_id,
    workspaceId: stateData.workspace_id || undefined,
    returnUrl: stateData.return_url || undefined,
    createdAt: stateData.created_at,
  }
}

/**
 * Clean up expired installation states
 * 
 * Removes states older than 10 minutes from database.
 * Should be called periodically (e.g., via cron job or on new state creation).
 */
export async function cleanupExpiredStates(): Promise<void> {
  const result = await prisma.$executeRaw`
    DELETE FROM installation_states
    WHERE expires_at < NOW()
  `

  if (result > 0) {
    console.log(`[RAJA] Cleaned up ${result} expired installation states`)
  }
}

/**
 * Initiate GitHub App installation flow
 * 
 * Generates a unique state parameter and returns the GitHub App installation URL.
 * The user will be redirected to GitHub to install the app on their account/organization.
 * 
 * @param workspaceId - Optional workspace ID to associate after installation
 * @param returnUrl - Optional URL to redirect to after installation completes
 * @returns ActionResult with installation URL
 * 
 * @example
 * ```tsx
 * const result = await initiateGitHubAppInstallAction(workspaceId)
 * if (result.success) {
 *   window.location.href = result.data.installUrl
 * }
 * ```
 */
export async function initiateGitHubAppInstallAction(
  workspaceId?: string,
  returnUrl?: string
): Promise<ActionResult<{ installUrl: string; state: string }>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to install GitHub App',
      }
    }

    console.log('[RAJA] Initiating GitHub App installation:', {
      userId,
      workspaceId,
      returnUrl,
    })

    // Get GitHub App ID from environment
    const appId = process.env.GITHUB_APP_ID
    if (!appId) {
      console.error('[RAJA] GITHUB_APP_ID not configured')
      return {
        success: false,
        error: 'GitHub App is not configured. Please contact support.',
      }
    }

    // Create CSRF state
    const state = await createInstallationState(workspaceId, returnUrl)

    // Clean up expired states (opportunistic cleanup)
    await cleanupExpiredStates().catch((err) => {
      console.error('[RAJA] Failed to cleanup expired states:', err)
      // Non-critical error, continue
    })

    // Construct GitHub App installation URL
    // Documentation: https://docs.github.com/en/apps/sharing-github-apps/sharing-your-github-app#directing-people-to-install-your-github-app
    const installUrl = new URL(`https://github.com/apps/${appId}/installations/new`)
    installUrl.searchParams.set('state', state)

    console.log('[RAJA] GitHub App installation URL generated:', installUrl.toString())

    return {
      success: true,
      data: {
        installUrl: installUrl.toString(),
        state,
      },
    }
  } catch (error) {
    console.error('[RAJA] Error initiating GitHub App installation:', error)

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to initiate GitHub App installation',
    }
  }
}

/**
 * Get installation status by installation ID
 * 
 * Checks if an installation exists and is active.
 * Useful for verifying installation health.
 * 
 * @param installationId - GitHub App installation ID
 * @returns ActionResult with installation status
 */
export async function getInstallationStatusAction(
  installationId: string
): Promise<ActionResult<{ isActive: boolean; displayName?: string }>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to check installation status',
      }
    }

    console.log('[RAJA] Checking installation status:', installationId)

    // Query connection by installation ID
    const connection = await prisma.sourceControlConnection.findFirst({
      where: {
        userId,
        provider: 'github',
        githubInstallationId: installationId,
      },
      select: {
        isActive: true,
        displayName: true,
      },
    })

    if (!connection) {
      return {
        success: false,
        error: 'Installation not found',
      }
    }

    console.log('[RAJA] Installation status:', {
      installationId,
      isActive: connection.isActive,
      displayName: connection.displayName,
    })

    return {
      success: true,
      data: {
        isActive: connection.isActive,
        displayName: connection.displayName,
      },
    }
  } catch (error) {
    console.error('[RAJA] Error checking installation status:', error)

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to check installation status',
    }
  }
}

