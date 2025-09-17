'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getUserId } from '@/lib/server/session-utils'
import {
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  findUserWorkspaces,
  findWorkspaceById,
  getCurrentWorkspace
} from '@/prisma/workspaceFunctions'
import {
  deleteDiagram,
  moveDiagramToWorkspace,
  updateDiagramTitle,
  getRecentDiagrams,
  getAllUserDiagrams,
  searchUserDiagrams,
  getWorkspaceStats
} from '@/prisma/diagramFunctions'


// Workspace Actions
export async function createWorkspaceAction(formData: FormData) {
  const userId = await getUserId()
  
  const name = formData.get('name') as string
  const description = formData.get('description') as string | null
  
  if (!name?.trim()) {
    throw new Error('Workspace name is required')
  }
  
  try {
    const newWorkspace = await createWorkspace({
      userId,
      name: name.trim(),
      description: description?.trim() || null
    })
    
    // Create workspace object with computed fields for consistency with dashboard data
    const workspaceWithStats = {
      ...newWorkspace,
      diagramCount: 0,
      lastActivity: newWorkspace.createdAt
    }
    
    revalidatePath('/dashboard')
    return { success: true, workspace: workspaceWithStats }
  } catch (error) {
    console.error('Failed to create workspace:', error)
    throw new Error('Failed to create workspace')
  }
}

export async function updateWorkspaceAction(workspaceId: string, formData: FormData) {
  const userId = await getUserId()
  
  const name = formData.get('name') as string
  const description = formData.get('description') as string | null
  
  if (!name?.trim()) {
    throw new Error('Workspace name is required')
  }
  
  try {
    const result = await updateWorkspace(workspaceId, userId, {
      name: name.trim(),
      description: description?.trim() || null
    })
    
    if (!result) {
      throw new Error('Workspace not found or access denied')
    }
    
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Failed to update workspace:', error)
    throw new Error('Failed to update workspace')
  }
}

export async function deleteWorkspaceAction(workspaceId: string) {
  const userId = await getUserId()
  
  try {
    // Check if this is the default workspace
    const workspace = await findWorkspaceById(workspaceId, userId)
    if (!workspace) {
      throw new Error('Workspace not found')
    }
    
    if (workspace.name === 'Default') {
      throw new Error('Cannot delete the default workspace')
    }
    
    await deleteWorkspace(workspaceId, userId)
    
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Failed to delete workspace:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to delete workspace')
  }
}

// Diagram Actions
export async function deleteDiagramAction(diagramId: string) {
  const userId = await getUserId()
  
  try {
    const success = await deleteDiagram(diagramId, userId)
    
    if (!success) {
      throw new Error('Diagram not found or access denied')
    }
    
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Failed to delete diagram:', error)
    throw new Error('Failed to delete diagram')
  }
}

export async function moveDiagramAction(diagramId: string, newWorkspaceId: string) {
  const userId = await getUserId()
  
  try {
    const result = await moveDiagramToWorkspace(diagramId, newWorkspaceId, userId)
    
    if (!result) {
      throw new Error('Failed to move diagram - diagram or workspace not found')
    }
    
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Failed to move diagram:', error)
    throw new Error('Failed to move diagram')
  }
}

export async function renameDiagramAction(diagramId: string, newTitle: string) {
  const userId = await getUserId()
  
  if (!newTitle?.trim()) {
    throw new Error('Diagram title is required')
  }
  
  try {
    const result = await updateDiagramTitle(diagramId, userId, newTitle.trim())
    
    if (!result) {
      throw new Error('Diagram not found or access denied')
    }
    
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Failed to rename diagram:', error)
    throw new Error('Failed to rename diagram')
  }
}

// Data Fetching Actions
export async function getDashboardDataAction() {
  const userId = await getUserId()
  
  try {
    const [workspaces, recentDiagrams, allDiagrams] = await Promise.all([
      findUserWorkspaces(userId),
      getRecentDiagrams(userId, 10),
      getAllUserDiagrams(userId)
    ])
    
    // Get stats for each workspace
    const workspacesWithStats = await Promise.all(
      workspaces.map(async (workspace) => {
        const stats = await getWorkspaceStats(workspace.id, userId)
        return {
          ...workspace,
          diagramCount: stats?.diagramCount || 0,
          lastActivity: stats?.lastActivity || workspace.createdAt
        }
      })
    )
    
    return {
      workspaces: workspacesWithStats,
      recentDiagrams,
      allDiagrams
    }
  } catch (error) {
    console.error('Failed to fetch dashboard data:', error)
    throw new Error('Failed to load dashboard data')
  }
}

export async function searchDiagramsAction(searchTerm: string) {
  const userId = await getUserId()
  
  if (!searchTerm?.trim()) {
    return []
  }
  
  try {
    return await searchUserDiagrams(userId, searchTerm.trim(), 20)
  } catch (error) {
    console.error('Failed to search diagrams:', error)
    throw new Error('Failed to search diagrams')
  }
}

// Navigation Actions
export async function createNewDiagramAction(workspaceId?: string) {
  const userId = await getUserId()
  
  // If no workspace specified, redirect to general new diagram page
  if (!workspaceId) {
    redirect('/diagram/new')
  }
  
  // Verify user has access to the workspace
  const workspace = await findWorkspaceById(workspaceId, userId)
  if (!workspace) {
    throw new Error('Workspace not found or access denied')
  }
  
  redirect(`/diagram/new?workspace=${workspaceId}`)
}

// Get current workspace for diagram chat page
export async function getCurrentWorkspaceAction() {
  const userId = await getUserId()
  
  try {
    const workspace = await getCurrentWorkspace(userId)
    if (!workspace) return null
    
    // Add computed fields to match dashboard Workspace type
    const stats = await getWorkspaceStats(workspace.id, userId)
    return {
      ...workspace,
      diagramCount: stats?.diagramCount || 0,
      lastActivity: stats?.lastActivity || workspace.createdAt
    }
  } catch (error) {
    console.error('Failed to get current workspace:', error)
    throw new Error('Failed to get current workspace')
  }
}

// Get all workspaces for dropdown
export async function getWorkspacesForDropdownAction() {
  const userId = await getUserId()
  
  try {
    const workspaces = await findUserWorkspaces(userId)
    
    // Get stats for each workspace to match dashboard Workspace type
    const workspacesWithStats = await Promise.all(
      workspaces.map(async (workspace) => {
        const stats = await getWorkspaceStats(workspace.id, userId)
        return {
          ...workspace,
          diagramCount: stats?.diagramCount || 0,
          lastActivity: stats?.lastActivity || workspace.createdAt
        }
      })
    )
    
    return workspacesWithStats
  } catch (error) {
    console.error('Failed to get workspaces:', error)
    throw new Error('Failed to get workspaces')
  }
}
