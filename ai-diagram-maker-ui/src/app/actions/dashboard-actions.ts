'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import {
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  findUserWorkspaces,
  findWorkspaceById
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

// Helper function to get authenticated user
async function getAuthenticatedUser() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    throw new Error('Unauthorized')
  }
  
  return user
}

// Workspace Actions
export async function createWorkspaceAction(formData: FormData) {
  const user = await getAuthenticatedUser()
  
  const name = formData.get('name') as string
  const description = formData.get('description') as string | null
  
  if (!name?.trim()) {
    throw new Error('Workspace name is required')
  }
  
  try {
    await createWorkspace({
      userId: user.id,
      name: name.trim(),
      description: description?.trim() || null
    })
    
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Failed to create workspace:', error)
    throw new Error('Failed to create workspace')
  }
}

export async function updateWorkspaceAction(workspaceId: string, formData: FormData) {
  const user = await getAuthenticatedUser()
  
  const name = formData.get('name') as string
  const description = formData.get('description') as string | null
  
  if (!name?.trim()) {
    throw new Error('Workspace name is required')
  }
  
  try {
    const result = await updateWorkspace(workspaceId, user.id, {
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
  const user = await getAuthenticatedUser()
  
  try {
    // Check if this is the default workspace
    const workspace = await findWorkspaceById(workspaceId, user.id)
    if (!workspace) {
      throw new Error('Workspace not found')
    }
    
    if (workspace.name === 'Default') {
      throw new Error('Cannot delete the default workspace')
    }
    
    await deleteWorkspace(workspaceId, user.id)
    
    revalidatePath('/dashboard')
    return { success: true }
  } catch (error) {
    console.error('Failed to delete workspace:', error)
    throw new Error(error instanceof Error ? error.message : 'Failed to delete workspace')
  }
}

// Diagram Actions
export async function deleteDiagramAction(diagramId: string) {
  const user = await getAuthenticatedUser()
  
  try {
    const success = await deleteDiagram(diagramId, user.id)
    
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
  const user = await getAuthenticatedUser()
  
  try {
    const result = await moveDiagramToWorkspace(diagramId, newWorkspaceId, user.id)
    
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
  const user = await getAuthenticatedUser()
  
  if (!newTitle?.trim()) {
    throw new Error('Diagram title is required')
  }
  
  try {
    const result = await updateDiagramTitle(diagramId, user.id, newTitle.trim())
    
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
  const user = await getAuthenticatedUser()
  
  try {
    const [workspaces, recentDiagrams, allDiagrams] = await Promise.all([
      findUserWorkspaces(user.id),
      getRecentDiagrams(user.id, 10),
      getAllUserDiagrams(user.id)
    ])
    
    // Get stats for each workspace
    const workspacesWithStats = await Promise.all(
      workspaces.map(async (workspace) => {
        const stats = await getWorkspaceStats(workspace.id, user.id)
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
  const user = await getAuthenticatedUser()
  
  if (!searchTerm?.trim()) {
    return []
  }
  
  try {
    return await searchUserDiagrams(user.id, searchTerm.trim(), 20)
  } catch (error) {
    console.error('Failed to search diagrams:', error)
    throw new Error('Failed to search diagrams')
  }
}

// Navigation Actions
export async function createNewDiagramAction(workspaceId?: string) {
  const user = await getAuthenticatedUser()
  
  // If no workspace specified, redirect to general new diagram page
  if (!workspaceId) {
    redirect('/diagram/new')
  }
  
  // Verify user has access to the workspace
  const workspace = await findWorkspaceById(workspaceId, user.id)
  if (!workspace) {
    throw new Error('Workspace not found or access denied')
  }
  
  redirect(`/diagram/new?workspace=${workspaceId}`)
}
