import { prismaClient } from './db'

// Default workspace name constant
export const DEFAULT_WORKSPACE_NAME = 'Default'

/**
 * Create a new workspace for a user
 */
export async function createWorkspace(data: {
  userId: string
  name: string
  description?: string | null
}) {
  return await prismaClient.workspace.create({
    data: {
      userId: data.userId,
      name: data.name,
      description: data.description,
    }
  })
}

/**
 * Create the default workspace for a new user
 */
export async function createDefaultWorkspace(userId: string) {
  return await createWorkspace({
    userId,
    name: DEFAULT_WORKSPACE_NAME,
    description: 'Your default workspace for organizing diagrams'
  })
}

/**
 * Find all workspaces for a user (basic info only, no stats)
 * Optimized for dropdown/selection use cases
 */
export async function findUserWorkspaces(userId: string) {
  return await prismaClient.workspace.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' }
  })
}

/**
 * Find all workspaces for a user with computed statistics
 * Optimized single query that includes diagram counts and last activity
 */
export async function findUserWorkspacesWithStats(userId: string) {
  return await prismaClient.workspace.findMany({
    where: { userId },
    include: {
      _count: {
        select: {
          diagrams: true
        }
      },
      diagrams: {
        select: {
          updatedAt: true
        },
        orderBy: {
          updatedAt: 'desc'
        },
        take: 1
      }
    },
    orderBy: { createdAt: 'asc' }
  })
}

/**
 * Find a workspace by ID and user ID
 */
export async function findWorkspaceById(workspaceId: string, userId: string) {
  return await prismaClient.workspace.findFirst({
    where: {
      id: workspaceId,
      userId
    }
  })
}

/**
 * Update a workspace
 */
export async function updateWorkspace(
  workspaceId: string,
  userId: string,
  updates: {
    name?: string
    description?: string | null
  }
) {
  return await prismaClient.workspace.update({
    where: {
      id: workspaceId,
      userId
    },
    data: updates
  })
}

/**
 * Find a workspace by name for a specific user
 */
export async function findWorkspaceByName(userId: string, name: string) {
  return await prismaClient.workspace.findFirst({
    where: {
      userId,
      name
    }
  })
}

/**
 * Find or create the default workspace for a user
 */
export async function findOrCreateDefaultWorkspace(userId: string) {
  // First try to find existing default workspace
  let defaultWorkspace = await findWorkspaceByName(userId, DEFAULT_WORKSPACE_NAME)
  
  // If not found, create it
  if (!defaultWorkspace) {
    defaultWorkspace = await createDefaultWorkspace(userId)
  }
  
  return defaultWorkspace
}

/**
 * Get the current workspace for a user based on their most recently updated diagram
 * Falls back to default workspace if no diagrams exist
 */
export async function getCurrentWorkspace(userId: string) {
  // First, try to find the workspace of the most recently updated diagram
  const recentDiagram = await prismaClient.diagram.findFirst({
    where: {
      workspace: {
        userId
      }
    },
    include: {
      workspace: true
    },
    orderBy: {
      updatedAt: 'desc'
    }
  })

  if (recentDiagram?.workspace) {
    return recentDiagram.workspace
  }

  // If no diagrams exist, return the default workspace
  return await findOrCreateDefaultWorkspace(userId)
}

/**
 * Delete a workspace and all its diagrams
 */
export async function deleteWorkspace(workspaceId: string, userId: string) {
  return await prismaClient.workspace.delete({
    where: {
      id: workspaceId,
      userId
    }
  })
}
