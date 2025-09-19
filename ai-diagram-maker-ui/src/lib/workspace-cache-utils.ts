'use client'

import { mutate } from 'swr'
import { WORKSPACE_KEYS } from './workspace-cache'

/**
 * Utility functions for managing workspace cache invalidation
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
   * Invalidate current workspace cache
   * Call this when the current workspace is switched
   */
  invalidateCurrentWorkspace: () => {
    mutate(WORKSPACE_KEYS.current)
  },

  /**
   * Invalidate all workspace caches
   * Call this when you need to refresh all workspace data
   */
  invalidateAll: () => {
    mutate(WORKSPACE_KEYS.list)
    mutate(WORKSPACE_KEYS.current)
  },

  /**
   * Optimistically add a new workspace to the cache
   * Call this when a workspace is created to update UI immediately
   */
  addWorkspaceOptimistically: (newWorkspace: any) => {
    mutate(WORKSPACE_KEYS.list, (currentWorkspaces: any[]) => {
      if (!currentWorkspaces) return [newWorkspace]
      return [...currentWorkspaces, newWorkspace]
    }, false) // false = don't revalidate
  },

  /**
   * Optimistically remove a workspace from the cache
   * Call this when a workspace is deleted to update UI immediately
   */
  removeWorkspaceOptimistically: (workspaceId: string) => {
    mutate(WORKSPACE_KEYS.list, (currentWorkspaces: any[]) => {
      if (!currentWorkspaces) return []
      return currentWorkspaces.filter(w => w.id !== workspaceId)
    }, false) // false = don't revalidate
  }
}
