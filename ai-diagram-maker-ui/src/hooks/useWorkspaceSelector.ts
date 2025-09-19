'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { getCurrentWorkspaceAction, getWorkspacesForDropdownAction } from '@/app/actions/dashboard-actions'
import type { BasicWorkspace } from '@/types/dashboard'

interface UseWorkspaceSelectorProps {
  diagramId?: string
  initialDiagram?: { workspace: BasicWorkspace } | null
}

export function useWorkspaceSelector({ diagramId, initialDiagram }: UseWorkspaceSelectorProps) {
  const [workspaces, setWorkspaces] = useState<BasicWorkspace[]>([])
  const [currentWorkspace, setCurrentWorkspace] = useState<BasicWorkspace | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const searchParams = useSearchParams()
  const workspaceParam = searchParams.get('workspace')
  const isNewDiagram = diagramId === "new" || !diagramId

  // Load workspace list only
  const loadWorkspaceList = useCallback(async () => {
    try {
      const allWorkspaces = await getWorkspacesForDropdownAction()
      setWorkspaces(allWorkspaces)
      return allWorkspaces
    } catch (err) {
      console.error('Failed to load workspaces:', err)
      setError(err instanceof Error ? err.message : 'Failed to load workspaces')
      return []
    }
  }, [])

  // Initialize workspace selection (separate from list loading)
  const initializeWorkspaceSelection = useCallback(async () => {
    console.log('RAJA: useWorkspaceSelector - Starting workspace selection initialization')
    const initStartTime = performance.now()
    
    try {
      setIsLoading(true)
      setError(null)
      
      console.log('RAJA: useWorkspaceSelector - Loading workspaces and current workspace in parallel')
      const parallelStartTime = performance.now()
      const [allWorkspaces, defaultCurrentWorkspace] = await Promise.all([
        loadWorkspaceList(),
        getCurrentWorkspaceAction()
      ])
      const parallelTime = performance.now() - parallelStartTime
      console.log('RAJA: useWorkspaceSelector - Parallel loading completed in', parallelTime, 'ms, workspaces:', allWorkspaces.length, 'current:', !!defaultCurrentWorkspace)
      
      // Determine current workspace based on context
      let selectedWorkspace: BasicWorkspace | null = null
      
      if (initialDiagram?.workspace) {
        // For existing diagrams, use the diagram's workspace (already BasicWorkspace type)
        selectedWorkspace = initialDiagram.workspace
      } else if (workspaceParam) {
        // For new diagrams with workspace parameter (prioritize this!)
        selectedWorkspace = allWorkspaces.find(w => w.id === workspaceParam) || null
      } else if (isNewDiagram) {
        // For new diagrams without workspace parameter, use current workspace
        selectedWorkspace = defaultCurrentWorkspace
      } else {
        // Fallback to default current workspace
        selectedWorkspace = defaultCurrentWorkspace
      }
      
      setCurrentWorkspace(selectedWorkspace)
      
      const totalInitTime = performance.now() - initStartTime
      console.log('RAJA: useWorkspaceSelector - Workspace selection completed in', totalInitTime, 'ms, selected:', selectedWorkspace?.name)
    } catch (err) {
      const totalInitTime = performance.now() - initStartTime
      console.error('RAJA: useWorkspaceSelector - Failed to initialize workspace selection after', totalInitTime, 'ms:', err)
      setError(err instanceof Error ? err.message : 'Failed to load workspaces')
    } finally {
      setIsLoading(false)
    }
  }, [initialDiagram, workspaceParam, isNewDiagram, loadWorkspaceList])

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

  // Handle workspace creation - clean and simple
  const handleWorkspaceCreated = useCallback(async (newWorkspace?: BasicWorkspace) => {
    if (newWorkspace?.id) {
      // 1. Add the new workspace to the list immediately (no API call needed)
      setWorkspaces(prevWorkspaces => [...prevWorkspaces, newWorkspace])
      
      // 2. Set as current workspace
      setCurrentWorkspace(newWorkspace)
      
      // 3. Update URL for new diagrams (this won't trigger useEffect because we're not changing dependencies)
      if (isNewDiagram) {
        const url = new URL(window.location.href)
        url.searchParams.set('workspace', newWorkspace.id)
        window.history.replaceState(null, '', url.toString())
      }
    }
  }, [isNewDiagram])

  // Initialize on mount only
  useEffect(() => {
    initializeWorkspaceSelection()
  }, [initializeWorkspaceSelection])

  return {
    workspaces,
    currentWorkspace,
    isLoading,
    error,
    handleWorkspaceChange,
    handleWorkspaceCreated,
    refreshWorkspaces: loadWorkspaceList
  }
}
