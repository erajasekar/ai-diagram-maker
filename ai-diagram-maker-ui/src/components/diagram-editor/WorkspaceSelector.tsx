'use client'

import React, { useState } from 'react'
import { Folder, ChevronDown, Lock } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { WorkspaceDialog } from '@/components/dashboard/WorkspaceDialog'
import type { BasicWorkspace } from '@/types/dashboard'

interface WorkspaceSelectorProps {
  workspaces: BasicWorkspace[]
  currentWorkspace: BasicWorkspace | null
  onWorkspaceChange: (workspaceId: string) => void
  onWorkspaceCreated?: (workspace?: BasicWorkspace) => void
  disabled?: boolean
}

export function WorkspaceSelector({
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  onWorkspaceCreated,
  disabled = false
}: WorkspaceSelectorProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)

  const handleWorkspaceCreated = (workspace?: BasicWorkspace) => {
    setIsCreateDialogOpen(false)
    
    if (workspace?.id) {
      onWorkspaceCreated?.(workspace)
    }
  }

  const workspaceName = currentWorkspace?.name || 'Select workspace'
  const isLocked = disabled

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="w-full">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    disabled={isLocked}
                  >
                    <div className="flex items-center gap-2 w-full min-w-0">
                      {isLocked ? (
                        <Lock className="w-4 h-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <Folder className="w-4 h-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className="truncate flex-1 min-w-0 text-left">
                        {workspaceName}
                      </span>
                      <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />
                    </div>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent 
                  align="start" 
                  className="w-[320px]"
                >
                  <DropdownMenuLabel>Switch Workspace</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup
                    value={currentWorkspace?.id || ''}
                    onValueChange={onWorkspaceChange}
                  >
                    {workspaces.map((workspace) => (
                      <DropdownMenuRadioItem 
                        key={workspace.id} 
                        value={workspace.id}
                        className="cursor-pointer"
                      >
                        <div className="flex items-center gap-2 w-full">
                          <Folder className="w-4 h-4 shrink-0 text-muted-foreground" />
                          <span className="flex-1">{workspace.name}</span>
                        </div>
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </TooltipTrigger>
          {!isLocked && workspaceName.length > 20 && (
            <TooltipContent side="right">
              <p>{workspaceName}</p>
            </TooltipContent>
          )}
          {isLocked && (
            <TooltipContent side="right">
              <p>Workspace is locked for existing diagrams</p>
            </TooltipContent>
          )}
        </Tooltip>
      </TooltipProvider>

      <WorkspaceDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        mode="create"
        onSuccess={handleWorkspaceCreated}
      />
    </>
  )
}
