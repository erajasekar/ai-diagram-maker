'use client'

import { Clock } from 'lucide-react'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar'
import type { WorkspaceSelection } from '@/types/dashboard'

interface QuickAccessSectionProps {
  recentCount: number
  selectedWorkspace: WorkspaceSelection
  onSelectWorkspace: (workspace: WorkspaceSelection) => void
}

export function QuickAccessSection({ 
  recentCount, 
  selectedWorkspace, 
  onSelectWorkspace 
}: QuickAccessSectionProps) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Quick Access</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              isActive={selectedWorkspace === 'recent'}
              onClick={() => onSelectWorkspace('recent')}
            >
              <Clock className="w-4 h-4" />
              <span>Recent</span>
              <span className="ml-auto text-xs text-muted-foreground">
                {recentCount}
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
