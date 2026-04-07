import { prismaClient } from './db'
import { Prisma, DiagramConversation } from '@prisma/client'
import { updateUserCreditBalance } from './subscriptionFunctions'
import { PLAN_PROPERTY_NAMES } from './constants'

// Types for better type safety
export interface CreateDiagramData {
  title: string
  workspaceId: string
  initialD2Code?: string
  changeComment?: string
  compilationError?: string
  colorThemeId?: string
  colorMode?: string
}

export interface UpdateDiagramData {
  title?: string
  d2Code?: string
  changeComment?: string
}

export interface CreateDiagramConversationData {
  userId: string
  diagramId?: string
  workspaceId?: string
  prompt: string
  llmResponse?: string // Text content of LLM response without D2 code
  conversationType?: string // 'text', 'image', 'document', 'code'
  isIconEnabled?: boolean // Whether icons were enabled for this diagram generation
  inputTokens?: number
  outputTokens?: number
  cachedInputTokens?: number
  cacheWriteInputTokens?: number
  totalTokens?: number
  creditsUsed?: number // Optional - will be auto-calculated from totalTokens if not provided
  costUsd?: number
  modelUsed?: string
  processingTime?: number
  errorMessage?: string
}

/**
 * Get the diagram revision history limit (in days) for a user's plan
 * Returns 0 for free plan (keep only latest), or number of days for paid plans
 */
export async function getRevisionHistoryDaysLimit(userId: string): Promise<number> {
  const userPlan = await prismaClient.userPlan.findUnique({
    where: { userId },
    include: {
      plan: {
        include: {
          properties: true
        }
      }
    }
  })

  if (!userPlan) {
    // Default to 0 if no plan found (keep only latest)
    return 0
  }

  const revisionProperty = userPlan.plan.properties.find(
    prop => prop.propertyName === PLAN_PROPERTY_NAMES.DIAGRAM_REVISION_HISTORY
  )

  return revisionProperty ? parseInt(revisionProperty.value, 10) : 0
}

/**
 * Clean up old diagram revisions based on user's plan limits
 * - If daysToKeep = 0: Keep only the latest revision
 * - If daysToKeep > 0: Keep revisions from the last N days
 */
export async function cleanupOldRevisions(
  tx: Parameters<Parameters<typeof prismaClient.$transaction>[0]>[0],
  diagramId: string,
  userId: string
): Promise<void> {
  const daysToKeep = await getRevisionHistoryDaysLimit(userId)

  if (daysToKeep === 0) {
    // Free plan: Keep only the latest revision, delete all others
    const latestRevision = await tx.diagramRevision.findFirst({
      where: { diagramId },
      orderBy: { version: 'desc' },
      select: { id: true, version: true }
    })

    if (latestRevision) {
      // Delete all revisions except the latest
      await tx.diagramRevision.deleteMany({
        where: {
          diagramId,
          version: { lt: latestRevision.version }
        }
      })
    }
  } else {
    // Paid plan: Keep revisions from the last N days
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep)

    await tx.diagramRevision.deleteMany({
      where: {
        diagramId,
        createdAt: { lt: cutoffDate }
      }
    })
  }
}

// Include types for relations
export type DiagramWithRevisions = Prisma.DiagramGetPayload<{
  include: {
    revisions: {
      orderBy: { version: 'desc' }
    }
    workspace: true
  }
}>

export type DiagramWithLatestRevision = Prisma.DiagramGetPayload<{
  include: {
    revisions: {
      orderBy: { version: 'desc' }
      take: 1
    }
    workspace: true
  }
}>

/**
 * Create a new diagram with an initial revision
 */
export async function createDiagram(data: CreateDiagramData): Promise<DiagramWithRevisions> {
  return await prismaClient.$transaction(async (tx) => {
    // Create the diagram
    const diagram = await tx.diagram.create({
      data: {
        title: data.title,
        workspaceId: data.workspaceId,
        colorThemeId: data.colorThemeId ?? null,
        colorMode: data.colorMode ?? null,
      },
      include: {
        workspace: true,
        revisions: {
          orderBy: { version: 'desc' }
        }
      }
    })

    // Create initial revision if D2 code is provided
    if (data.initialD2Code) {
      await tx.diagramRevision.create({
        data: {
          diagramId: diagram.id,
          version: 1,
          diagramCode: data.initialD2Code,
          changeComment: data.changeComment || 'Initial diagram creation',
          compilationError: data.compilationError || null
        }
      })

      // Note: No cleanup needed here - this is the first revision ever created
      // Cleanup only runs in addDiagramRevision() where old revisions may exist

      // Fetch the diagram with revisions to return
      return await tx.diagram.findUniqueOrThrow({
        where: { id: diagram.id },
        include: {
          workspace: true,
          revisions: {
            orderBy: { version: 'desc' }
          }
        }
      })
    }

    return diagram
  })
}

