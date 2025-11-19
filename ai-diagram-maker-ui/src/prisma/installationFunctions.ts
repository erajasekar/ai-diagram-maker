/**
 * Prisma functions for GitHub App installation state management
 * 
 * Provides CRUD operations for GitHubAppInstallationState table used for CSRF protection
 * during GitHub App installation flow.
 * 
 * Installation states are temporary (10-minute expiration) and used once.
 */

import { prismaClient } from './db';

export interface GitHubAppInstallationStateData {
  state: string;
  userId: string;
  workspaceId: string | null;
  returnUrl: string | null;
  createdAt: Date;
  expiresAt: Date;
}

export interface CreateGitHubAppInstallationStateParams {
  state: string;
  userId: string;
  workspaceId?: string;
  returnUrl?: string;
  expiresAt: Date;
}

// ============================================================================
// GitHubAppInstallationState Functions
// ============================================================================

/**
 * Create a new installation state for CSRF protection
 * 
 * @param params - Installation state parameters
 * @returns Created installation state
 */
export async function createGitHubAppInstallationState(
  params: CreateGitHubAppInstallationStateParams
): Promise<GitHubAppInstallationStateData> {
  return await prismaClient.githubAppInstallationState.create({
    data: {
      state: params.state,
      userId: params.userId,
      workspaceId: params.workspaceId ?? null,
      returnUrl: params.returnUrl ?? null,
      expiresAt: params.expiresAt,
    },
  });
}

/**
 * Find and validate an installation state
 * Does NOT delete the state - use consumeGitHubAppInstallationState for that
 * 
 * @param state - State parameter from GitHub callback
 * @param userId - User ID to verify ownership
 * @returns Installation state if found and valid, null otherwise
 */
export async function findGitHubAppInstallationState(
  state: string,
  userId: string
): Promise<GitHubAppInstallationStateData | null> {
  return await prismaClient.githubAppInstallationState.findFirst({
    where: {
      state,
      userId,
      expiresAt: {
        gt: new Date(), // Not expired
      },
    },
  });
}

/**
 * Consume (find and delete) an installation state
 * This is the primary validation method - ensures state is used only once
 * 
 * @param state - State parameter from GitHub callback
 * @param userId - User ID to verify ownership
 * @returns Installation state if found and valid, null otherwise
 * @throws Error if state is invalid, expired, or doesn't belong to user
 */
export async function consumeGitHubAppInstallationState(
  state: string,
  userId: string
): Promise<GitHubAppInstallationStateData> {
  // First, find the state
  const stateData = await prismaClient.githubAppInstallationState.findFirst({
    where: {
      state,
      userId,
      expiresAt: {
        gt: new Date(), // Not expired
      },
    },
  });

  if (!stateData) {
    throw new Error(
      'Invalid or expired installation state. Please try again. This may be a CSRF attack attempt.'
    );
  }

  // Delete the state to prevent reuse (CSRF protection)
  await prismaClient.githubAppInstallationState.delete({
    where: {
      state,
    },
  });

  return stateData;
}

/**
 * Delete expired installation states
 * Should be called periodically for cleanup
 * 
 * @returns Number of deleted states
 */
export async function deleteExpiredGitHubAppInstallationStates(): Promise<number> {
  const result = await prismaClient.githubAppInstallationState.deleteMany({
    where: {
      expiresAt: {
        lt: new Date(),
      },
    },
  });

  return result.count;
}

/**
 * Delete a specific installation state
 * Useful for cleanup after successful use or error handling
 * 
 * @param state - State to delete
 */
export async function deleteGitHubAppInstallationState(state: string): Promise<void> {
  await prismaClient.githubAppInstallationState.delete({
    where: {
      state,
    },
  });
}

/**
 * Delete all installation states for a user
 * Useful for cleanup when user logs out or deletes account
 * 
 * @param userId - User ID
 * @returns Number of deleted states
 */
export async function deleteUserGitHubAppInstallationStates(userId: string): Promise<number> {
  const result = await prismaClient.githubAppInstallationState.deleteMany({
    where: {
      userId,
    },
  });

  return result.count;
}

/**
 * Count installation states for a user
 * Useful for monitoring and rate limiting
 * 
 * @param userId - User ID
 * @returns Number of active states
 */
export async function countUserGitHubAppInstallationStates(userId: string): Promise<number> {
  return await prismaClient.githubAppInstallationState.count({
    where: {
      userId,
      expiresAt: {
        gt: new Date(), // Only count non-expired states
      },
    },
  });
}

