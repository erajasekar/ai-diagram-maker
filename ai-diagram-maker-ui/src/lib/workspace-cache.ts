'use client'

import useSWR from 'swr'
import { getWorkspacesForDropdownAction, getCurrentWorkspaceAction } from '@/app/actions/dashboard-actions'
import type { BasicWorkspace } from '@/types/dashboard'

// Cache key constants
export const WORKSPACE_KEYS = {
  list: 'workspaces-list',
  current: 'workspace-current'
} as const

// Fetcher functions
const fetchWorkspaces = async (): Promise<BasicWorkspace[]> => {
  return await getWorkspacesForDropdownAction()
}

const fetchCurrentWorkspace = async (): Promise<BasicWorkspace | null> => {
  return await getCurrentWorkspaceAction()
}

// SWR hooks for workspace data
export function useWorkspaces() {
  const { data, error, mutate, isLoading } = useSWR(
    WORKSPACE_KEYS.list,
    fetchWorkspaces,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 30000, // 30 seconds
      errorRetryCount: 2,
      errorRetryInterval: 1000
    }
  )

  return {
    workspaces: data || [],
    isLoading,
    error,
    mutate
  }
}

export function useCurrentWorkspace() {
  const { data, error, mutate, isLoading } = useSWR(
    WORKSPACE_KEYS.current,
    fetchCurrentWorkspace,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 30000, // 30 seconds
      errorRetryCount: 2,
      errorRetryInterval: 1000
    }
  )

  return {
    currentWorkspace: data || null,
    isLoading,
    error,
    mutate
  }
}

// Re-export cache utilities for convenience
export { workspaceCacheUtils as workspaceCache } from './workspace-cache-utils'
