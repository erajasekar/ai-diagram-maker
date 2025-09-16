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
import { Label } from '@/components/ui/label'
import { WorkspaceDialog } from '@/components/dashboard/WorkspaceDialog'
import type { Workspace } from '@prisma/client'

interface WorkspaceSelectorProps {
  workspaces: Workspace[]
  currentWorkspace: Workspace | null
  onWorkspaceChange: (workspaceId: string) => void
  onWorkspaceCreated?: () => void
  className?: string
  size?: 'sm' | 'default'
}

export function WorkspaceSelector({
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  onWorkspaceCreated,
  className,
  size = 'default'
}: WorkspaceSelectorProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const handleWorkspaceChange = (value: string) => {
    console.log('🔥 RAJA WorkspaceSelector.handleWorkspaceChange - value:', value)
    if (value === 'create-new') {
      setIsCreateDialogOpen(true)
    } else {
      startTransition(() => {
        console.log('🔥 RAJA WorkspaceSelector.handleWorkspaceChange - calling onWorkspaceChange with:', value)
        onWorkspaceChange(value)
      })
    }
  }

  const handleWorkspaceCreated = () => {
    onWorkspaceCreated?.()
    setIsCreateDialogOpen(false)
  }

  return (
    <>
      <div className={`flex items-center gap-2 ${className}`}>
        <Label htmlFor="workspace-select" className="text-sm font-medium text-gray-700">
          Workspace:
        </Label>
        <Select
          value={currentWorkspace?.id || ''}
          onValueChange={handleWorkspaceChange}
          disabled={isPending}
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
            <SelectSeparator />
            <SelectItem value="create-new">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-muted-foreground" />
                <span>New Workspace</span>
              </div>
            </SelectItem>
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
