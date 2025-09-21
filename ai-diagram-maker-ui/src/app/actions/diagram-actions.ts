'use server'

import { getUserId } from '@/lib/server/session-utils'
import {
  createDiagram,
  findDiagramById,
  findDiagramsByWorkspace,
  updateDiagram,
  updateDiagramTitle,
  addDiagramRevision,
  getDiagramRevisions,
  getDiagramRevision,
  deleteDiagram,
  createDiagramConversation,
  getDiagramConversations,
  getUserConversations,
  type DiagramWithRevisions,
  type DiagramWithLatestRevision
} from '@/prisma/diagramFunctions'
import { DiagramRevision } from '@prisma/client'

// Minimal client-friendly types - only send what the client actually needs
// Cost and token data stays on server for analytics/billing

// For single-diagram operations where client already knows the diagram context
export interface ConversationSummary {
  id: string
}

// Extended conversation summary with credit information for SWR sync
export interface ConversationSummaryWithCredits {
  id: string
  creditsConsumed?: number
}

// For cross-diagram operations where client needs diagram context for each conversation
export interface ConversationWithDiagramInfo {
  id: string
  diagram: {
    id: string
    title: string
    workspaceId: string
  } | null
}

// Return types for server actions (ensure serializable)
export interface DiagramActionResult<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

/**
 * Create a new diagram with optional initial D2 code
 */
export async function createDiagramAction(input: {
  title: string
  workspaceId: string
  initialD2Code?: string
  changeComment?: string
}): Promise<DiagramActionResult<DiagramWithRevisions>> {
  try {
    const diagram = await createDiagram({
      title: input.title,
      workspaceId: input.workspaceId,
      initialD2Code: input.initialD2Code,
      changeComment: input.changeComment
    })

    return { success: true, data: diagram }
  } catch (error) {
    console.error('Error creating diagram:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to create diagram' 
    }
  }
}

/**
 * Get a diagram by ID
 */
export async function getDiagramAction(diagramId: string): Promise<DiagramActionResult<DiagramWithLatestRevision>> {
  try {
    const userId = await getUserId()
    const diagram = await findDiagramById(diagramId, userId)
    
    if (!diagram) {
      return { success: false, error: 'Diagram not found or access denied' }
    }

    return { success: true, data: diagram }
  } catch (error) {
    console.error('Error getting diagram:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to get diagram' 
    }
  }
}

/**
 * Get all diagrams in a workspace
 */
export async function getWorkspaceDiagramsAction(workspaceId: string): Promise<DiagramActionResult<DiagramWithLatestRevision[]>> {
  try {
    const userId = await getUserId()
    
    const diagrams = await findDiagramsByWorkspace(workspaceId, userId)
    return { success: true, data: diagrams }
  } catch (error) {
    console.error('Error getting workspace diagrams:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to get diagrams' 
    }
  }
}

/**
 * Update a diagram's basic information
 */
export async function updateDiagramAction(
  diagramId: string, 
  updates: { title?: string }
): Promise<DiagramActionResult<DiagramWithLatestRevision>> {
  try {
    const userId = await getUserId()
    const diagram = await updateDiagram(diagramId, userId, updates)
    
    if (!diagram) {
      return { success: false, error: 'Diagram not found or access denied' }
    }

    return { success: true, data: diagram }
  } catch (error) {
    console.error('Error updating diagram:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to update diagram' 
    }
  }
}

/**
 * Update only a diagram's title (optimized for title-only updates)
 */
export async function updateDiagramTitleAction(
  diagramId: string,
  title: string
): Promise<DiagramActionResult<{ id: string; title: string; updatedAt: Date }>> {
  try {
    // Validate input
    if (!title || typeof title !== 'string') {
      return { success: false, error: 'Title is required and must be a string' }
    }

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      return { success: false, error: 'Title cannot be empty' }
    }

    if (trimmedTitle.length > 100) {
      return { success: false, error: 'Title is too long (maximum 100 characters)' }
    }

    const userId = await getUserId()
    const result = await updateDiagramTitle(diagramId, userId, trimmedTitle)
    
    if (!result) {
      return { success: false, error: 'Diagram not found or access denied' }
    }

    return { success: true, data: result }
  } catch (error) {
    console.error('Error updating diagram title:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to update diagram title' 
    }
  }
}

/**
 * Add a new revision to a diagram (update D2 code)
 */
export async function updateDiagramCodeAction(
  diagramId: string,
  d2Code: string,
  changeComment?: string
): Promise<DiagramActionResult<DiagramWithRevisions>> {
  try {
    const userId = await getUserId()
    const diagram = await addDiagramRevision(diagramId, userId, d2Code, changeComment)
    
    if (!diagram) {
      return { success: false, error: 'Diagram not found or access denied' }
    }

    return { success: true, data: diagram }
  } catch (error) {
    console.error('Error updating diagram code:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to update diagram code' 
    }
  }
}

