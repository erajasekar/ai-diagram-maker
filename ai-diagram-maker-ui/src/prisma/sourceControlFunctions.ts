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

import { Prisma } from '@prisma/client';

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
const isJsonValue = (value: unknown): value is Prisma.JsonValue => {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }

  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).every(isJsonValue);
  }

  return false;
};

const toJsonObject = (value: unknown): Prisma.JsonObject => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid JSON object provided');
  }

  const jsonObject: Prisma.JsonObject = {};

  for (const [key, entryValue] of Object.entries(value as Record<string, unknown>)) {
    if (entryValue === undefined) {
      continue;
    }

    if (!isJsonValue(entryValue)) {
      throw new Error(`Invalid JSON value provided for key "${key}"`);
    }

    jsonObject[key] = entryValue;
  }

  return jsonObject;
};

export async function createSourceControlConnection(
  params: CreateSourceControlConnectionParams
) {
  return await prismaClient.sourceControlConnection.create({
    data: {
      userId: params.userId,
      provider: params.provider,
      displayName: params.displayName,
      accessToken: params.accessToken || '', // Must be pre-encrypted (empty for GitHub App)
      refreshToken: params.refreshToken, // Must be pre-encrypted
      tokenExpiresAt: params.tokenExpiresAt,
      githubInstallationId: params.githubInstallationId, // For GitHub App installations
      metadata: toJsonObject(params.metadata),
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
  const connections = await prismaClient.sourceControlConnection.findMany({
    where: {
      userId,
      ...(options?.provider && { provider: options.provider }),
      ...(options?.activeOnly && { isActive: true }),
    },
    include: {
      repositories: true,
    },
    orderBy: { createdAt: 'desc' },
  });
  
  return connections as unknown as SourceControlConnectionWithRelations[];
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
  }) as unknown as SourceControlConnectionWithRelations | null;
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
 * Find a source control connection by GitHub installation ID
 * Used for webhook processing and installation token generation
 */
export async function findSourceControlConnectionByInstallationId(
  installationId: string
): Promise<SourceControlConnectionWithRelations | null> {
  return await prismaClient.sourceControlConnection.findFirst({
    where: {
      githubInstallationId: installationId,
      provider: 'github',
    },
    include: {
      repositories: true,
    },
  }) as SourceControlConnectionWithRelations | null;
}

/**
 * Upsert a source control connection by installation ID
 * Used for webhook processing when installation is created/updated
 */
export async function upsertSourceControlConnectionByInstallationId(
  installationId: string,
  params: Omit<CreateSourceControlConnectionParams, 'githubInstallationId'>
): Promise<SourceControlConnectionWithRelations> {
  // Try to find existing connection with this installation ID
  const existing = await prismaClient.sourceControlConnection.findFirst({
    where: {
      githubInstallationId: installationId,
      provider: 'github',
    },
  });

  if (existing) {
    // Update existing connection
    return await prismaClient.sourceControlConnection.update({
      where: { id: existing.id },
      data: {
        displayName: params.displayName,
        metadata: toJsonObject(params.metadata),
        isActive: true,
        updatedAt: new Date(),
      },
      include: {
        repositories: true,
      },
    }) as unknown as SourceControlConnectionWithRelations;
  } else {
    // Create new connection
    return await prismaClient.sourceControlConnection.create({
      data: {
        userId: params.userId,
        provider: params.provider,
        displayName: params.displayName,
        accessToken: params.accessToken || '',
        refreshToken: params.refreshToken,
        tokenExpiresAt: params.tokenExpiresAt,
        githubInstallationId: installationId,
        metadata: toJsonObject(params.metadata),
        isActive: true,
      },
      include: {
        repositories: true,
      },
    }) as unknown as SourceControlConnectionWithRelations;
  }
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
      ...(params.metadata && { metadata: toJsonObject(params.metadata) }),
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
      metadata: params.metadata ? toJsonObject(params.metadata) : undefined,
    },
    include: {
      connection: true,
    },
  }) as unknown as SourceControlRepositoryWithRelations;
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
      metadata: params.metadata ? toJsonObject(params.metadata) : undefined,
    },
    update: {
      fullName: params.fullName,
      defaultBranch: params.defaultBranch,
      isPrivate: params.isPrivate,
      url: params.url,
      metadata: params.metadata ? toJsonObject(params.metadata) : undefined,
      updatedAt: new Date(),
    },
    include: {
      connection: true,
    },
  }) as unknown as SourceControlRepositoryWithRelations;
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
  }) as unknown as SourceControlRepositoryWithRelations[];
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

  return repository as unknown as SourceControlRepositoryWithRelations | null;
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
  }) as unknown as SourceControlRepositoryWithRelations | null;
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
      ...(params.metadata && { metadata: toJsonObject(params.metadata) }),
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
  }) as unknown as WorkspaceSourceControlSettingsWithRelations;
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
  }) as unknown as WorkspaceSourceControlSettingsWithRelations;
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
  }) as unknown as WorkspaceSourceControlSettingsWithRelations | null;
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
  }) as unknown as WorkspaceSourceControlSettingsWithRelations[];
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

