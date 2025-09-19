'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { 
  deleteDiagramAction, 
  moveDiagramAction, 
  renameDiagramAction,
  deleteWorkspaceAction 
} from '@/app/actions/dashboard-actions'
import { workspaceCacheUtils } from '@/lib/workspace-cache-utils'
import type { Workspace, Diagram, WorkspaceSelection } from '@/types/dashboard'

/**
 * Custom hook for handling dashboard actions with transitions and error handling
 */
export function useDashboardActions(
  selectedWorkspace: WorkspaceSelection,
  setSelectedWorkspace: (workspace: WorkspaceSelection) => void
) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleDeleteDiagram = (diagram: Diagram) => {
    startTransition(async () => {
      try {
        await deleteDiagramAction(diagram.id)
        router.refresh()
      } catch (error) {
        console.error('Failed to delete diagram:', error)
        // TODO: Add proper error handling/toast notification
      }
    })
  }

  const handleDeleteWorkspace = (workspace: Workspace) => {
    startTransition(async () => {
      try {
        await deleteWorkspaceAction(workspace.id)
        
        // Invalidate workspace cache
        workspaceCacheUtils.removeWorkspaceOptimistically(workspace.id)
        
        if (selectedWorkspace === workspace.id) {
          setSelectedWorkspace('recent')
        }
        router.refresh()
      } catch (error) {
        console.error('Failed to delete workspace:', error)
        // TODO: Add proper error handling/toast notification
      }
    })
  }

  const handleMoveDiagram = (diagramId: string, newWorkspaceId: string) => {
    startTransition(async () => {
      try {
        await moveDiagramAction(diagramId, newWorkspaceId)
        router.refresh()
      } catch (error) {
        console.error('Failed to move diagram:', error)
        // TODO: Add proper error handling/toast notification
      }
    })
  }

  const handleRenameDiagram = (diagramId: string, newTitle: string) => {
    startTransition(async () => {
      try {
        await renameDiagramAction(diagramId, newTitle)
        router.refresh()
      } catch (error) {
        console.error('Failed to rename diagram:', error)
        // TODO: Add proper error handling/toast notification
      }
    })
  }

  const handleWorkspaceSuccess = () => {
    router.refresh()
  }

  return {
    isPending,
    handleDeleteDiagram,
    handleDeleteWorkspace,
    handleMoveDiagram,
    handleRenameDiagram,
    handleWorkspaceSuccess
  }
}
