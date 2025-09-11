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
 * Find all workspaces for a user
 */
export async function findUserWorkspaces(userId: string) {
  return await prismaClient.workspace.findMany({
    where: { userId },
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
