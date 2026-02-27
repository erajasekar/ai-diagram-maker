"use client";

import { useState } from "react";
import { Plus, Folder, Lock, FolderOpen } from "lucide-react";
import type { BasicWorkspace } from '@/types/dashboard';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { OpenDiagramDialog } from './OpenDiagramDialog';

interface DiagramEditorSidebarProps {
  // Workspace props
  workspaces: BasicWorkspace[];
  currentWorkspace: BasicWorkspace | null;
  onWorkspaceChange: (workspaceId: string) => void;
  isWorkspaceLoading: boolean;
  isNewDiagram: boolean;

  // New diagram action
  onNewDiagram: () => void;
}

export function DiagramEditorSidebar({
  workspaces,
  currentWorkspace,
  onWorkspaceChange,
  isWorkspaceLoading,
  isNewDiagram,
  onNewDiagram,
}: DiagramEditorSidebarProps) {
  const [openDiagramDialogOpen, setOpenDiagramDialogOpen] = useState(false);

  return (
    <>
      <div className="w-16 border-r border-border bg-background flex flex-col items-center shrink-0 py-4 gap-3">
        {/* Workspace Selector - Dropdown */}
        {!isWorkspaceLoading && (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10"
                    disabled={!isNewDiagram}
                  >
                    {isNewDiagram ? (
                      <Folder className="h-5 w-5" />
                    ) : (
                      <Lock className="h-5 w-5 text-muted-foreground" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p className="font-medium">
                  {isNewDiagram
                    ? currentWorkspace?.name || 'Select Workspace'
                    : 'Workspace locked for existing diagram'}
                </p>
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="start" side="right" className="w-64">
              <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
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
        )}

        {/* Open Diagram Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={() => setOpenDiagramDialogOpen(true)}
              variant="ghost"
              size="icon"
              className="h-10 w-10"
            >
              <FolderOpen className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p className="font-medium">Open Diagram</p>
          </TooltipContent>
        </Tooltip>

        {/* New Diagram Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={onNewDiagram}
              size="icon"
              className="h-10 w-10 bg-gradient-to-r from-primary to-primary-600 hover:from-primary-600 hover:to-primary-700 text-primary-foreground shadow-sm transition-all duration-200 hover:shadow-md"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p className="font-medium">New Diagram</p>
          </TooltipContent>
        </Tooltip>

      </div>

      {/* Open Diagram Dialog */}
      <OpenDiagramDialog
        open={openDiagramDialogOpen}
        onOpenChange={setOpenDiagramDialogOpen}
      />
    </>
  );
}
