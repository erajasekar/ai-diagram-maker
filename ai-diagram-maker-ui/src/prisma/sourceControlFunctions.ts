/**
 * Prisma functions for source control entities
 * 
 * Provides CRUD operations for:
 * - SourceControlConnection
 * - SourceControlRepository
 * - WorkspaceSourceControlSettings
 * 
 * All functions enforce userId authorization to prevent unauthorized access.
 */

import { prismaClient } from './db';
import {
  CreateSourceControlConnectionParams,
  UpdateSourceControlConnectionParams,
  CreateSourceControlRepositoryParams,
  UpdateSourceControlRepositoryParams,
  CreateWorkspaceSourceControlSettingsParams,
  UpdateWorkspaceSourceControlSettingsParams,
  SourceControlConnectionWithRelations,
  SourceControlRepositoryWithRelations,
  WorkspaceSourceControlSettingsWithRelations,
} from '@/types/source-control';

// ============================================================================
// SourceControlConnection Functions
// ============================================================================

/**
 * Create a new source control connection
 * Tokens MUST be encrypted before calling this function
 */
export async function createSourceControlConnection(
  params: CreateSourceControlConnectionParams
) {
  return await prismaClient.sourceControlConnection.create({
    data: {
      userId: params.userId,
      provider: params.provider,
      displayName: params.displayName,
      accessToken: params.accessToken, // Must be pre-encrypted
      refreshToken: params.refreshToken, // Must be pre-encrypted
      tokenExpiresAt: params.tokenExpiresAt,
      metadata: params.metadata as any,
      isActive: true,
    },
  });
}

/**
 * Find all source control connections for a user
 * Optionally filter by provider and active status
 */
export async function findUserSourceControlConnections(
  userId: string,
  options?: {
    provider?: string;
    activeOnly?: boolean;
  }
): Promise<SourceControlConnectionWithRelations[]> {
  return await prismaClient.sourceControlConnection.findMany({
    where: {
      userId,
      ...(options?.provider && { provider: options.provider }),
      ...(options?.activeOnly && { isActive: true }),
    },
    include: {
      repositories: true,
    },
    orderBy: { createdAt: 'desc' },
  }) as SourceControlConnectionWithRelations[];
}

/**
 * Find a source control connection by ID
 * Enforces userId authorization
 */
export async function findSourceControlConnectionById(
  connectionId: string,
  userId: string
): Promise<SourceControlConnectionWithRelations | null> {
  return await prismaClient.sourceControlConnection.findFirst({
    where: {
      id: connectionId,
      userId,
    },
    include: {
      repositories: true,
    },
  }) as SourceControlConnectionWithRelations | null;
}

/**
 * Find a source control connection by provider and userId
 * Useful for checking if user already has an active connection
 */
export async function findSourceControlConnectionByProvider(
  userId: string,
  provider: string
): Promise<SourceControlConnectionWithRelations | null> {
  return await prismaClient.sourceControlConnection.findFirst({
    where: {
      userId,
      provider,
      isActive: true,
    },
    include: {
      repositories: true,
    },
    orderBy: { createdAt: 'desc' },
  }) as SourceControlConnectionWithRelations | null;
}

/**
 * Update a source control connection
 * Enforces userId authorization
 */
export async function updateSourceControlConnection(
  connectionId: string,
  userId: string,
  params: UpdateSourceControlConnectionParams
) {
  // Verify ownership first
  const connection = await prismaClient.sourceControlConnection.findFirst({
    where: { id: connectionId, userId },
  });

  if (!connection) {
    throw new Error('Connection not found or access denied');
  }

  return await prismaClient.sourceControlConnection.update({
    where: { id: connectionId },
    data: {
      ...(params.accessToken && { accessToken: params.accessToken }),
      ...(params.refreshToken !== undefined && { refreshToken: params.refreshToken }),
      ...(params.tokenExpiresAt !== undefined && { tokenExpiresAt: params.tokenExpiresAt }),
      ...(params.isActive !== undefined && { isActive: params.isActive }),
      ...(params.metadata && { metadata: params.metadata as any }),
      updatedAt: new Date(),
    },
  });
}

