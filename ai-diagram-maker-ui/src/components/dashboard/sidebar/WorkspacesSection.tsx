'use client'

import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
} from '@/components/ui/sidebar'
import { WorkspaceListItem } from './WorkspaceListItem'
import type { Workspace, WorkspaceSelection } from '@/types/dashboard'

interface WorkspacesSectionProps {
  workspaces: Workspace[]
  selectedWorkspace: WorkspaceSelection
  onSelectWorkspace: (workspaceId: string) => void
  onCreateWorkspace: () => void
  onEditWorkspace: (workspace: Workspace) => void
  onDeleteWorkspace: (workspace: Workspace) => void
}

export function WorkspacesSection({ 
  workspaces, 
  selectedWorkspace, 
  onSelectWorkspace,
  onCreateWorkspace,
  onEditWorkspace,
  onDeleteWorkspace
}: WorkspacesSectionProps) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>
        Workspaces
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto h-6 w-6 p-0"
          onClick={onCreateWorkspace}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {workspaces.map((workspace) => (
            <WorkspaceListItem
              key={workspace.id}
              workspace={workspace}
              isSelected={selectedWorkspace === workspace.id}
              onSelect={onSelectWorkspace}
              onEdit={onEditWorkspace}
              onDelete={onDeleteWorkspace}
            />
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
