'use client'

import React, { useState, useTransition } from 'react'
import { Folder, Plus } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { WorkspaceDialog } from '@/components/dashboard/WorkspaceDialog'
import type { BasicWorkspace } from '@/types/dashboard'

interface WorkspaceSelectorProps {
  workspaces: BasicWorkspace[]
  currentWorkspace: BasicWorkspace | null
  onWorkspaceChange: (workspaceId: string) => void
  onWorkspaceCreated?: (workspace?: BasicWorkspace) => void
  className?: string
  size?: 'sm' | 'default'
  disabled?: boolean
}

export function WorkspaceSelector({
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  onWorkspaceCreated,
  className,
  size = 'default',
  disabled = false
}: WorkspaceSelectorProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleWorkspaceChange = (value: string) => {
    if (value === 'create-new') {
      setIsCreateDialogOpen(true)
    } else {
      startTransition(() => {
        onWorkspaceChange(value)
      })
    }
  }

  const handleWorkspaceCreated = (workspace?: BasicWorkspace) => {
    setIsCreateDialogOpen(false)
    
    if (workspace?.id) {
      // Only notify parent component - let it handle both cache update AND selection
      // This ensures proper sequencing without race conditions
      onWorkspaceCreated?.(workspace)
    }
  }

  // Debug logging for Select component
  React.useEffect(() => {
    console.log('RAJA: WorkspaceSelector - Current workspace changed:', currentWorkspace?.name)
    console.log('RAJA: WorkspaceSelector - Available workspaces:', workspaces.map(w => w.name))
    console.log('RAJA: WorkspaceSelector - Select value will be:', currentWorkspace?.id || 'empty')
  }, [currentWorkspace, workspaces])

  return (
    <>
      <div className={`flex items-center gap-2 ${className}`}>
        <Select
          value={currentWorkspace?.id || ''}
          onValueChange={handleWorkspaceChange}
          disabled={isPending || disabled}
        >
          <SelectTrigger id="workspace-select" size={size} className="min-w-[160px]">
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
            {!disabled && (
              <>
                <SelectSeparator />
                <SelectItem value="create-new">
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-muted-foreground" />
                    <span>New Workspace</span>
                  </div>
                </SelectItem>
              </>
            )}
          </SelectContent>
        </Select>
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
