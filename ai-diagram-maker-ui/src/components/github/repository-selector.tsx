'use client'

import React, { useState, useEffect, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert } from '@/components/ui/alert'
import { RefreshCw, Lock, Unlock } from 'lucide-react'
import {
  listRepositoriesForConnectionAction,
  getSourceControlConnectionsAction,
} from '@/app/actions/source-control-actions'
import type { Repository, Connection } from '@/types/source-control'

export interface RepositorySelectorProps {
  /**
   * Optional connection ID to list repositories for
   * If not provided, will list all connections and show selector
   */
  connectionId?: string
  /**
   * Currently selected repository ID
   */
  value?: string
  /**
   * Callback when repository selection changes
   */
  onChange: (repositoryId: string, repository: Repository) => void
  /**
   * Whether the selector is disabled
   */
  disabled?: boolean
  /**
   * Optional label for the selector
   */
  label?: string
  /**
   * Optional error message
   */
  error?: string
}

/**
 * RepositorySelector Component
 * 
 * Allows users to select a repository from their connected GitHub accounts.
 * Supports listing repositories from a specific connection or all connections.
 * Includes refresh functionality to sync latest repositories from GitHub API.
 * 
 * @example
 * ```tsx
 * const [selectedRepo, setSelectedRepo] = useState<string>()
 * 
 * <RepositorySelector
 *   connectionId={connectionId}
 *   value={selectedRepo}
 *   onChange={(repoId, repo) => setSelectedRepo(repoId)}
 *   label="Select Repository"
 * />
 * ```
 */
export function RepositorySelector({
  connectionId,
  value,
  onChange,
  disabled = false,
  label = 'Repository',
  error,
}: RepositorySelectorProps) {
  const [isPending, startTransition] = useTransition()
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [repositories, setRepositories] = useState<Repository[]>([])
  const [connections, setConnections] = useState<Connection[]>([])
  const [selectedConnection, setSelectedConnection] = useState<string | undefined>(connectionId)
  const [loadError, setLoadError] = useState<string | undefined>(undefined)

  // Load connections if no connectionId provided
  useEffect(() => {
    if (!connectionId) {
      loadConnections()
    }
  }, [connectionId])

  // Load repositories when connection is selected
  useEffect(() => {
    if (selectedConnection) {
      loadRepositories(selectedConnection, false)
    }
  }, [selectedConnection])

  const loadConnections = async () => {
    startTransition(async () => {
      try {
        console.log('[RAJA] Loading GitHub connections')
        
        const result = await getSourceControlConnectionsAction('github')

        if (result.success) {
          setConnections(result.data)
          
          // Auto-select first connection if only one exists
          if (result.data.length === 1) {
            setSelectedConnection(result.data[0].id)
          }
        } else {
          setLoadError(result.error || 'Failed to load connections')
        }
      } catch (err) {
        console.error('[RAJA] Error loading connections:', err)
        setLoadError('Failed to load GitHub connections')
      }
    })
  }

  const loadRepositories = async (connId: string, forceRefresh: boolean) => {
    if (forceRefresh) {
      setIsRefreshing(true)
    }

    startTransition(async () => {
      try {
        console.log('[RAJA] Loading repositories for connection:', connId, 'forceRefresh:', forceRefresh)
        
        const result = await listRepositoriesForConnectionAction(connId, forceRefresh)

        if (result.success) {
          setRepositories(result.data)
          setLoadError(undefined)
          console.log('[RAJA] Loaded', result.data.length, 'repositories')
        } else {
          setLoadError(result.error || 'Failed to load repositories')
          setRepositories([])
        }
      } catch (err) {
        console.error('[RAJA] Error loading repositories:', err)
        setLoadError('Failed to load repositories')
        setRepositories([])
      } finally {
        setIsRefreshing(false)
      }
    })
  }

  const handleRefresh = () => {
    if (selectedConnection) {
      loadRepositories(selectedConnection, true)
    }
  }

  const handleRepositoryChange = (repoId: string) => {
    const repository = repositories.find(r => r.id === repoId)
    if (repository) {
      onChange(repoId, repository)
    }
  }

  const displayError = error || loadError

  return (
    <div className="space-y-3">
      {/* Connection Selector (if no connectionId provided) */}
      {!connectionId && connections.length > 1 && (
        <div className="space-y-2">
          <Label htmlFor="connection-select">GitHub Account</Label>
          <Select
            value={selectedConnection}
            onValueChange={setSelectedConnection}
            disabled={disabled || isPending}
          >
            <SelectTrigger id="connection-select">
              <SelectValue placeholder="Select GitHub account" />
            </SelectTrigger>
            <SelectContent>
              {connections.map((conn) => (
                <SelectItem key={conn.id} value={conn.id}>
                  {conn.displayName} ({conn.repositoryCount || 0} repos)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Repository Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="repository-select">{label}</Label>
          {selectedConnection && repositories.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={disabled || isPending || isRefreshing}
              className="h-auto py-1 px-2 text-xs"
            >
              <RefreshCw className={`size-3 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          )}
        </div>

        <Select
          value={value}
          onValueChange={handleRepositoryChange}
          disabled={disabled || isPending || !selectedConnection || repositories.length === 0}
        >
          <SelectTrigger id="repository-select">
            <SelectValue placeholder={
              !selectedConnection 
                ? 'Select GitHub account first'
                : repositories.length === 0
                  ? 'No repositories available'
                  : 'Select repository'
            } />
          </SelectTrigger>
          <SelectContent>
            {repositories.map((repo) => (
              <SelectItem key={repo.id} value={repo.id}>
                <div className="flex items-center gap-2">
                  {repo.isPrivate ? (
                    <Lock className="size-3 text-muted-foreground" />
                  ) : (
                    <Unlock className="size-3 text-muted-foreground" />
                  )}
                  <span>{repo.fullName}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {displayError && (
          <Alert variant="destructive" className="text-sm py-2">
            {displayError}
          </Alert>
        )}

        {repositories.length > 0 && !displayError && (
          <p className="text-xs text-muted-foreground">
            {repositories.filter(r => r.isPrivate).length} private, {repositories.filter(r => !r.isPrivate).length} public repositories
          </p>
        )}
      </div>

      {/* Helper text for connecting different account */}
      {selectedConnection && repositories.length > 0 && !connectionId && (
        <div className="border-t pt-3 mt-2">
          <p className="text-xs text-muted-foreground">
            Need a repository from a different account?{' '}
            <button
              type="button"
              onClick={() => setSelectedConnection(undefined)}
              className="text-primary hover:underline"
              disabled={disabled || isPending}
            >
              Change account
            </button>
          </p>
        </div>
      )}
    </div>
  )
}