/**
 * Get all revisions for a diagram
 */
export async function getDiagramRevisionsAction(diagramId: string): Promise<DiagramActionResult<DiagramRevision[]>> {
  try {
    const userId = await getUserId()
    const revisions = await getDiagramRevisions(diagramId, userId)
    
    if (!revisions) {
      return { success: false, error: 'Diagram not found or access denied' }
    }

    return { success: true, data: revisions }
  } catch (error) {
    console.error('Error getting diagram revisions:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to get diagram revisions' 
    }
  }
}

/**
 * Get a specific revision of a diagram
 */
export async function getDiagramRevisionAction(
  diagramId: string, 
  version: number
): Promise<DiagramActionResult<DiagramRevision>> {
  try {
    const userId = await getUserId()
    const revision = await getDiagramRevision(diagramId, version, userId)
    
    if (!revision) {
      return { success: false, error: 'Revision not found or access denied' }
    }

    return { success: true, data: revision }
  } catch (error) {
    console.error('Error getting diagram revision:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to get diagram revision' 
    }
  }
}

/**
 * Delete a diagram and all its revisions
 */
export async function deleteDiagramAction(diagramId: string): Promise<DiagramActionResult<boolean>> {
  try {
    const userId = await getUserId()
    const success = await deleteDiagram(diagramId, userId)
    
    if (!success) {
      return { success: false, error: 'Diagram not found or access denied' }
    }

    return { success: true, data: true }
  } catch (error) {
    console.error('Error deleting diagram:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to delete diagram' 
    }
  }
}

/**
 * Create a conversation record for AI chat interactions
 */
export async function createConversationAction(input: {
  diagramId?: string
  workspaceId?: string
  prompt: string
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  costUsd?: number
  modelUsed?: string
  processingTime?: number
  errorMessage?: string
}): Promise<DiagramActionResult<ConversationSummary>> {
  try {
    const userId = await getUserId()
    const resolvedWorkspaceId = input.workspaceId

    const conversation = await createDiagramConversation({
      userId,
      diagramId: input.diagramId,
      workspaceId: resolvedWorkspaceId,
      prompt: input.prompt,
      inputTokens: input.inputTokens,
      outputTokens: input.outputTokens,
      totalTokens: input.totalTokens,
      costUsd: input.costUsd,
      modelUsed: input.modelUsed,
      processingTime: input.processingTime,
      errorMessage: input.errorMessage
    })

    // Return only the fields needed by the client
    return { success: true, data: { id: conversation.id } }
  } catch (error) {
    console.error('Error creating conversation:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to create conversation record' 
    }
  }
}


/**
 * Get conversation history for a diagram
 */
export async function getDiagramConversationsAction(diagramId: string): Promise<DiagramActionResult<ConversationSummary[]>> {
  try {
    const userId = await getUserId()
    const conversations = await getDiagramConversations(diagramId, userId)
    
    // Return only the fields needed by the client
    const clientConversations = conversations.map(conversation => ({
      id: conversation.id
    }))
    
    return { success: true, data: clientConversations }
  } catch (error) {
    console.error('Error getting diagram conversations:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to get conversations' 
    }
  }
}

/**
 * Get user's conversation history across all diagrams
 */
export async function getUserConversationsAction(
  limit: number = 50, 
  offset: number = 0
): Promise<DiagramActionResult<ConversationWithDiagramInfo[]>> {
  try {
    const userId = await getUserId()
    const conversations = await getUserConversations(userId, limit, offset)
    
    // Return only the fields needed by the client
    const clientConversations = conversations.map(conversation => ({
      id: conversation.id,
      diagram: conversation.diagram ? {
        id: conversation.diagram.id,
        title: conversation.diagram.title,
        workspaceId: conversation.diagram.workspaceId
      } : null
    }))
    
    return { success: true, data: clientConversations }
  } catch (error) {
    console.error('Error getting user conversations:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to get user conversations' 
    }
  }
}

/**
 * Save diagram revision only (no conversation tracking)
 * Used for user edits where we don't want to create conversation records
 */