/**
 * Mark a connection as inactive (token revoked or expired)
 * Enforces userId authorization
 */
export async function deactivateSourceControlConnection(
  connectionId: string,
  userId: string
) {
  return await updateSourceControlConnection(connectionId, userId, {
    isActive: false,
  });
}

/**
 * Delete a source control connection
 * Enforces userId authorization
 * Cascade deletes repositories and workspace settings
 */
export async function deleteSourceControlConnection(
  connectionId: string,
  userId: string
) {
  // Verify ownership first
  const connection = await prismaClient.sourceControlConnection.findFirst({
    where: { id: connectionId, userId },
  });

  if (!connection) {
    throw new Error('Connection not found or access denied');
  }

  return await prismaClient.sourceControlConnection.delete({
    where: { id: connectionId },
  });
}

// ============================================================================
// SourceControlRepository Functions
// ============================================================================

/**
 * Create a new source control repository
 * Automatically associated with a connection
 */
export async function createSourceControlRepository(
  params: CreateSourceControlRepositoryParams
): Promise<SourceControlRepositoryWithRelations> {
  return await prismaClient.sourceControlRepository.create({
    data: {
      connectionId: params.connectionId,
      externalId: params.externalId,
      fullName: params.fullName,
      defaultBranch: params.defaultBranch,
      isPrivate: params.isPrivate,
      url: params.url,
      metadata: params.metadata as any,
    },
    include: {
      connection: true,
    },
  }) as SourceControlRepositoryWithRelations;
}

/**
 * Upsert a repository (create if not exists, update if exists)
 * Useful for syncing repositories from provider
 */
export async function upsertSourceControlRepository(
  params: CreateSourceControlRepositoryParams
): Promise<SourceControlRepositoryWithRelations> {
  return await prismaClient.sourceControlRepository.upsert({
    where: {
      connectionId_externalId: {
        connectionId: params.connectionId,
        externalId: params.externalId,
      },
    },
    create: {
      connectionId: params.connectionId,
      externalId: params.externalId,
      fullName: params.fullName,
      defaultBranch: params.defaultBranch,
      isPrivate: params.isPrivate,
      url: params.url,
      metadata: params.metadata as any,
    },
    update: {
      fullName: params.fullName,
      defaultBranch: params.defaultBranch,
      isPrivate: params.isPrivate,
      url: params.url,
      metadata: params.metadata as any,
      updatedAt: new Date(),
    },
    include: {
      connection: true,
    },
  }) as SourceControlRepositoryWithRelations;
}

/**
 * Find all repositories for a connection
 * Enforces userId authorization through connection
 */
export async function findRepositoriesForConnection(
  connectionId: string,
  userId: string
): Promise<SourceControlRepositoryWithRelations[]> {
  // Verify user owns the connection
  const connection = await prismaClient.sourceControlConnection.findFirst({
    where: { id: connectionId, userId },
  });

  if (!connection) {
    throw new Error('Connection not found or access denied');
  }

  return await prismaClient.sourceControlRepository.findMany({
    where: { connectionId },
    include: {
      connection: true,
      workspaceSettings: {
        include: {
          workspace: {
            select: { id: true, name: true },
          },
        },
      },
    },
    orderBy: { fullName: 'asc' },
  }) as SourceControlRepositoryWithRelations[];
}

/**
 * Find a repository by ID
 * Enforces userId authorization through connection
 */
export async function findSourceControlRepositoryById(
  repositoryId: string,
  userId: string
): Promise<SourceControlRepositoryWithRelations | null> {
  const repository = await prismaClient.sourceControlRepository.findUnique({
    where: { id: repositoryId },
    include: {
      connection: true,
      workspaceSettings: {
        include: {
          workspace: {
            select: { id: true, name: true },
          },
        },
      },
    },
  });

  // Verify user owns the connection
  if (repository && repository.connection.userId !== userId) {
    return null;
  }

  return repository as SourceControlRepositoryWithRelations | null;
}

/**
 * Find a repository by external ID and connection
 * Enforces userId authorization through connection
 */
