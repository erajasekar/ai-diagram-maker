'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { randomBytes } from 'crypto'
import type { ActionResult } from '@/types/source-control'
import {
  createGitHubAppInstallationState as createState,
  consumeGitHubAppInstallationState,
  deleteExpiredGitHubAppInstallationStates,
} from '@/prisma/installationFunctions'
import { prismaClient } from '@/prisma/db'

/**
 * CSRF State Management for GitHub App Installation
 * 
 * States are stored in database with 10-minute expiration to prevent CSRF attacks.
 * Each state is tied to a specific user and optionally a workspace ID.
 */

export interface GitHubAppInstallationState {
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
  const expiresAt = new Date()
  expiresAt.setMinutes(expiresAt.getMinutes() + 10)

  await createState({
    state,
    userId,
    workspaceId,
    returnUrl,
    expiresAt,
  })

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
): Promise<GitHubAppInstallationState> {
  const userId = await getUserId()
  if (!userId) {
    throw new Error('You must be logged in to complete installation')
  }

  console.log('[RAJA] Validating installation state:', state.substring(0, 16) + '...')

  // Consume state (find, validate, and delete in one operation)
  // This prevents replay attacks by ensuring state is used only once
  const stateData = await consumeGitHubAppInstallationState(state, userId)

  console.log('[RAJA] Installation state validated successfully:', {
    userId: stateData.userId,
    workspaceId: stateData.workspaceId,
    returnUrl: stateData.returnUrl,
  })

  return {
    state: stateData.state,
    userId: stateData.userId,
    workspaceId: stateData.workspaceId || undefined,
    returnUrl: stateData.returnUrl || undefined,
    createdAt: stateData.createdAt,
  }
}

/**
 * Clean up expired installation states
 * 
 * Removes states older than 10 minutes from database.
 * Should be called periodically (e.g., via cron job or on new state creation).
 */
export async function cleanupExpiredStates(): Promise<void> {
  const count = await deleteExpiredGitHubAppInstallationStates()

  if (count > 0) {
    console.log(`[RAJA] Cleaned up ${count} expired installation states`)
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

    // Get GitHub App slug from environment (used in installation URL)
    // Note: This is the app name/slug (e.g., 'ai-diagram-maker-dev'), not the numeric ID
    const appSlug = process.env.GITHUB_APP_SLUG
    if (!appSlug) {
      console.error('[RAJA] GITHUB_APP_SLUG not configured')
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
    // URL format: https://github.com/apps/{APP_SLUG}/installations/new
    const installUrl = new URL(`https://github.com/apps/${appSlug}/installations/new`)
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
    const connection = await prismaClient.sourceControlConnection.findFirst({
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

