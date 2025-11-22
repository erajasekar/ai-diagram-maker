'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import {
  getSourceControlConnections,
  getSourceControlConnection,
  deactivateSourceControlConnection,
  getRepositoriesForConnection,
  getRepository,
  getWorkspaceSourceControlSettings as getWorkspaceSettings,
  associateRepositoryWithWorkspace,
  getWorkspaceOwner,
} from '@/prisma/sourceControlFunctions'
import {
  generateInstallationToken,
} from '@/lib/server/github-app-service'
import {
  listUserRepositories,
  listBranches,
  syncRepositoriesToDatabase,
  parseRepositoryFullName,
} from '@/lib/server/github-api-service'
import type {
  ActionResult,
  Connection,
  Repository,
  Branch,
  WorkspaceSourceControlSettings,
} from '@/types/source-control'

/**
 * Get all active source control connections for the current user
 * 
 * @param provider - Optional filter by provider (e.g., 'github')
 * @returns ActionResult with array of connections
 */
export async function getSourceControlConnectionsAction(
  provider?: string
): Promise<ActionResult<Connection[]>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to view connections',
      }
    }

    const connections = await getSourceControlConnections(userId, provider)

    // Transform to include repository count
    const connectionsWithCount = await Promise.all(
      connections.map(async (conn) => {
        const repos = await getRepositoriesForConnection(conn.id)
        return {
          ...conn,
          repositoryCount: repos.length,
        }
      })
    )

    return {
      success: true,
      data: connectionsWithCount,
    }
  } catch (error) {
    console.error('Error fetching source control connections:', error)
    
    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to fetch connections',
    }
  }
}

/**
 * Disconnect (deactivate) a source control connection
 * 
 * @param connectionId - ID of the connection to disconnect
 * @returns ActionResult with disconnected status and affected workspaces count
 */
export async function disconnectSourceControlConnectionAction(
  connectionId: string
): Promise<ActionResult<{ disconnected: boolean; affectedWorkspaces: number }>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to disconnect',
      }
    }

    // Verify user owns this connection
    const connection = await getSourceControlConnection(connectionId, userId)
    if (!connection) {
      return {
        success: false,
        error: 'Connection not found or access denied',
      }
    }

    // Get repositories to count affected workspaces
    const repositories = await getRepositoriesForConnection(connectionId)
    // Count workspaces using each repository
    // Note: This is a simplified count - in production you might want to get actual workspace names
    const affectedWorkspaces = repositories.length

    // Deactivate the connection
    await deactivateSourceControlConnection(connectionId, userId)

    // Revalidate relevant paths
    revalidatePath('/account/source-control')
    revalidatePath('/diagram/new')
    revalidatePath('/workspace')

    return {
      success: true,
      data: {
        disconnected: true,
        affectedWorkspaces,
      },
    }
  } catch (error) {
    console.error('Error disconnecting source control connection:', error)
    
    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to disconnect connection',
    }
  }
}

/**
 * List all repositories accessible via a connection
 * Fetches from GitHub API and syncs to database
 * 
 * @param connectionId - ID of the source control connection
 * @param forceRefresh - Force refresh from GitHub API (ignore cache)
 * @returns ActionResult with array of repositories
 */
