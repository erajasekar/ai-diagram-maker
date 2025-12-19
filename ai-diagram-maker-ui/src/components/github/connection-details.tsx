'use client'

import { useState } from 'react'
import { ExternalLink, Lock, Unlock, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { WorkspaceAssociations } from './workspace-associations'
import type { Repository } from '@/types/source-control'

interface ConnectionDetailsRepository extends Repository {
  workspaces: Array<{
    id: string
    name: string
  }>
}

interface ConnectionDetailsProps {
  repositories: ConnectionDetailsRepository[]
  onRefresh?: () => void
  isRefreshing?: boolean
}

/**
 * ConnectionDetails Component
 * 
 * Displays expanded view of a connection showing:
 * - List of accessible repositories
 * - Repository privacy indicators
 * - Workspace associations per repository
 * - Option to refresh repositories
 * 
 * @param repositories - Array of repositories with workspace associations
 * @param onRefresh - Callback to refresh repositories from GitHub
 * @param isRefreshing - Whether refresh is in progress
 */
export function ConnectionDetails({
  repositories,
  onRefresh,
  isRefreshing = false,
}: ConnectionDetailsProps) {
  const [expandedRepos, setExpandedRepos] = useState<Set<string>>(new Set())

  const toggleRepoExpansion = (repoId: string) => {
    setExpandedRepos((prev) => {
      const next = new Set(prev)
      if (next.has(repoId)) {
        next.delete(repoId)
      } else {
        next.add(repoId)
      }
      return next
    })
  }

  if (repositories.length === 0) {
    return (
      <div className="rounded-lg border border-dashed bg-muted/30 p-6 text-center">
        <p className="text-sm text-muted-foreground mb-3">
          No repositories found
        </p>
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            {isRefreshing ? 'Refreshing...' : 'Refresh from GitHub'}
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Header with refresh button */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">
          Repositories ({repositories.length})
        </p>
        {onRefresh && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        )}
      </div>

      {/* Repository List */}
      <div className="space-y-2">
        {repositories.map((repo) => {
          const isExpanded = expandedRepos.has(repo.id)
          const hasWorkspaces = repo.workspaces && repo.workspaces.length > 0

          return (
            <div
              key={repo.id}
              className="rounded-lg border bg-card overflow-hidden"
            >
              {/* Repository Header */}
              <div className="p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-md flex-shrink-0 ${
                    repo.isPrivate ? 'bg-destructive/10' : 'bg-primary/10'
                  }`}>
                    {repo.isPrivate ? (
                      <Lock className="h-4 w-4 text-destructive" />
                    ) : (
                      <Unlock className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium truncate">{repo.fullName}</p>
                      <Badge variant={repo.isPrivate ? 'destructive' : 'secondary'} className="text-xs">
                        {repo.isPrivate ? 'Private' : 'Public'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      Default branch: {repo.defaultBranch}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Workspace count badge */}
                  {hasWorkspaces && (
                    <Badge variant="outline" className="text-xs">
                      {repo.workspaces.length} workspace{repo.workspaces.length !== 1 ? 's' : ''}
                    </Badge>
                  )}

                  {/* External link */}
                  <Button
                    variant="ghost"
                    size="sm"
                    asChild
                  >
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span className="sr-only">View on GitHub</span>
                    </a>
                  </Button>

                  {/* Expand/collapse button */}
                  {hasWorkspaces && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleRepoExpansion(repo.id)}
                    >
                      <span className="text-xs">
                        {isExpanded ? 'Hide' : 'Show'}
                      </span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Expanded Workspace Associations */}
              {isExpanded && hasWorkspaces && (
                <div className="border-t bg-muted/30 p-4">
                  <WorkspaceAssociations
                    workspaces={repo.workspaces}
                    repositoryName={repo.fullName}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

