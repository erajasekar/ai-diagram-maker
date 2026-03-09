'use client'

import { Sidebar, SidebarContent } from '@/components/ui/sidebar'
import { QuickAccessSection } from './QuickAccessSection'
import { WorkspacesSection } from './WorkspacesSection'
import { UtilitiesSection } from './UtilitiesSection'
import { SettingsSection } from './SettingsSection'
import type { Workspace, WorkspaceSelection } from '@/types/dashboard'

interface DashboardSidebarProps {
  workspaces: Workspace[]
  recentCount: number
  selectedWorkspace: WorkspaceSelection
  onSelectWorkspace: (workspace: WorkspaceSelection) => void
  onCreateWorkspace: () => void
  onEditWorkspace: (workspace: Workspace) => void
  onDeleteWorkspace: (workspace: Workspace) => void
}

export function DashboardSidebar({ 
  workspaces,
  recentCount,
  selectedWorkspace, 
  onSelectWorkspace,
  onCreateWorkspace,
  onEditWorkspace,
  onDeleteWorkspace
}: DashboardSidebarProps) {
  return (
    <Sidebar>
      <SidebarContent className="pt-6">
        <QuickAccessSection
          recentCount={recentCount}
          selectedWorkspace={selectedWorkspace}
          onSelectWorkspace={onSelectWorkspace}
        />

        <WorkspacesSection
          workspaces={workspaces}
          selectedWorkspace={selectedWorkspace}
          onSelectWorkspace={onSelectWorkspace}
          onCreateWorkspace={onCreateWorkspace}
          onEditWorkspace={onEditWorkspace}
          onDeleteWorkspace={onDeleteWorkspace}
        />

        <UtilitiesSection />
        <SettingsSection />
      </SidebarContent>
    </Sidebar>
  )
}