/**
 * Find a diagram by ID with user access validation
 */
export async function findDiagramById(diagramId: string, userId: string): Promise<DiagramWithLatestRevision | null> {
  return await prismaClient.diagram.findFirst({
    where: {
      id: diagramId,
      workspace: {
        userId
      }
    },
    include: {
      workspace: true,
      revisions: {
        orderBy: { version: 'desc' },
        take: 1
      }
    }
  })
}

/**
 * Find all diagrams in a workspace for a user
 */
export async function findDiagramsByWorkspace(workspaceId: string, userId: string) {
  return await prismaClient.diagram.findMany({
    where: {
      workspaceId,
      workspace: {
        userId
      }
    },
    include: {
      workspace: true,
      revisions: {
        orderBy: { version: 'desc' },
        take: 1 // Only get latest revision for list view
      }
    },
    orderBy: { updatedAt: 'desc' }
  })
}

/**
 * Update a diagram's basic info (title)
 */
export async function updateDiagram(
  diagramId: string,
  userId: string,
  updates: { title?: string }
): Promise<DiagramWithLatestRevision | null> {
  // First verify user has access to this diagram
  const existingDiagram = await findDiagramById(diagramId, userId)
  if (!existingDiagram) {
    return null
  }

  return await prismaClient.diagram.update({
    where: { id: diagramId },
    data: updates,
    include: {
      workspace: true,
      revisions: {
        orderBy: { version: 'desc' },
        take: 1
      }
    }
  })
}

/**
 * Update the color theme tracked for a diagram.
 * Called after the user applies a theme or after the first LLM save for legacy diagrams.
 */
export async function updateDiagramColorTheme(
  diagramId: string,
  userId: string,
  colorThemeId: string,
  colorMode: string
): Promise<{ id: string; colorThemeId: string | null; colorMode: string | null } | null> {
  const existingDiagram = await findDiagramById(diagramId, userId)
  if (!existingDiagram) {
    return null
  }

  return await prismaClient.diagram.update({
    where: { id: diagramId },
    data: { colorThemeId, colorMode },
    select: { id: true, colorThemeId: true, colorMode: true }
  })
}

/**
 * Update only the diagram title (optimized for title-only updates)
 */
export async function updateDiagramTitle(
  diagramId: string,
  userId: string,
  title: string
): Promise<{ id: string; title: string; updatedAt: Date } | null> {
  // First verify user has access to this diagram
  const existingDiagram = await findDiagramById(diagramId, userId)
  if (!existingDiagram) {
    return null
  }

  return await prismaClient.diagram.update({
    where: { id: diagramId },
    data: {
      title: title.trim(),
      updatedAt: new Date()
    },
    select: {
      id: true,
      title: true,
      updatedAt: true
    }
  })
}

/**
 * Add a new revision to an existing diagram
 */
export async function addDiagramRevision(
  diagramId: string,
  userId: string,
  d2Code: string,
  changeComment?: string,
  compilationError?: string
): Promise<DiagramWithRevisions | null> {
  // First verify user has access to this diagram
  const existingDiagram = await findDiagramById(diagramId, userId)
  if (!existingDiagram) {
    return null
  }

  return await prismaClient.$transaction(async (tx) => {
    // Get the latest version number
    const latestRevision = await tx.diagramRevision.findFirst({
      where: { diagramId },
      orderBy: { version: 'desc' },
      select: { version: true }
    })

    const nextVersion = (latestRevision?.version || 0) + 1

    // Create new revision
    await tx.diagramRevision.create({
      data: {
        diagramId,
        version: nextVersion,
        diagramCode: d2Code,
        changeComment: changeComment || `Revision ${nextVersion}`,
        compilationError: compilationError || null
      }
    })

    // Clean up old revisions based on user's plan
    await cleanupOldRevisions(tx, diagramId, userId)

    // Update diagram's updatedAt timestamp
    await tx.diagram.update({
      where: { id: diagramId },
      data: { updatedAt: new Date() }
    })

    // Return updated diagram with all revisions
    return await tx.diagram.findUniqueOrThrow({
      where: { id: diagramId },
      include: {
        workspace: true,
        revisions: {
          orderBy: { version: 'desc' }
        }
      }
    })
  })
}

