"use client";

import { useState } from "react";
import { Plus, FolderOpen } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Toolbar, ToolbarButton } from '@/components/ui/toolbar';
import { OpenDiagramDialog } from './OpenDiagramDialog';
import { cn } from '@/lib/utils';

interface DiagramEditorSidebarProps {
  onNewDiagram: () => void;
}

export function DiagramEditorSidebar({ onNewDiagram }: DiagramEditorSidebarProps) {
  const [openDiagramDialogOpen, setOpenDiagramDialogOpen] = useState(false);

  return (
    <>
      <div className="w-16 border-r border-border bg-background flex flex-col items-center shrink-0 py-4">
        <Toolbar orientation="vertical" aria-label="Diagram actions" className="flex-col gap-1">
          {/* Open Diagram Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <ToolbarButton
                onClick={() => setOpenDiagramDialogOpen(true)}
                aria-label="Open Diagram"
                className="h-10 w-10"
              >
                <FolderOpen className="h-5 w-5" />
              </ToolbarButton>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p className="font-medium">Open Diagram</p>
            </TooltipContent>
          </Tooltip>

          {/* New Diagram Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <ToolbarButton
                onClick={onNewDiagram}
                aria-label="New Diagram"
                className={cn(
                  "h-10 w-10",
                  "bg-gradient-to-r from-primary to-primary-600 hover:from-primary-600 hover:to-primary-700",
                  "text-primary-foreground shadow-sm hover:shadow-md",
                  "transition-all duration-200"
                )}
              >
                <Plus className="h-5 w-5" />
              </ToolbarButton>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p className="font-medium">New Diagram</p>
            </TooltipContent>
          </Tooltip>
        </Toolbar>
      </div>

      {/* Open Diagram Dialog */}
      <OpenDiagramDialog
        open={openDiagramDialogOpen}
        onOpenChange={setOpenDiagramDialogOpen}
      />
    </>
  );
}