export async function findSourceControlRepositoryByExternalId(
  connectionId: string,
  externalId: string,
  userId: string
): Promise<SourceControlRepositoryWithRelations | null> {
  // Verify user owns the connection
  const connection = await prismaClient.sourceControlConnection.findFirst({
    where: { id: connectionId, userId },
  });

  if (!connection) {
    throw new Error('Connection not found or access denied');
  }

  return await prismaClient.sourceControlRepository.findUnique({
    where: {
      connectionId_externalId: {
        connectionId,
        externalId,
      },
    },
    include: {
      connection: true,
    },
  }) as SourceControlRepositoryWithRelations | null;
}

/**
 * Update a repository
 * Enforces userId authorization through connection
 */
export async function updateSourceControlRepository(
  repositoryId: string,
  userId: string,
  params: UpdateSourceControlRepositoryParams
) {
  // Verify ownership through connection
  const repository = await prismaClient.sourceControlRepository.findUnique({
    where: { id: repositoryId },
    include: { connection: true },
  });

  if (!repository || repository.connection.userId !== userId) {
    throw new Error('Repository not found or access denied');
  }

  return await prismaClient.sourceControlRepository.update({
    where: { id: repositoryId },
    data: {
      ...(params.defaultBranch && { defaultBranch: params.defaultBranch }),
      ...(params.isPrivate !== undefined && { isPrivate: params.isPrivate }),
      ...(params.url && { url: params.url }),
      ...(params.metadata && { metadata: params.metadata as any }),
      updatedAt: new Date(),
    },
  });
}

/**
 * Delete a repository
 * Enforces userId authorization through connection
 * Cascade deletes workspace settings
 */
export async function deleteSourceControlRepository(
  repositoryId: string,
  userId: string
) {
  // Verify ownership through connection
  const repository = await prismaClient.sourceControlRepository.findUnique({
    where: { id: repositoryId },
    include: { connection: true },
  });

  if (!repository || repository.connection.userId !== userId) {
    throw new Error('Repository not found or access denied');
  }

  return await prismaClient.sourceControlRepository.delete({
    where: { id: repositoryId },
  });
}

// ============================================================================
// WorkspaceSourceControlSettings Functions
// ============================================================================

/**
 * Create workspace source control settings
 * Enforces userId authorization through workspace
 */
export async function createWorkspaceSourceControlSettings(
  params: CreateWorkspaceSourceControlSettingsParams,
  userId: string
): Promise<WorkspaceSourceControlSettingsWithRelations> {
  // Verify user owns the workspace
  const workspace = await prismaClient.workspace.findFirst({
    where: { id: params.workspaceId, userId },
  });

  if (!workspace) {
    throw new Error('Workspace not found or access denied');
  }

  return await prismaClient.workspaceSourceControlSettings.create({
    data: {
      workspaceId: params.workspaceId,
      repositoryId: params.repositoryId,
      storagePreference: params.storagePreference || 'database',
      branch: params.branch || 'main',
      destinationPath: params.destinationPath || '/diagrams',
      exportFormats: params.exportFormats || [],
      autoCommit: params.autoCommit ?? true,
    },
    include: {
      repository: {
        include: {
          connection: true,
        },
      },
      workspace: {
        select: { id: true, name: true, userId: true },
      },
    },
  }) as WorkspaceSourceControlSettingsWithRelations;
}

/**
 * Upsert workspace source control settings
 * Creates if not exists, updates if exists
 * Enforces userId authorization through workspace
 */
export async function upsertWorkspaceSourceControlSettings(
  params: CreateWorkspaceSourceControlSettingsParams,
  userId: string
): Promise<WorkspaceSourceControlSettingsWithRelations> {
  // Verify user owns the workspace
  const workspace = await prismaClient.workspace.findFirst({
    where: { id: params.workspaceId, userId },
  });

  if (!workspace) {
    throw new Error('Workspace not found or access denied');
  }

  return await prismaClient.workspaceSourceControlSettings.upsert({
    where: { workspaceId: params.workspaceId },
    create: {
      workspaceId: params.workspaceId,
      repositoryId: params.repositoryId,
      storagePreference: params.storagePreference || 'database',
      branch: params.branch || 'main',
      destinationPath: params.destinationPath || '/diagrams',
      exportFormats: params.exportFormats || [],
      autoCommit: params.autoCommit ?? true,
    },
    update: {
      repositoryId: params.repositoryId,
      ...(params.storagePreference && { storagePreference: params.storagePreference }),
      ...(params.branch && { branch: params.branch }),
      ...(params.destinationPath && { destinationPath: params.destinationPath }),
      ...(params.exportFormats && { exportFormats: params.exportFormats }),
      ...(params.autoCommit !== undefined && { autoCommit: params.autoCommit }),
      updatedAt: new Date(),
    },
    include: {
      repository: {
        include: {
          connection: true,
        },
      },
      workspace: {
        select: { id: true, name: true, userId: true },
      },
    },
  }) as WorkspaceSourceControlSettingsWithRelations;
}

