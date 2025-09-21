import { prismaClient } from './db'
import { Prisma } from '@prisma/client'
import { updateUserCreditBalance } from './subscriptionFunctions'

// Types for better type safety
export interface CreateDiagramData {
  title: string
  workspaceId: string
  initialD2Code?: string
  changeComment?: string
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
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  creditsUsed?: number // Optional - will be auto-calculated from totalTokens if not provided
  costUsd?: number
  modelUsed?: string
  processingTime?: number
  errorMessage?: string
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
  console.log('RAJA: createDiagram called', {
    title: data.title,
    workspaceId: data.workspaceId,
    hasInitialD2Code: !!data.initialD2Code,
    initialD2CodeLength: data.initialD2Code?.length || 0,
    changeComment: data.changeComment,
    timestamp: new Date().toISOString()
  });

  return await prismaClient.$transaction(async (tx) => {
    console.log('RAJA: Starting database transaction for createDiagram');
    
    // Create the diagram
    const diagram = await tx.diagram.create({
      data: {
        title: data.title,
        workspaceId: data.workspaceId,
      },
      include: {
        workspace: true,
        revisions: {
          orderBy: { version: 'desc' }
        }
      }
    })

    console.log('RAJA: Diagram created', {
      diagramId: diagram.id,
      title: diagram.title,
      workspaceId: diagram.workspaceId
    });

    // Create initial revision if D2 code is provided
    if (data.initialD2Code) {
      console.log('RAJA: Creating initial revision with D2 code', {
        diagramId: diagram.id,
        d2CodeLength: data.initialD2Code.length,
        changeComment: data.changeComment || 'Initial diagram creation'
      });
      
      const initialRevision = await tx.diagramRevision.create({
        data: {
          diagramId: diagram.id,
          version: 1,
          diagramCode: data.initialD2Code,
          changeComment: data.changeComment || 'Initial diagram creation'
        }
      })
      
      console.log('RAJA: Initial revision created', {
        revisionId: initialRevision.id,
        version: initialRevision.version,
        diagramId: initialRevision.diagramId
      });

      // Fetch the diagram with revisions to return
      const result = await tx.diagram.findUniqueOrThrow({
        where: { id: diagram.id },
        include: {
          workspace: true,
          revisions: {
            orderBy: { version: 'desc' }
          }
        }
      })
      
      console.log('RAJA: createDiagram transaction completed successfully with initial revision', {
        diagramId: result.id,
        title: result.title,
        revisionCount: result.revisions.length,
        workspaceId: result.workspaceId
      });
      
      return result
    }

    console.log('RAJA: createDiagram transaction completed successfully without initial revision', {
      diagramId: diagram.id,
      title: diagram.title,
      revisionCount: 0,
      workspaceId: diagram.workspaceId
    });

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
  changeComment?: string
): Promise<DiagramWithRevisions | null> {
  console.log('RAJA: addDiagramRevision called', {
    diagramId,
    userId,
    d2CodeLength: d2Code.length,
    changeComment,
    timestamp: new Date().toISOString()
  });

  // First verify user has access to this diagram
  const existingDiagram = await findDiagramById(diagramId, userId)
  console.log('RAJA: User access verification result', {
    hasAccess: !!existingDiagram,
    diagramId,
    userId
  });
  
  if (!existingDiagram) {
    console.log('RAJA: User does not have access to diagram, returning null');
    return null
  }

  return await prismaClient.$transaction(async (tx) => {
    console.log('RAJA: Starting database transaction for addDiagramRevision');
    
    // Get the latest version number
    const latestRevision = await tx.diagramRevision.findFirst({
      where: { diagramId },
      orderBy: { version: 'desc' },
      select: { version: true }
    })

    const nextVersion = (latestRevision?.version || 0) + 1
    console.log('RAJA: Version calculation', {
      latestVersion: latestRevision?.version,
      nextVersion,
      isFirstRevision: !latestRevision
    });

    // Create new revision
    const newRevision = await tx.diagramRevision.create({
      data: {
        diagramId,
        version: nextVersion,
        diagramCode: d2Code,
        changeComment: changeComment || `Revision ${nextVersion}`
      }
    })
    
    console.log('RAJA: New revision created', {
      revisionId: newRevision.id,
      version: newRevision.version,
      diagramId: newRevision.diagramId
    });

    // Update diagram's updatedAt timestamp
    await tx.diagram.update({
      where: { id: diagramId },
      data: { updatedAt: new Date() }
    })
    
    console.log('RAJA: Diagram updatedAt timestamp updated');

    // Return updated diagram with all revisions
    const result = await tx.diagram.findUniqueOrThrow({
      where: { id: diagramId },
      include: {
        workspace: true,
        revisions: {
          orderBy: { version: 'desc' }
        }
      }
    })
    
    console.log('RAJA: addDiagramRevision transaction completed successfully', {
      diagramId: result.id,
      title: result.title,
      revisionCount: result.revisions.length,
      latestVersion: result.revisions[0]?.version
    });
    
    return result
  })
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
export async function createDiagramConversation(data: CreateDiagramConversationData) {
  const totalTokens = data.totalTokens || 0
  // Auto-calculate creditsUsed as ceil(totalTokens/1000) if not explicitly provided
  const creditsUsed = data.creditsUsed !== undefined 
    ? data.creditsUsed 
    : Math.ceil(totalTokens / 1000)

  return await prismaClient.$transaction(async (tx) => {
    // Create the conversation record
    const conversation = await tx.diagramConversation.create({
      data: {
        userId: data.userId,
        diagramId: data.diagramId,
        workspaceId: data.workspaceId,
        prompt: data.prompt,
        inputTokens: data.inputTokens || 0,
        outputTokens: data.outputTokens || 0,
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