export async function listRepositoriesForConnectionAction(
  connectionId: string,
  forceRefresh: boolean = false
): Promise<ActionResult<Repository[]>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to list repositories',
      }
    }

    // Verify user owns this connection
    const connection = await getSourceControlConnection(connectionId, userId)
    if (!connection) {
      return {
        success: false,
        error: 'Connection not found or access denied',
      }
    }

    // Check if connection is active
    if (!connection.isActive) {
      return {
        success: false,
        error: 'Connection is inactive. Please reconnect your GitHub account.',
      }
    }

    let repositories: Repository[]

    // GitHub App approach: generate installation token from installation ID, not decrypt stored token
    if (forceRefresh && connection.githubInstallationId) {
      try {
        // Generate installation token from installation ID
        const accessToken = await generateInstallationToken(
          connection.githubInstallationId
        )

        // Fetch repositories from GitHub API
        const { repositories: githubRepos } = await listUserRepositories(accessToken, {
          type: 'all',
          sort: 'updated',
          perPage: 100,
        })

        // Sync to database
        repositories = await syncRepositoriesToDatabase(connectionId, githubRepos)
      } catch (error) {
        console.error('Failed to fetch repositories from GitHub:', error)
        return {
          success: false,
          error: error instanceof Error 
            ? error.message 
            : 'Failed to fetch repositories from GitHub',
        }
      }
    } else {
      // Use cached repositories from database
      repositories = await getRepositoriesForConnection(connectionId)
      
      if (repositories.length === 0) {
        // If no cached repos and we have installation ID, try to sync
        if (connection.githubInstallationId) {
          try {
            const accessToken = await generateInstallationToken(
              connection.githubInstallationId
            )
            const { repositories: githubRepos } = await listUserRepositories(accessToken, {
              type: 'all',
              sort: 'updated',
              perPage: 100,
            })
            repositories = await syncRepositoriesToDatabase(connectionId, githubRepos)
          } catch (error) {
            console.error('Failed to sync repositories:', error)
            return {
              success: false,
              error: 'No repositories found. Try reconnecting your GitHub account.',
            }
          }
        } else {
          return {
            success: false,
            error: 'No repositories found. Try reconnecting your GitHub account.',
          }
        }
      }
    }

    return {
      success: true,
      data: repositories,
    }
  } catch (error) {
    console.error('Error listing repositories:', error)
    
    // Handle specific error cases
    if (error instanceof Error && error.message.includes('401')) {
      return {
        success: false,
        error: 'GitHub token expired. Please reconnect your account.',
      }
    }

    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to list repositories',
    }
  }
}

/**
 * List all branches for a repository
 * Used in branch selector during diagram generation
 * 
 * @param repositoryId - ID of the repository
 * @returns ActionResult with array of branches
 */
export async function listBranchesForRepositoryAction(
  repositoryId: string
): Promise<ActionResult<Branch[]>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to list branches',
      }
    }

    // Get repository with connection
    const repository = await getRepository(repositoryId, userId)
    if (!repository) {
      return {
        success: false,
        error: 'Repository not found or access denied',
      }
    }

    // Get connection and verify it's active
    const connection = await getSourceControlConnection(repository.connectionId, userId)
    if (!connection || !connection.isActive) {
      return {
        success: false,
        error: 'Connection is inactive. Please reconnect your GitHub account.',
      }
    }

    // Check if we have installation ID for GitHub App
    if (!connection.githubInstallationId) {
      return {
        success: false,
        error: 'GitHub App installation not found. Please reconnect your account.',
      }
    }

    // Generate installation token from installation ID
    const accessToken = await generateInstallationToken(connection.githubInstallationId)

    // Parse repository full name (owner/repo)
    const { owner, repo } = parseRepositoryFullName(repository.fullName)

    // Fetch branches from GitHub API
    const { branches: githubBranches } = await listBranches(accessToken, owner, repo)

    // Transform to our Branch type (preserve commit structure)
    const branches: Branch[] = githubBranches.map((branch) => ({
      name: branch.name,
      commit: {
        sha: branch.commit.sha,
        url: branch.commit.url,
      },
      protected: branch.protected,
    }))

    return {
      success: true,
      data: branches,
    }
  } catch (error) {
    console.error('Error listing branches:', error)
    
    if (error instanceof Error && error.message.includes('401')) {
      return {
        success: false,
        error: 'GitHub token expired. Please reconnect your account.',
      }
    }

    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to list branches',
    }
  }
}

/**
 * Get access token for a repository
 * Used to fetch repository content (files, branches, etc.)
 * 
 * @param repositoryId - ID of the repository
 * @returns ActionResult with access token
 */
export async function getRepositoryAccessTokenAction(
  repositoryId: string
): Promise<ActionResult<{ accessToken: string; owner: string; repo: string }>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to access repository',
      }
    }

    // Get repository with connection
    const repository = await getRepository(repositoryId, userId)
    if (!repository) {
      return {
        success: false,
        error: 'Repository not found or access denied',
      }
    }

    // Get connection and verify it's active
    const connection = await getSourceControlConnection(repository.connectionId, userId)
    if (!connection || !connection.isActive) {
      return {
        success: false,
        error: 'Connection is inactive. Please reconnect your GitHub account.',
      }
    }

    // Check if we have installation ID for GitHub App
    if (!connection.githubInstallationId) {
      return {
        success: false,
        error: 'GitHub App installation not found. Please reconnect your account.',
      }
    }

    // Generate installation token from installation ID
    const accessToken = await generateInstallationToken(connection.githubInstallationId)

    // Parse repository full name (owner/repo)
    const { owner, repo } = parseRepositoryFullName(repository.fullName)

    return {
      success: true,
      data: {
        accessToken,
        owner,
        repo,
      },
    }
  } catch (error) {
    console.error('Error getting repository access token:', error)

    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to get repository access token',
    }
  }
}

