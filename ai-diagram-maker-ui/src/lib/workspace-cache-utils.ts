'use client'

import { mutate } from 'swr'
import { WORKSPACE_KEYS } from './workspace-cache'
import type { BasicWorkspace } from '@/types/dashboard'

/**
 * Utility functions for managing workspace list cache invalidation
 * Use these functions when workspaces are created, updated, or deleted
 */

export const workspaceCacheUtils = {
  /**
   * Invalidate workspace list cache
   * Call this when a workspace is created or deleted
   */
  invalidateWorkspaceList: () => {
    mutate(WORKSPACE_KEYS.list)
  },

  /**
   * Optimistically add a new workspace to the cache
   * Call this when a workspace is created to update UI immediately
   */
  addWorkspaceOptimistically: (newWorkspace: BasicWorkspace) => {
    mutate(WORKSPACE_KEYS.list, (currentWorkspaces: BasicWorkspace[] | undefined) => {
      if (!currentWorkspaces) return [newWorkspace]
      // Check if workspace already exists to prevent duplicates
      const exists = currentWorkspaces.some(w => w.id === newWorkspace.id)
      if (exists) return currentWorkspaces
      return [...currentWorkspaces, newWorkspace]
    }, false) // false = don't revalidate
  },

  /**
   * Optimistically remove a workspace from the cache
   * Call this when a workspace is deleted to update UI immediately
   */
  removeWorkspaceOptimistically: (workspaceId: string) => {
    mutate(WORKSPACE_KEYS.list, (currentWorkspaces: BasicWorkspace[] | undefined) => {
      if (!currentWorkspaces) return []
      return currentWorkspaces.filter(w => w.id !== workspaceId)
    }, false) // false = don't revalidate
  },

  /**
   * Optimistically update a workspace in the cache
   * Call this when a workspace is updated to update UI immediately
   */
  updateWorkspaceOptimistically: (updatedWorkspace: BasicWorkspace) => {
    mutate(WORKSPACE_KEYS.list, (currentWorkspaces: BasicWorkspace[] | undefined) => {
      if (!currentWorkspaces) return [updatedWorkspace]
      return currentWorkspaces.map(w => w.id === updatedWorkspace.id ? updatedWorkspace : w)
    }, false) // false = don't revalidate
  }
}
