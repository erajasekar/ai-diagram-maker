'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { getCurrentWorkspaceAction, getWorkspacesForDropdownAction } from '@/app/actions/dashboard-actions'
import type { Workspace } from '@/types/dashboard'

// Helper type to handle workspace from both Prisma and dashboard types
type FlexibleWorkspace = {
  id: string
  name: string
  description?: string | null
  createdAt: Date
  updatedAt: Date
  userId?: string
  diagramCount?: number
  lastActivity?: Date
}

interface UseWorkspaceSelectorProps {
  diagramId?: string
  initialDiagram?: { workspace: FlexibleWorkspace } | null
}

export function useWorkspaceSelector({ diagramId, initialDiagram }: UseWorkspaceSelectorProps) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const searchParams = useSearchParams()
  const workspaceParam = searchParams.get('workspace')
  const isNewDiagram = diagramId === "new" || !diagramId

  // Load workspaces and determine current workspace
  const loadWorkspaces = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      const [allWorkspaces, defaultCurrentWorkspace] = await Promise.all([
        getWorkspacesForDropdownAction(),
        getCurrentWorkspaceAction()
      ])
      
      setWorkspaces(allWorkspaces)
      
      // Determine current workspace based on context
      let selectedWorkspace: Workspace | null = null
      
      if (initialDiagram?.workspace) {
        // For existing diagrams, use the diagram's workspace
        // Convert flexible workspace to dashboard workspace format
        const diagramWorkspace = initialDiagram.workspace
        selectedWorkspace = {
          id: diagramWorkspace.id,
          name: diagramWorkspace.name,
          description: diagramWorkspace.description || null,
          createdAt: diagramWorkspace.createdAt,
          updatedAt: diagramWorkspace.updatedAt,
          diagramCount: diagramWorkspace.diagramCount || 0,
          lastActivity: diagramWorkspace.lastActivity || diagramWorkspace.createdAt
        }
      } else if (workspaceParam) {
        // For new diagrams with workspace parameter
        selectedWorkspace = allWorkspaces.find(w => w.id === workspaceParam) || null
      } else if (isNewDiagram) {
        // For new diagrams without workspace parameter, use current workspace
        selectedWorkspace = defaultCurrentWorkspace
      } else {
        // Fallback to default current workspace
        selectedWorkspace = defaultCurrentWorkspace
      }
      
      setCurrentWorkspace(selectedWorkspace)
    } catch (err) {
      console.error('Failed to load workspaces:', err)
      setError(err instanceof Error ? err.message : 'Failed to load workspaces')
    } finally {
      setIsLoading(false)
    }
  }, [initialDiagram, workspaceParam, isNewDiagram])

  // Handle workspace change
  const handleWorkspaceChange = useCallback((workspaceId: string) => {
    const selectedWorkspace = workspaces.find(w => w.id === workspaceId)
    if (selectedWorkspace) {
      setCurrentWorkspace(selectedWorkspace)
      
      // For new diagrams, update URL with workspace parameter
      if (isNewDiagram) {
        const url = new URL(window.location.href)
        url.searchParams.set('workspace', workspaceId)
        window.history.replaceState(null, '', url.toString())
      }
    }
  }, [workspaces, isNewDiagram])

  // Handle workspace creation
  const handleWorkspaceCreated = useCallback(async (newWorkspace?: Workspace) => {
    await loadWorkspaces()
    
    // Auto-select the newly created workspace
    if (newWorkspace?.id) {
      setCurrentWorkspace(newWorkspace)
      
      // For new diagrams, update URL with workspace parameter
      if (isNewDiagram) {
        const url = new URL(window.location.href)
        url.searchParams.set('workspace', newWorkspace.id)
        window.history.replaceState(null, '', url.toString())
      }
    }
  }, [loadWorkspaces, isNewDiagram])

  // Load workspaces on mount
  useEffect(() => {
    loadWorkspaces()
  }, [loadWorkspaces])

  return {
    workspaces,
    currentWorkspace,
    isLoading,
    error,
    handleWorkspaceChange,
    handleWorkspaceCreated,
    refreshWorkspaces: loadWorkspaces
  }
}
