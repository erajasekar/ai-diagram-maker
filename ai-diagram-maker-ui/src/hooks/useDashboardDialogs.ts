'use client'

import { useState } from 'react'
import type { 
  WorkspaceDialogState, 
  DiagramDialogState, 
  DeleteDialogState,
  Workspace,
  Diagram
} from '@/types/dashboard'

/**
 * Custom hook for managing dashboard dialog states
 */
export function useDashboardDialogs() {
  const [workspaceDialog, setWorkspaceDialog] = useState<WorkspaceDialogState>({
    open: false, 
    mode: 'create' 
  })
  
  const [diagramDialog, setDiagramDialog] = useState<DiagramDialogState>({
    open: false, 
    mode: 'rename' 
  })
  
  const [deleteDialog, setDeleteDialog] = useState<DeleteDialogState>({
    open: false, 
    type: 'diagram' 
  })

  // Workspace dialog actions
  const openCreateWorkspace = () => {
    setWorkspaceDialog({ open: true, mode: 'create' })
  }

  const openEditWorkspace = (workspace: Workspace) => {
    setWorkspaceDialog({ open: true, mode: 'edit', workspace })
  }

  const closeWorkspaceDialog = () => {
    setWorkspaceDialog(prev => ({ ...prev, open: false }))
  }

  // Diagram dialog actions
  const openRenameDiagram = (diagram: Diagram) => {
    setDiagramDialog({ open: true, mode: 'rename', diagram })
  }

  const openMoveDiagram = (diagram: Diagram) => {
    setDiagramDialog({ open: true, mode: 'move', diagram })
  }

  const closeDiagramDialog = () => {
    setDiagramDialog({ open: false, mode: 'rename' })
  }

  // Delete dialog actions
  const openDeleteDiagram = (diagram: Diagram) => {
    setDeleteDialog({ open: true, type: 'diagram', item: diagram })
  }

  const openDeleteWorkspace = (workspace: Workspace) => {
    setDeleteDialog({ open: true, type: 'workspace', item: workspace })
  }

  const closeDeleteDialog = () => {
    setDeleteDialog({ open: false, type: 'diagram' })
  }

  return {
    // States
    workspaceDialog,
    diagramDialog,
    deleteDialog,

    // Workspace actions
    openCreateWorkspace,
    openEditWorkspace,
    closeWorkspaceDialog,
    setWorkspaceDialog,

    // Diagram actions
    openRenameDiagram,
    openMoveDiagram,
    closeDiagramDialog,

    // Delete actions
    openDeleteDiagram,
    openDeleteWorkspace,
    closeDeleteDialog
  }
}