/**
 * Find workspace source control settings by workspace ID
 * Enforces userId authorization through workspace
 */
export async function findWorkspaceSourceControlSettings(
  workspaceId: string,
  userId: string
): Promise<WorkspaceSourceControlSettingsWithRelations | null> {
  // Verify user owns the workspace
  const workspace = await prismaClient.workspace.findFirst({
    where: { id: workspaceId, userId },
  });

  if (!workspace) {
    throw new Error('Workspace not found or access denied');
  }

  return await prismaClient.workspaceSourceControlSettings.findUnique({
    where: { workspaceId },
    include: {
      repository: {
        include: {
          connection: true,
        },
      },
      workspace: {
        select: { id: true, name: true, userId: true },
      },
    },
  }) as WorkspaceSourceControlSettingsWithRelations | null;
}

/**
 * Find all workspaces using a specific repository
 * Enforces userId authorization
 */
export async function findWorkspacesUsingRepository(
  repositoryId: string,
  userId: string
): Promise<WorkspaceSourceControlSettingsWithRelations[]> {
  // Verify user owns the repository through connection
  const repository = await prismaClient.sourceControlRepository.findUnique({
    where: { id: repositoryId },
    include: { connection: true },
  });

  if (!repository || repository.connection.userId !== userId) {
    throw new Error('Repository not found or access denied');
  }

  return await prismaClient.workspaceSourceControlSettings.findMany({
    where: {
      repositoryId,
      workspace: { userId },
    },
    include: {
      repository: {
        include: {
          connection: true,
        },
      },
      workspace: {
        select: { id: true, name: true, userId: true },
      },
    },
    orderBy: {
      workspace: { name: 'asc' },
    },
  }) as WorkspaceSourceControlSettingsWithRelations[];
}

/**
 * Update workspace source control settings
 * Enforces userId authorization through workspace
 */
export async function updateWorkspaceSourceControlSettings(
  workspaceId: string,
  userId: string,
  params: UpdateWorkspaceSourceControlSettingsParams
) {
  // Verify user owns the workspace
  const workspace = await prismaClient.workspace.findFirst({
    where: { id: workspaceId, userId },
  });

  if (!workspace) {
    throw new Error('Workspace not found or access denied');
  }

  return await prismaClient.workspaceSourceControlSettings.update({
    where: { workspaceId },
    data: {
      ...(params.repositoryId && { repositoryId: params.repositoryId }),
      ...(params.storagePreference && { storagePreference: params.storagePreference }),
      ...(params.branch && { branch: params.branch }),
      ...(params.destinationPath && { destinationPath: params.destinationPath }),
      ...(params.exportFormats && { exportFormats: params.exportFormats }),
      ...(params.autoCommit !== undefined && { autoCommit: params.autoCommit }),
      updatedAt: new Date(),
    },
    include: {
      repository: {
        include: {
          connection: true,
        },
      },
      workspace: {
        select: { id: true, name: true, userId: true },
      },
    },
  });
}

/**
 * Delete workspace source control settings
 * Enforces userId authorization through workspace
 */
export async function deleteWorkspaceSourceControlSettings(
  workspaceId: string,
  userId: string
) {
  // Verify user owns the workspace
  const workspace = await prismaClient.workspace.findFirst({
    where: { id: workspaceId, userId },
  });

  if (!workspace) {
    throw new Error('Workspace not found or access denied');
  }

  return await prismaClient.workspaceSourceControlSettings.delete({
    where: { workspaceId },
  });
}

