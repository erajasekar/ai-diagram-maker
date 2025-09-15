'use client'

import { FolderOpen, MoreHorizontal, Edit2, Trash2 } from 'lucide-react'
import {
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuAction,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Workspace, WorkspaceSelection } from '@/types/dashboard'

interface WorkspaceListItemProps {
  workspace: Workspace
  isSelected: boolean
  onSelect: (workspaceId: string) => void
  onEdit: (workspace: Workspace) => void
  onDelete: (workspace: Workspace) => void
}

export function WorkspaceListItem({ 
  workspace, 
  isSelected, 
  onSelect, 
  onEdit, 
  onDelete 
}: WorkspaceListItemProps) {
  const canDelete = workspace.name !== 'Default'

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isSelected}
        onClick={() => onSelect(workspace.id)}
      >
        <FolderOpen className="w-4 h-4" />
        <span className="truncate">{workspace.name}</span>
        <span className="ml-auto text-xs text-muted-foreground">
          {workspace.diagramCount}
        </span>
      </SidebarMenuButton>
      
      <SidebarMenuAction showOnHover>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-6 w-6 p-0 cursor-pointer">
              <MoreHorizontal className="w-4 h-4" />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(workspace)}>
              <Edit2 className="w-4 h-4 mr-2" />
              Rename
            </DropdownMenuItem>
            {canDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => onDelete(workspace)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuAction>
    </SidebarMenuItem>
  )
}
