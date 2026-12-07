'use client'

import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { DashboardSidebar } from './sidebar/DashboardSidebar'
import { DashboardHeader } from './header/DashboardHeader'
import { DashboardMainSection } from './main/DashboardMainSection'
import { WorkspaceDialog } from './WorkspaceDialog'
import { DiagramDialog } from './DiagramDialog'
import { DeleteConfirmDialog } from './DeleteConfirmDialog'

// Custom hooks
import { useDashboardState } from '@/hooks/useDashboardState'
import { useDashboardDialogs } from '@/hooks/useDashboardDialogs'
import { useDashboardActions } from '@/hooks/useDashboardActions'

import type { DashboardContentProps, Workspace, Diagram } from '@/types/dashboard'

export function DashboardContent({ initialData }: DashboardContentProps) {
  // State management hooks
  const {
    selectedWorkspace,
    searchTerm,
    filteredDiagrams,
    setSelectedWorkspace,
    handleSearch,
    getSectionTitle
  } = useDashboardState(initialData)

  const {
    workspaceDialog,
    diagramDialog,
    deleteDialog,
    openCreateWorkspace,
    openEditWorkspace,
    openRenameDiagram,
    openMoveDiagram,
    openDeleteDiagram,
    openDeleteWorkspace,
    closeDiagramDialog,
    closeDeleteDialog,
    setWorkspaceDialog
  } = useDashboardDialogs()

  const {
    handleDeleteDiagram,
    handleDeleteWorkspace,
    handleMoveDiagram,
    handleRenameDiagram,
    handleWorkspaceSuccess
  } = useDashboardActions(selectedWorkspace, setSelectedWorkspace)

  // Dialog handlers
  const handleDeleteConfirm = () => {
    if (deleteDialog.type === 'diagram' && deleteDialog.item) {
      handleDeleteDiagram(deleteDialog.item as Diagram)
    } else if (deleteDialog.type === 'workspace' && deleteDialog.item) {
      handleDeleteWorkspace(deleteDialog.item as Workspace)
    }
    closeDeleteDialog()
  }

  const isSearchResult = Boolean(searchTerm)

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full pt-8 [&_[data-slot=sidebar-container]]:top-[calc(3rem+var(--sunset-banner-height,0px))] [&_[data-slot=sidebar-container]]:h-[calc(100vh-3rem-var(--sunset-banner-height,0px))]">
        <DashboardSidebar
          workspaces={initialData.workspaces}
          recentCount={initialData.recentDiagrams.length}
          selectedWorkspace={selectedWorkspace}
          onSelectWorkspace={setSelectedWorkspace}
          onCreateWorkspace={openCreateWorkspace}
          onEditWorkspace={openEditWorkspace}
          onDeleteWorkspace={openDeleteWorkspace}
        />

        <SidebarInset>
          <DashboardHeader
            searchTerm={searchTerm}
            onSearch={handleSearch}
          />

          <DashboardMainSection
            title={getSectionTitle()}
            diagrams={filteredDiagrams}
            isSearchResult={isSearchResult}
            searchTerm={searchTerm}
            onRenameDiagram={openRenameDiagram}
            onMoveDiagram={openMoveDiagram}
            onDeleteDiagram={openDeleteDiagram}
          />
        </SidebarInset>
      </div>

      {/* Dialogs */}
      <WorkspaceDialog
        open={workspaceDialog.open}
        onOpenChange={(open) => setWorkspaceDialog(prev => ({ ...prev, open }))}
        mode={workspaceDialog.mode}
        workspace={workspaceDialog.workspace}
        onSuccess={handleWorkspaceSuccess}
      />
      
      <DiagramDialog
        open={diagramDialog.open}
        mode={diagramDialog.mode}
        diagram={diagramDialog.diagram}
        workspaces={initialData.workspaces}
        onClose={closeDiagramDialog}
        onRename={handleRenameDiagram}
        onMove={handleMoveDiagram}
      />
      
      <DeleteConfirmDialog
        open={deleteDialog.open}
        type={deleteDialog.type}
        item={deleteDialog.item}
        onClose={closeDeleteDialog}
        onConfirm={handleDeleteConfirm}
      />
    </SidebarProvider>
  )
}
