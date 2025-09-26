"use client";

import { FilePlus, MessageSquare, Code, Sparkles } from "lucide-react";
import { type ViewMode } from '@/lib/diagram-types';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { WorkspaceSelector } from '@/components/workspace/WorkspaceSelector';
import type { BasicWorkspace } from '@/types/dashboard';

interface ChatHeaderProps {
  // Workspace props
  workspaces: BasicWorkspace[];
  currentWorkspace: BasicWorkspace | null;
  onWorkspaceChange: (workspaceId: string) => void;
  onWorkspaceCreated: (workspace: BasicWorkspace) => void;
  isWorkspaceLoading: boolean;
  isNewDiagram: boolean;
  
  // View mode props
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  
  // New diagram action
  onNewDiagram: () => void;
}

export const ChatHeader = ({
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  onWorkspaceCreated,
  isWorkspaceLoading,
  isNewDiagram,
  viewMode,
  onViewModeChange,
  onNewDiagram
}: ChatHeaderProps) => {
  return (
    <div className="bg-sidebar/60 backdrop-blur-sm border-b border-sidebar-border p-3 flex items-center justify-between">
      {/* Left: Workspace Selector */}
      <div className="flex-1">
        {!isWorkspaceLoading && (
          <WorkspaceSelector
            workspaces={workspaces}
            currentWorkspace={currentWorkspace}
            onWorkspaceChange={onWorkspaceChange}
            onWorkspaceCreated={onWorkspaceCreated}
            size="sm"
            className="max-w-xs"
            disabled={!isNewDiagram}
          />
        )}
      </div>

      {/* Center: View Mode Toggle */}
      <ToggleGroup 
        type="single" 
        value={viewMode} 
        onValueChange={(value) => value && onViewModeChange(value as ViewMode)}
        variant="outline"
        size="sm"
        className="bg-card/50 border-border"
      >
        <ToggleGroupItem 
          value="chat" 
          aria-label="Chat view"
          className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <MessageSquare className="h-4 w-4" />
          <span className="ml-1.5 text-xs font-medium">Chat</span>
        </ToggleGroupItem>
        <ToggleGroupItem 
          value="code" 
          aria-label="Code view"
          className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <Code className="h-4 w-4" />
          <span className="ml-1.5 text-xs font-medium">Code</span>
        </ToggleGroupItem>
      </ToggleGroup>

      {/* Right: New Diagram Button */}
      <div className="flex-1 flex justify-end">
        <Button
          onClick={onNewDiagram}
          variant="default"
          size="sm"
          className="bg-gradient-to-r from-primary to-primary-600 hover:from-primary-600 hover:to-primary-700 text-primary-foreground border-0 shadow-sm transition-all duration-200 hover:shadow-md hover:scale-105"
          title="Create new diagram"
        >
          <Sparkles className="w-4 h-4 mr-1.5" />
          <span className="font-medium">New</span>
        </Button>
      </div>
    </div>
  );
};