/**
 * Update compilation error for a specific revision
 * Used when compilation happens after the revision is created
 */
export async function updateRevisionCompilationError(
  revisionId: string,
  diagramId: string,
  userId: string,
  compilationError: string | null
): Promise<boolean> {
  // Verify user has access to this diagram
  const diagram = await findDiagramById(diagramId, userId)
  if (!diagram) {
    console.error('updateRevisionCompilationError: access denied for diagram:', diagramId);
    return false
  }

  try {
    const updated = await prismaClient.diagramRevision.update({
      where: { id: revisionId },
      data: { compilationError }
    })

    console.log(`✅ DiagramRevision ${updated.id} updated with compilationError: ${updated.compilationError ? 'ERROR' : 'null'}`);
    return true
  } catch (error) {
    console.error('Failed to update revision compilation error:', error)
    return false
  }
}

/**
 * Get all revisions for a diagram
 */
export async function getDiagramRevisions(diagramId: string, userId: string) {
  // First verify user has access to this diagram
  const diagram = await findDiagramById(diagramId, userId)
  if (!diagram) {
    return null
  }

  return await prismaClient.diagramRevision.findMany({
    where: { diagramId },
    orderBy: { version: 'desc' }
  })
}

/**
 * Get a specific revision of a diagram
 */
export async function getDiagramRevision(
  diagramId: string,
  version: number,
  userId: string
) {
  // First verify user has access to this diagram
  const diagram = await findDiagramById(diagramId, userId)
  if (!diagram) {
    return null
  }

  return await prismaClient.diagramRevision.findUnique({
    where: {
      diagramId_version: {
        diagramId,
        version
      }
    }
  })
}

/**
 * Delete a diagram and all its revisions
 */
export async function deleteDiagram(diagramId: string, userId: string): Promise<boolean> {
  // First verify user has access to this diagram
  const existingDiagram = await findDiagramById(diagramId, userId)
  if (!existingDiagram) {
    return false
  }

  await prismaClient.diagram.delete({
    where: { id: diagramId }
  })

  return true
}

/**
 * Create a diagram conversation record
 */
export async function createDiagramConversation(data: CreateDiagramConversationData): Promise<DiagramConversation> {
  const totalTokens = data.totalTokens || 0

  // IMPORTANT: creditsUsed should be calculated using cost-based method before calling this function
  // This fallback to token-based calculation is for backward compatibility only
  // @deprecated - Legacy token-based fallback (should not be used in production)
  let creditsUsed: number;

  if (data.creditsUsed !== undefined) {
    creditsUsed = data.creditsUsed; // Use provided cost-based credits (preferred)
  } else {
    // LEGACY FALLBACK: Auto-calculate using old token-based method
    creditsUsed = Math.ceil(totalTokens / 1000);
    console.warn(" ⚠️  WARNING: Using legacy token-based credit calculation!");
    console.warn(" ⚠️  This should not happen in production. Please update calling code.");
  }

  return await prismaClient.$transaction(async (tx) => {
    // Create the conversation record
    const conversation = await tx.diagramConversation.create({
      data: {
        userId: data.userId,
        diagramId: data.diagramId,
        workspaceId: data.workspaceId,
        prompt: data.prompt,
        llmResponse: data.llmResponse || null,
        conversationType: data.conversationType || 'text',
        isIconEnabled: data.isIconEnabled || false,
        inputTokens: data.inputTokens || 0,
        outputTokens: data.outputTokens || 0,
        cachedInputTokens: data.cachedInputTokens || 0,
        cacheWriteInputTokens: data.cacheWriteInputTokens || 0,
        totalTokens,
        creditsUsed,
        costUsd: data.costUsd,
        modelUsed: data.modelUsed || 'unknown',
        processingTime: data.processingTime,
        errorMessage: data.errorMessage
      }
    })

    // Update user credit balance if credits were used
    if (creditsUsed > 0) {
      await updateUserCreditBalance(data.userId, creditsUsed, data.costUsd)
    }

    return conversation
  })
}

