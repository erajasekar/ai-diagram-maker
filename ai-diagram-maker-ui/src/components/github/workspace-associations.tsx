'use client'

import { ExternalLink, Folder } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

interface WorkspaceAssociation {
  id: string
  name: string
}

interface WorkspaceAssociationsProps {
  workspaces: WorkspaceAssociation[]
  repositoryName: string
}

/**
 * WorkspaceAssociations Component
 * 
 * Displays which workspaces use a specific repository.
 * Shows workspace names with links and option to change repository per workspace.
 * 
 * @param workspaces - Array of workspaces using this repository
 * @param repositoryName - Name of the repository
 */
export function WorkspaceAssociations({
  workspaces,
  repositoryName,
}: WorkspaceAssociationsProps) {
  if (workspaces.length === 0) {
    return (
      <div className="rounded-lg border border-dashed bg-muted/30 p-4">
        <p className="text-sm text-muted-foreground text-center">
          No workspaces are using this repository
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">
          Workspaces Using This Repository
        </p>
        <span className="text-xs text-muted-foreground">
          {workspaces.length} {workspaces.length === 1 ? 'workspace' : 'workspaces'}
        </span>
      </div>

      <div className="space-y-2">
        {workspaces.map((workspace) => (
          <div
            key={workspace.id}
            className="flex items-center justify-between rounded-lg border bg-card p-3 hover:bg-accent/50 transition-colors"
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 flex-shrink-0">
                <Folder className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{workspace.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  Using: {repositoryName}
                </p>
              </div>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              className="flex-shrink-0"
              asChild
            >
              <Link href={`/workspace/${workspace.id}`}>
                <ExternalLink className="h-4 w-4" />
                <span className="sr-only">Open workspace</span>
              </Link>
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}