/**
 * Associate a repository with a workspace
 * Creates or updates WorkspaceSourceControlSettings
 * Note: Branch is NOT stored - users select branch per diagram run
 * 
 * @param workspaceId - ID of the workspace
 * @param repositoryId - ID of the repository to associate
 * @returns ActionResult with workspace source control settings
 */
export async function associateRepositoryWithWorkspaceAction(
  workspaceId: string,
  repositoryId: string
): Promise<ActionResult<WorkspaceSourceControlSettings>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to associate a repository',
      }
    }

    // Verify user owns the workspace
    const workspaceOwner = await getWorkspaceOwner(workspaceId)
    if (workspaceOwner !== userId) {
      return {
        success: false,
        error: 'You do not have permission to modify this workspace',
      }
    }

    // Verify user has access to the repository
    const repository = await getRepository(repositoryId, userId)
    if (!repository) {
      return {
        success: false,
        error: 'Repository not found or access denied',
      }
    }

    // Create or update workspace source control settings
    const settings = await associateRepositoryWithWorkspace(
      workspaceId,
      repositoryId,
      repository.defaultBranch // Default branch as fallback
    )

    // Revalidate relevant paths
    revalidatePath(`/workspace/${workspaceId}`)
    revalidatePath(`/workspace/${workspaceId}/settings`)
    revalidatePath('/diagram/new')

    return {
      success: true,
      data: settings,
    }
  } catch (error) {
    console.error('Error associating repository with workspace:', error)
    
    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to associate repository',
    }
  }
}

/**
 * Get source control settings for a workspace (if any)
 * 
 * @param workspaceId - ID of the workspace
 * @returns ActionResult with settings or null if no repository associated
 */
export async function getWorkspaceSourceControlSettingsAction(
  workspaceId: string
): Promise<ActionResult<WorkspaceSourceControlSettings | null>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to view workspace settings',
      }
    }

    // Verify user owns the workspace
    const workspaceOwner = await getWorkspaceOwner(workspaceId)
    if (workspaceOwner !== userId) {
      return {
        success: false,
        error: 'You do not have permission to view this workspace',
      }
    }

    // Get settings (may be null if no repository associated)
    const settings = await getWorkspaceSettings(workspaceId, userId)

    return {
      success: true,
      data: settings,
    }
  } catch (error) {
    console.error('Error fetching workspace source control settings:', error)
    
    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to fetch workspace settings',
    }
  }
}

/**
 * Get detailed connection information with repositories and workspace associations
 * Used for displaying connection details in the connections management page
 * 
 * @param connectionId - ID of the source control connection
 * @returns ActionResult with connection details including repositories and workspaces
 */
export async function getConnectionWithRepositoriesAndWorkspacesAction(
  connectionId: string
): Promise<ActionResult<{
  connection: Connection;
  repositories: Array<Repository & {
    workspaces: Array<{
      id: string;
      name: string;
    }>;
  }>;
}>> {
  try {
    const userId = await getUserId()
    if (!userId) {
      return {
        success: false,
        error: 'You must be logged in to view connection details',
      }
    }

    // Get connection and verify user owns it
    const connection = await getSourceControlConnection(connectionId, userId)
    if (!connection) {
      return {
        success: false,
        error: 'Connection not found or access denied',
      }
    }

    // Get repositories for this connection
    const repositories = await getRepositoriesForConnection(connectionId)

    // For each repository, get workspace associations
    const repositoriesWithWorkspaces = await Promise.all(
      repositories.map(async (repo) => {
        // Get workspace settings that use this repository
        const workspaceSettings = await prisma.workspaceSourceControlSettings.findMany({
          where: {
            repositoryId: repo.id,
          },
          include: {
            workspace: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        })

        return {
          ...repo,
          workspaces: workspaceSettings.map((setting) => ({
            id: setting.workspace.id,
            name: setting.workspace.name,
          })),
        }
      })
    )

    return {
      success: true,
      data: {
        connection: {
          ...connection,
          repositoryCount: repositories.length,
        },
        repositories: repositoriesWithWorkspaces,
      },
    }
  } catch (error) {
    console.error('RAJA: Error fetching connection details:', error)
    
    return {
      success: false,
      error: error instanceof Error 
        ? error.message 
        : 'Failed to fetch connection details',
    }
  }
}