export async function saveDiagramRevisionOnlyAction(input: {
  // Diagram data
  diagramId?: string // Always a diagram ID (not revision ID)
  title?: string
  d2Code: string
  changeComment?: string
  workspaceId: string
}): Promise<DiagramActionResult<{
  diagram: DiagramWithRevisions
}>> {
  console.log('RAJA: saveDiagramRevisionOnlyAction called', {
    diagramId: input.diagramId,
    title: input.title,
    d2CodeLength: input.d2Code.length,
    changeComment: input.changeComment,
    workspaceId: input.workspaceId,
    timestamp: new Date().toISOString()
  });

  try {
    const userId = await getUserId()
    console.log('RAJA: User ID retrieved', { userId });
    console.log('🔥 saveDiagramRevisionOnlyAction - workspaceId:', input.workspaceId);

    let diagram: DiagramWithRevisions

    if (input.diagramId) {
      console.log('RAJA: Updating existing diagram with new revision', {
        diagramId: input.diagramId,
        userId,
        d2CodeLength: input.d2Code.length,
        changeComment: input.changeComment
      });
      // Update existing diagram with new revision
      const updatedDiagram = await addDiagramRevision(
        input.diagramId, 
        userId, 
        input.d2Code, 
        input.changeComment
      )
      
      console.log('RAJA: addDiagramRevision result', {
        success: !!updatedDiagram,
        diagramId: updatedDiagram?.id,
        revisionCount: updatedDiagram?.revisions?.length
      });
      
      if (!updatedDiagram) {
        console.error('RAJA: Diagram not found or access denied', {
          diagramId: input.diagramId,
          userId
        });
        return { success: false, error: 'Diagram not found or access denied' }
      }
      
      diagram = updatedDiagram
    } else {
      console.log('RAJA: Creating new diagram', {
        title: input.title || 'Untitled Diagram',
        workspaceId: input.workspaceId,
        d2CodeLength: input.d2Code.length,
        changeComment: input.changeComment || 'Initial creation from user edit'
      });
      // Create new diagram
      diagram = await createDiagram({
        title: input.title || 'Untitled Diagram',
        workspaceId: input.workspaceId,
        initialD2Code: input.d2Code,
        changeComment: input.changeComment || 'Initial creation from user edit'
      })
      
      console.log('RAJA: createDiagram result', {
        diagramId: diagram.id,
        title: diagram.title,
        revisionCount: diagram.revisions?.length
      });
    }

    console.log('RAJA: saveDiagramRevisionOnlyAction completed successfully', {
      diagramId: diagram.id,
      title: diagram.title,
      revisionCount: diagram.revisions.length,
      isUpdate: !!input.diagramId
    });

    // Return only the diagram data (no conversation)
    return { 
      success: true, 
      data: { diagram } 
    }
  } catch (error) {
    console.error('RAJA: Error in saveDiagramRevisionOnlyAction:', {
      error: error,
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      input: {
        diagramId: input.diagramId,
        title: input.title,
        d2CodeLength: input.d2Code.length,
        workspaceId: input.workspaceId
      }
    });
    console.error('Error saving diagram revision:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to save diagram revision' 
    }
  }
}

/**
 * Combined action: Create or update diagram with conversation tracking
 * This is the main action that should be called from the chat onFinish callback
 */
export async function saveDiagramAndRevisionAndConversationAction(input: {
  // Diagram data
  diagramId?: string // Always a diagram ID (not revision ID)
  title?: string
  d2Code: string
  changeComment?: string
  workspaceId: string
  
  // Conversation data
  prompt: string
  inputTokens?: number
  outputTokens?: number
  totalTokens?: number
  costUsd?: number
  modelUsed?: string
  processingTime?: number
  errorMessage?: string
}): Promise<DiagramActionResult<{
  diagram: DiagramWithRevisions
  conversation: ConversationSummaryWithCredits
}>> {
  try {
    const userId = await getUserId()
    console.log('saveDiagramAndRevisionAndConversationAction - using workspaceId:', input.workspaceId);

    let diagram: DiagramWithRevisions

    if (input.diagramId) {
      // Update existing diagram with new revision
      const updatedDiagram = await addDiagramRevision(
        input.diagramId, 
        userId, 
        input.d2Code, 
        input.changeComment
      )
      
      if (!updatedDiagram) {
        return { success: false, error: 'Diagram not found or access denied' }
      }
      
      diagram = updatedDiagram
    } else {
      // Create new diagram
      diagram = await createDiagram({
        title: input.title || 'Untitled Diagram',
        workspaceId: input.workspaceId,
        initialD2Code: input.d2Code,
        changeComment: input.changeComment || 'Initial creation from AI chat'
      })
    }

    // Create conversation record
    const conversation = await createDiagramConversation({
      userId,
      diagramId: diagram.id,
      workspaceId: input.workspaceId,
      prompt: input.prompt,
      inputTokens: input.inputTokens,
      outputTokens: input.outputTokens,
      totalTokens: input.totalTokens,
      costUsd: input.costUsd,
      modelUsed: input.modelUsed,
      processingTime: input.processingTime,
      errorMessage: input.errorMessage
    })

    // Signal that credits were consumed (for client-side cache sync)
    // Note: Actual credit consumption happens in createDiagramConversation
    
    // Return only the fields needed by the client
    return { 
      success: true, 
      data: { 
        diagram, 
        conversation: { 
          id: conversation.id,
          creditsConsumed: Number(conversation.creditsUsed) // Let client know credits were used
        }
      } 
    }
  } catch (error) {
    console.error('Error saving chart result:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to save chart result' 
    }
  }
}
