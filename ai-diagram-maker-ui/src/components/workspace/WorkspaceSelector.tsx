'use client'

import React, { useState, useTransition } from 'react'
import { Folder, Plus } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { WorkspaceDialog } from '@/components/dashboard/WorkspaceDialog'
import type { Workspace } from '@prisma/client'

interface WorkspaceSelectorProps {
  workspaces: Workspace[]
  currentWorkspace: Workspace | null
  onWorkspaceChange: (workspaceId: string) => void
  onWorkspaceCreated?: () => void
  className?: string
  size?: 'sm' | 'default'
  showCreateButton?: boolean
}

export function WorkspaceSelector({
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  onWorkspaceCreated,
  className,
  size = 'default',
  showCreateButton = true
}: WorkspaceSelectorProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleWorkspaceChange = (workspaceId: string) => {
    startTransition(() => {
      onWorkspaceChange(workspaceId)
    })
  }

  const handleWorkspaceCreated = () => {
    onWorkspaceCreated?.()
    setIsCreateDialogOpen(false)
  }

  return (
    <>
      <div className={`flex items-center gap-2 ${className}`}>
        <Select
          value={currentWorkspace?.id || ''}
          onValueChange={handleWorkspaceChange}
          disabled={isPending}
        >
          <SelectTrigger size={size} className="min-w-[160px]">
            <div className="flex items-center gap-2">
              <Folder className="w-4 h-4 text-muted-foreground" />
              <SelectValue placeholder="Select workspace">
                {currentWorkspace?.name || 'Select workspace'}
              </SelectValue>
            </div>
          </SelectTrigger>
          <SelectContent>
            {workspaces.map((workspace) => (
              <SelectItem key={workspace.id} value={workspace.id}>
                <div className="flex items-center gap-2">
                  <Folder className="w-4 h-4 text-muted-foreground" />
                  <span>{workspace.name}</span>
                  {workspace.name === 'Default' && (
                    <span className="text-xs text-muted-foreground">(Default)</span>
                  )}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {showCreateButton && (
          <Button
            variant="outline"
            size={size === 'sm' ? 'sm' : 'default'}
            onClick={() => setIsCreateDialogOpen(true)}
            disabled={isPending}
            className="flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">New</span>
          </Button>
        )}
      </div>

      <WorkspaceDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        mode="create"
        onSuccess={handleWorkspaceCreated}
      />
    </>
  )
}
