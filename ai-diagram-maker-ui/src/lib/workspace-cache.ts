'use client'

import useSWR from 'swr'
import { getWorkspacesForDropdownAction } from '@/app/actions/dashboard-actions'
import type { BasicWorkspace } from '@/types/dashboard'

// Cache key constants
export const WORKSPACE_KEYS = {
  list: 'workspaces-list'
} as const

// Fetcher function
const fetchWorkspaces = async (): Promise<BasicWorkspace[]> => {
  return await getWorkspacesForDropdownAction()
}

// SWR hook for workspace list only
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

// Re-export cache utilities for convenience
export { workspaceCacheUtils as workspaceCache } from './workspace-cache-utils'