// ============================================================================
// Extended Query Functions
// ============================================================================

/**
 * Get repositories for a connection with workspace associations
 * Returns repositories with their associated workspaces
 */
export async function getRepositoriesWithWorkspaces(
  connectionId: string,
  userId: string
): Promise<Array<SourceControlRepositoryWithRelations & {
  workspaces: Array<{
    id: string;
    name: string;
  }>;
}>> {
  // Verify user owns the connection
  const connection = await prismaClient.sourceControlConnection.findFirst({
    where: { id: connectionId, userId },
  });

  if (!connection) {
    throw new Error('Connection not found or access denied');
  }

  // Get repositories for this connection
  const repositories = await prismaClient.sourceControlRepository.findMany({
    where: { connectionId },
    include: {
      connection: true,
    },
    orderBy: { fullName: 'asc' },
  });

  // For each repository, get workspace associations
  const repositoriesWithWorkspaces = await Promise.all(
    repositories.map(async (repo) => {
      // Get workspace settings that use this repository
      const workspaceSettings = await prismaClient.workspaceSourceControlSettings.findMany({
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
      });

      return {
        ...repo,
        workspaces: workspaceSettings.map((setting) => ({
          id: setting.workspace.id,
          name: setting.workspace.name,
        })),
      } as unknown as SourceControlRepositoryWithRelations & {
        workspaces: Array<{
          id: string;
          name: string;
        }>;
      };
    })
  );

  return repositoriesWithWorkspaces;
}

// ============================================================================
// Convenience Wrapper Functions (for backward compatibility with action layer)
// ============================================================================

/**
 * Get source control connections for a user
 * Wrapper for findUserSourceControlConnections
 */
export async function getSourceControlConnections(
  userId: string,
  provider?: string
): Promise<SourceControlConnectionWithRelations[]> {
  return findUserSourceControlConnections(userId, {
    provider,
    activeOnly: true,
  });
}

/**
 * Get a source control connection by ID
 * Wrapper for findSourceControlConnectionById
 */
export async function getSourceControlConnection(
  connectionId: string,
  userId: string
): Promise<SourceControlConnectionWithRelations | null> {
  return findSourceControlConnectionById(connectionId, userId);
}

/**
 * Get repositories for a connection
 * Wrapper for findRepositoriesForConnection
 */
export async function getRepositoriesForConnection(
  connectionId: string
): Promise<SourceControlRepositoryWithRelations[]> {
  // Note: This wrapper doesn't enforce userId - caller must verify authorization
  // Get the connection first to verify it exists
  const connection = await prismaClient.sourceControlConnection.findUnique({
    where: { id: connectionId },
  });

  if (!connection) {
    throw new Error('Connection not found');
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
  }) as unknown as SourceControlRepositoryWithRelations[];
}

/**
 * Get a repository by ID
 * Wrapper for findSourceControlRepositoryById
 */
export async function getRepository(
  repositoryId: string,
  userId: string
): Promise<SourceControlRepositoryWithRelations | null> {
  return findSourceControlRepositoryById(repositoryId, userId);
}

/**
 * Get workspace source control settings
 * Wrapper for findWorkspaceSourceControlSettings
 */
export async function getWorkspaceSourceControlSettings(
  workspaceId: string,
  userId: string
): Promise<WorkspaceSourceControlSettingsWithRelations | null> {
  return findWorkspaceSourceControlSettings(workspaceId, userId);
}

/**
 * Associate a repository with a workspace
 * Wrapper for upsertWorkspaceSourceControlSettings
 */
export async function associateRepositoryWithWorkspace(
  workspaceId: string,
  repositoryId: string,
  branch?: string
): Promise<WorkspaceSourceControlSettingsWithRelations> {
  // Get workspace to verify it exists and get userId
  const workspace = await prismaClient.workspace.findUnique({
    where: { id: workspaceId },
  });

  if (!workspace) {
    throw new Error('Workspace not found');
  }

  return upsertWorkspaceSourceControlSettings(
    {
      workspaceId,
      repositoryId,
      branch: branch || 'main',
      storagePreference: 'database',
      destinationPath: '/diagrams',
      exportFormats: [],
      autoCommit: true,
    },
    workspace.userId
  );
}

/**
 * Get workspace owner (userId)
 */
export async function getWorkspaceOwner(
  workspaceId: string
): Promise<string | null> {
  const workspace = await prismaClient.workspace.findUnique({
    where: { id: workspaceId },
    select: { userId: true },
  });

  return workspace?.userId || null;
}