/**
 * Count diagram conversation rows linked to a diagram (excludes clarify-only chat where diagramId is null).
 * Used to decide whether to show welcome prompt cards (show only when count is 0).
 */
export async function countUserDiagramLinkedConversations(userId: string): Promise<number> {
  return prismaClient.diagramConversation.count({
    where: {
      userId,
      diagramId: { not: null },
    },
  })
}

/**
 * Get conversation history for a diagram
 */
export async function getDiagramConversations(diagramId: string, userId: string) {
  return await prismaClient.diagramConversation.findMany({
    where: {
      diagramId,
      userId
    },
    orderBy: { createdAt: 'desc' }
  })
}

/**
 * Get conversation history for a user (across all diagrams)
 */
export async function getUserConversations(
  userId: string,
  limit: number = 50,
  offset: number = 0
) {
  return await prismaClient.diagramConversation.findMany({
    where: { userId },
    include: {
      diagram: {
        select: {
          id: true,
          title: true,
          workspaceId: true
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    skip: offset
  })
}


/**
 * Get recent diagrams across all workspaces for a user
 */
export async function getRecentDiagrams(userId: string, limit: number = 10) {
  return await prismaClient.diagram.findMany({
    where: {
      workspace: {
        userId
      }
    },
    include: {
      workspace: {
        select: {
          id: true,
          name: true
        }
      },
      revisions: {
        orderBy: { version: 'desc' },
        take: 1
      }
    },
    orderBy: { updatedAt: 'desc' },
    take: limit
  })
}

/**
 * Get all diagrams for a user with workspace information
 */
export async function getAllUserDiagrams(userId: string) {
  return await prismaClient.diagram.findMany({
    where: {
      workspace: {
        userId
      }
    },
    include: {
      workspace: {
        select: {
          id: true,
          name: true
        }
      },
      revisions: {
        orderBy: { version: 'desc' },
        take: 1
      }
    },
    orderBy: [
      { workspace: { name: 'asc' } },
      { updatedAt: 'desc' }
    ]
  })
}

/**
 * Move a diagram to a different workspace
 */
export async function moveDiagramToWorkspace(
  diagramId: string,
  newWorkspaceId: string,
  userId: string
): Promise<DiagramWithLatestRevision | null> {
  // First verify user has access to both the diagram and target workspace
  const [existingDiagram, targetWorkspace] = await Promise.all([
    findDiagramById(diagramId, userId),
    prismaClient.workspace.findFirst({
      where: {
        id: newWorkspaceId,
        userId
      }
    })
  ])

  if (!existingDiagram || !targetWorkspace) {
    return null
  }

  return await prismaClient.diagram.update({
    where: { id: diagramId },
    data: {
      workspaceId: newWorkspaceId,
      updatedAt: new Date()
    },
    include: {
      workspace: true,
      revisions: {
        orderBy: { version: 'desc' },
        take: 1
      }
    }
  })
}

/**
 * Get workspace statistics (diagram count, recent activity)
 */
export async function getWorkspaceStats(workspaceId: string, userId: string) {
  // Verify user has access to workspace
  const workspace = await prismaClient.workspace.findFirst({
    where: {
      id: workspaceId,
      userId
    }
  })

  if (!workspace) {
    return null
  }

  const [diagramCount, recentActivity] = await Promise.all([
    prismaClient.diagram.count({
      where: { workspaceId }
    }),
    prismaClient.diagram.findFirst({
      where: { workspaceId },
      orderBy: { updatedAt: 'desc' },
      select: { updatedAt: true }
    })
  ])

  return {
    diagramCount,
    lastActivity: recentActivity?.updatedAt || workspace.createdAt
  }
}

/**
 * Search diagrams by title across user's workspaces
 */
export async function searchUserDiagrams(userId: string, searchTerm: string, limit: number = 20) {
  return await prismaClient.diagram.findMany({
    where: {
      workspace: {
        userId
      },
      title: {
        contains: searchTerm,
        mode: 'insensitive'
      }
    },
    include: {
      workspace: {
        select: {
          id: true,
          name: true
        }
      },
      revisions: {
        orderBy: { version: 'desc' },
        take: 1
      }
    },
    orderBy: { updatedAt: 'desc' },
    take: limit
  })
}
