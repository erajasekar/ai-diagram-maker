'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { lemonSqueezySetup, getSubscription } from '@lemonsqueezy/lemonsqueezy.js'
import { config } from '@/lib/config'
import { getUserId, getUser } from '@/lib/server/unified-auth'
import {
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
  findUserWorkspaces,
  findUserWorkspacesWithStats,
  findWorkspaceById,
  getCurrentWorkspace
} from '@/prisma/workspaceFunctions'
import {
  deleteDiagram,
  moveDiagramToWorkspace,
  updateDiagramTitle,
  getRecentDiagrams,
  getAllUserDiagrams,
  searchUserDiagrams
} from '@/prisma/diagramFunctions'
import { getUserPlanDetails } from '@/prisma/subscriptionFunctions'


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
    
    revalidatePath('/dashboard')
    return { success: true, workspace: newWorkspace }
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
    const [workspacesRaw, recentDiagrams, allDiagrams] = await Promise.all([
      findUserWorkspacesWithStats(userId),
      getRecentDiagrams(userId, 10),
      getAllUserDiagrams(userId)
    ])
    
    // Transform the optimized query result to match dashboard Workspace type
    const workspacesWithStats = workspacesRaw.map(workspace => ({
      id: workspace.id,
      name: workspace.name,
      description: workspace.description,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
      diagramCount: workspace._count.diagrams,
      lastActivity: workspace.diagrams[0]?.updatedAt || workspace.createdAt
    }))
    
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

export async function getRecentDiagramsAction(limit: number = 10) {
  const userId = await getUserId()
  
  try {
    return await getRecentDiagrams(userId, limit)
  } catch (error) {
    console.error('Failed to get recent diagrams:', error)
    throw new Error('Failed to get recent diagrams')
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

// Get current workspace for diagram chat page (basic info only, no stats needed)
export async function getCurrentWorkspaceAction() {
  const userId = await getUserId()
  
  try {
    return await getCurrentWorkspace(userId)
  } catch (error) {
    console.error('Failed to get current workspace:', error)
    throw new Error('Failed to get current workspace')
  }
}

// Get all workspaces for dropdown (basic info only, optimized for performance)
export async function getWorkspacesForDropdownAction() {
  const userId = await getUserId()
  
  try {
    return await findUserWorkspaces(userId)
  } catch (error) {
    console.error('Failed to get workspaces:', error)
    throw new Error('Failed to get workspaces')
  }
}

// User Plan Actions
export async function getUserPlanAction() {
  try {
    const { id: userId, email } = await getUser()
    const { planName, subscriptionId, status, validUntil } = await getUserPlanDetails(userId)

    return { 
      planName,
      subscriptionId,
      status,
      validUntil,
      email 
    }
  } catch (error) {
    console.error('Error fetching user plan and email:', error)
    throw new Error('Failed to fetch user plan details')
  }
}

// Get customer portal URL from LemonSqueezy
export async function getCustomerPortalUrlAction(subscriptionId: string): Promise<string> {
  try {
    const apiKey = config.lemonSqueezy.apiKey
    if (!apiKey) {
      throw new Error('LemonSqueezy API key not configured')
    }

    // Setup LemonSqueezy with API key
    lemonSqueezySetup({ apiKey })

    console.log('GetCustomerPortalUrlAction - Fetching subscription:', subscriptionId)
    
    // Get subscription details
    const response = await getSubscription(subscriptionId)

    console.log('GetCustomerPortalUrlAction - Response:', {
      hasError: !!response.error,
      hasData: !!response.data,
      subscriptionId
    })

    if (response.error) {
      console.error('GetCustomerPortalUrlAction - LemonSqueezy API Error:', response.error)
      throw response.error
    }

    const customerPortalUrl = response.data?.data.attributes.urls.customer_portal
    if (!customerPortalUrl) {
      throw new Error('Customer portal URL not available')
    }

    console.log('GetCustomerPortalUrlAction - Success! Portal URL obtained')
    return customerPortalUrl
  } catch (error) {
    console.error('Error fetching customer portal URL:', error)
    throw new Error('Failed to fetch customer portal URL')
  }
}
