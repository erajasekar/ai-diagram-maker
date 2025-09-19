'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { useWorkspaces } from '@/lib/workspace-cache'
import { getCurrentWorkspaceAction } from '@/app/actions/dashboard-actions'
import type { BasicWorkspace } from '@/types/dashboard'

interface UseWorkspaceSelectorProps {
  diagramId?: string
  initialDiagram?: { workspace: BasicWorkspace } | null
}

export function useWorkspaceSelector({ diagramId, initialDiagram }: UseWorkspaceSelectorProps) {
  const [currentWorkspace, setCurrentWorkspace] = useState<BasicWorkspace | null>(null)
  const [isLoadingCurrent, setIsLoadingCurrent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const searchParams = useSearchParams()
  const workspaceParam = searchParams.get('workspace')
  const isNewDiagram = diagramId === "new" || !diagramId

  // Use SWR for workspace list only (cached and optimized)
  const { workspaces, isLoading: workspacesLoading, error: workspacesError, mutate: mutateWorkspaces } = useWorkspaces()

  // Combined loading state
  const isLoading = workspacesLoading || isLoadingCurrent
  const combinedError = workspacesError

  // Fetch current workspace when needed
  const fetchCurrentWorkspace = useCallback(async () => {
    try {
      setIsLoadingCurrent(true)
      const currentWorkspace = await getCurrentWorkspaceAction()
      return currentWorkspace
    } catch (err) {
      console.error('Failed to fetch current workspace:', err)
      return null
    } finally {
      setIsLoadingCurrent(false)
    }
  }, [])

  // Initialize workspace selection (optimized for existing diagrams)
  const initializeWorkspaceSelection = useCallback(async () => {
    console.log('RAJA: useWorkspaceSelector - Starting optimized workspace selection')
    const initStartTime = performance.now()
    
    try {
      setError(null)
      
      // Determine current workspace based on context
      let selectedWorkspace: BasicWorkspace | null = null
      
      if (initialDiagram?.workspace) {
        // For existing diagrams, use the diagram's workspace (fastest path!)
        selectedWorkspace = initialDiagram.workspace
        console.log('RAJA: useWorkspaceSelector - Using diagram workspace (fast path):', selectedWorkspace.name)
      } else if (workspaceParam && workspaces.length > 0) {
        // For new diagrams with workspace parameter, find in cached workspaces
        selectedWorkspace = workspaces.find(w => w.id === workspaceParam) || null
        console.log('RAJA: useWorkspaceSelector - Using workspace param from cache:', selectedWorkspace?.name)
      } else if (isNewDiagram) {
        // For new diagrams without workspace parameter, fetch current workspace
        const defaultCurrentWorkspace = await fetchCurrentWorkspace()
        selectedWorkspace = defaultCurrentWorkspace
        console.log('RAJA: useWorkspaceSelector - Using fetched current workspace:', selectedWorkspace?.name)
      } else {
        // Fallback: fetch current workspace
        const defaultCurrentWorkspace = await fetchCurrentWorkspace()
        selectedWorkspace = defaultCurrentWorkspace
        console.log('RAJA: useWorkspaceSelector - Using fallback current workspace:', selectedWorkspace?.name)
      }
      
      setCurrentWorkspace(selectedWorkspace)
      
      const totalInitTime = performance.now() - initStartTime
      console.log('RAJA: useWorkspaceSelector - Optimized workspace selection completed in', totalInitTime, 'ms, selected:', selectedWorkspace?.name)
    } catch (err) {
      const totalInitTime = performance.now() - initStartTime
      console.error('RAJA: useWorkspaceSelector - Failed to initialize workspace selection after', totalInitTime, 'ms:', err)
      setError(err instanceof Error ? err.message : 'Failed to load workspaces')
    }
  }, [initialDiagram, workspaceParam, isNewDiagram, workspaces, fetchCurrentWorkspace])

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

  // Handle workspace creation - optimized with SWR
  const handleWorkspaceCreated = useCallback(async (newWorkspace?: BasicWorkspace) => {
    if (newWorkspace?.id) {
      // 1. Optimistically update the workspaces cache (prevent duplicates)
      mutateWorkspaces((prevWorkspaces) => {
        if (!prevWorkspaces) return [newWorkspace]
        // Check if workspace already exists to prevent duplicates
        const exists = prevWorkspaces.some(w => w.id === newWorkspace.id)
        if (exists) return prevWorkspaces
        return [...prevWorkspaces, newWorkspace]
      }, false) // false = don't revalidate
      
      // 2. Set as current workspace
      setCurrentWorkspace(newWorkspace)
      
      // 3. Update URL for new diagrams
      if (isNewDiagram) {
        const url = new URL(window.location.href)
        url.searchParams.set('workspace', newWorkspace.id)
        window.history.replaceState(null, '', url.toString())
      }
    }
  }, [isNewDiagram, mutateWorkspaces])

  // Initialize workspace selection when workspace list is available
  useEffect(() => {
    if (!workspacesLoading && workspaces.length > 0) {
      initializeWorkspaceSelection()
    }
  }, [initializeWorkspaceSelection, workspacesLoading, workspaces.length])

  // Handle errors
  useEffect(() => {
    if (combinedError) {
      setError(combinedError instanceof Error ? combinedError.message : 'Failed to load workspaces')
    }
  }, [combinedError])

  return {
    workspaces,
    currentWorkspace,
    isLoading,
    error,
    handleWorkspaceChange,
    handleWorkspaceCreated,
    refreshWorkspaces: () => mutateWorkspaces() // Revalidate workspaces
  }
}
