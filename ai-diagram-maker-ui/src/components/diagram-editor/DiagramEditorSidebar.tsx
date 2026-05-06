"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Plus, FolderOpen, RotateCcw, Settings, Gem } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Toolbar, ToolbarButton, ToolbarLink, ToolbarSeparator } from '@/components/ui/toolbar';
import { OpenDiagramDialog } from './OpenDiagramDialog';
import { cn } from '@/lib/utils';
import type { ViewMode } from '@/lib/diagram-types';

interface DiagramEditorSidebarProps {
  onNewDiagram: () => void;
  viewMode: ViewMode;
  onClearChat: () => void;
  canConvertMermaid?: boolean;
  isConvertMermaidLocked?: boolean;
  isConvertingMermaid?: boolean;
  onConvertMermaid?: () => void | Promise<void>;
  onConvertMermaidLockedClick?: () => void;
}

export function DiagramEditorSidebar({
  onNewDiagram,
  viewMode,
  onClearChat,
  canConvertMermaid = false,
  isConvertMermaidLocked = false,
  isConvertingMermaid = false,
  onConvertMermaid,
  onConvertMermaidLockedClick,
}: DiagramEditorSidebarProps) {
  const [openDiagramDialogOpen, setOpenDiagramDialogOpen] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);

  useEffect(() => {
    const root = document.documentElement;

    const compute = () => setIsDarkTheme(root.classList.contains('dark'));
    compute();

    const observer = new MutationObserver(compute);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const mermaidIconSrc = isDarkTheme ? '/mermaid-icon-dark.png' : '/mermaid-icon-white.png';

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

          {/* Convert to Mermaid (chat response) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <ToolbarButton
                id="onboarding-sidebar-convert-mermaid"
                onClick={() => {
                  if (isConvertMermaidLocked) {
                    onConvertMermaidLockedClick?.();
                    return;
                  }
                  void onConvertMermaid?.();
                }}
                aria-label="Convert to Mermaid"
                className={cn(
                  "h-10 w-10 relative",
                  (!canConvertMermaid || isConvertingMermaid) && "opacity-50 cursor-not-allowed",
                  isConvertMermaidLocked && "opacity-45"
                )}
                disabled={!canConvertMermaid || isConvertingMermaid}
              >
                <Image
                  src={mermaidIconSrc}
                  alt="Mermaid"
                  width={20}
                  height={20}
                  className="h-5 w-5"
                />
                {isConvertMermaidLocked && (
                  <Gem className="text-primary absolute top-0 right-0" fill="currentColor" style={{ width: 12, height: 12 }} />
                )}
              </ToolbarButton>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p className="font-medium">
                {isConvertMermaidLocked
                  ? 'Convert to Mermaid'
                  : isConvertingMermaid
                    ? 'Converting…'
                    : 'Convert to Mermaid'}
              </p>
            </TooltipContent>
          </Tooltip>

          {/* Clear Chat History — only in chat mode */}
          {viewMode === 'chat' && (
            <>
              <ToolbarSeparator className="w-6 h-px my-1" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToolbarButton
                    onClick={onClearChat}
                    aria-label="Clear Chat History"
                    className="h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </ToolbarButton>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p className="font-medium">Clear Chat History</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <ToolbarLink asChild>
                    <Link
                      href="/settings"
                      aria-label="Settings"
                      className={cn(
                        "h-10 w-10 text-muted-foreground hover:text-accent-foreground hover:bg-accent",
                        "inline-flex items-center justify-center rounded-md"
                      )}
                    >
                      <Settings className="h-4 w-4" />
                    </Link>
                  </ToolbarLink>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p className="font-medium">Settings</p>
                </TooltipContent>
              </Tooltip>
            </>
          )}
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
