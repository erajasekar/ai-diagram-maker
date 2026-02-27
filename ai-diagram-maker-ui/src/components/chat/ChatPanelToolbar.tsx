"use client";

import { BookOpen, Copy, Save, MessageSquare, Code } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { InlineEditableTitle } from "@/components/ui/inline-editable-title";
import type { ViewMode } from "@/lib/diagram-types";

interface ChatPanelToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  // Title (shown in chat mode left side)
  workspaceName?: string;
  diagramTitle: string;
  onTitleUpdate: (newTitle: string) => Promise<void>;
  canEditTitle: boolean;
  // Code-mode actions (shown in code mode left side)
  hasUnsavedChanges?: boolean;
  isSaving?: boolean;
  copySuccess?: boolean;
  onSave?: () => void;
  onCopy?: () => void;
}

const TOGGLE_CONTAINER_CLASSES =
  "flex items-center gap-0.5 bg-muted/50 rounded-lg p-0.5 border border-border";
const INACTIVE_BUTTON_CLASSES =
  "text-muted-foreground hover:text-foreground hover:bg-background/50";

export function ChatPanelToolbar({
  viewMode,
  onViewModeChange,
  workspaceName,
  diagramTitle,
  onTitleUpdate,
  canEditTitle,
  hasUnsavedChanges = false,
  isSaving = false,
  copySuccess = false,
  onSave,
  onCopy,
}: ChatPanelToolbarProps) {
  const isChat = viewMode === "chat";
  const isCode = viewMode === "code";

  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-background shrink-0 gap-2 min-w-0">
      {/* Left: title breadcrumb (chat) or action icons (code) */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        {isChat ? (
          <div className="flex items-center gap-2 min-w-0">
            {workspaceName && (
              <>
                <span className="text-sm text-muted-foreground shrink-0">{workspaceName}</span>
                <span className="text-sm text-muted-foreground shrink-0">›</span>
              </>
            )}
            <InlineEditableTitle
              value={diagramTitle}
              onSave={onTitleUpdate}
              placeholder="New Diagram"
              disabled={!canEditTitle}
            />
          </div>
        ) : (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  asChild
                >
                  <a
                    href="https://d2lang.com/tour/hello-world/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>D2 Language Reference</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={hasUnsavedChanges && !isSaving ? "default" : "ghost"}
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={onSave}
                  disabled={!hasUnsavedChanges || isSaving}
                >
                  <Save className="w-3.5 h-3.5 pointer-events-none" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>{isSaving ? "Compiling..." : hasUnsavedChanges ? "Save & Compile" : "No changes to save"}</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={onCopy}
                >
                  <Copy
                    className={`w-3.5 h-3.5 ${copySuccess ? "text-green-600" : ""}`}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Copy D2 Code</p>
              </TooltipContent>
            </Tooltip>
          </>
        )}
      </div>

      {/* Right: Chat / Code segmented toggle (icon-only) */}
      <div className={TOGGLE_CONTAINER_CLASSES}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={() => onViewModeChange("chat")}
              variant={isChat ? "default" : "ghost"}
              size="sm"
              className={`h-7 w-7 p-0 transition-all ${isChat ? "" : INACTIVE_BUTTON_CLASSES}`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Chat</p>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={() => onViewModeChange("code")}
              variant={isCode ? "default" : "ghost"}
              size="sm"
              className={`h-7 w-7 p-0 transition-all ${isCode ? "" : INACTIVE_BUTTON_CLASSES}`}
            >
              <Code className="w-3.5 h-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Code</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
