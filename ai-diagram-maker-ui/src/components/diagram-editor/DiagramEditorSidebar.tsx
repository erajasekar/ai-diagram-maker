"use client";

import { type ViewMode } from '@/lib/diagram-types';
import type { BasicWorkspace } from '@/types/dashboard';
import { WorkspaceSelector } from './WorkspaceSelector';
import { ViewModeToggle } from './ViewModeToggle';
import { NewDiagramButton } from './NewDiagramButton';

interface DiagramEditorSidebarProps {
  // Workspace props
  workspaces: BasicWorkspace[];
  currentWorkspace: BasicWorkspace | null;
  onWorkspaceChange: (workspaceId: string) => void;
  onWorkspaceCreated: (workspace?: BasicWorkspace) => void;
  isWorkspaceLoading: boolean;
  isNewDiagram: boolean;
  
  // View mode props
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  
  // New diagram action
  onNewDiagram: () => void;
}

export function DiagramEditorSidebar({
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  onWorkspaceCreated,
  isWorkspaceLoading,
  isNewDiagram,
  viewMode,
  onViewModeChange,
  onNewDiagram
}: DiagramEditorSidebarProps) {
  return (
    <div className="w-[280px] border-r border-border bg-sidebar flex flex-col shrink-0">
      <div className="p-4 space-y-6">
        {/* Workspace Section */}
        {!isWorkspaceLoading && (
          <div className="space-y-2">
            <label className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
              Workspace
            </label>
            <WorkspaceSelector
              workspaces={workspaces}
              currentWorkspace={currentWorkspace}
              onWorkspaceChange={onWorkspaceChange}
              onWorkspaceCreated={onWorkspaceCreated}
              disabled={!isNewDiagram}
            />
          </div>
        )}

        {/* New Diagram Button */}
        <NewDiagramButton onClick={onNewDiagram} />

        {/* View Mode Toggle - Single button showing opposite mode */}
        <ViewModeToggle 
          viewMode={viewMode} 
          onViewModeChange={onViewModeChange} 
        />
      </div>
    </div>
  );
}
