"use client";

import { BookOpen, Copy, Save, MessageSquare, Code, Folder, ChevronDown, ClipboardList, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InlineEditableTitle } from "@/components/ui/inline-editable-title";
import type { ViewMode, InteractionMode } from "@/lib/diagram-types";
import type { BasicWorkspace } from "@/types/dashboard";

interface ChatPanelToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  // Title (shown in chat mode left side)
  workspaceName?: string;
  workspaces?: BasicWorkspace[];
  onWorkspaceChange?: (workspaceId: string) => void;
  currentWorkspaceId?: string;
  isNewDiagram?: boolean;
  diagramTitle: string;
  onTitleUpdate: (newTitle: string) => Promise<void>;
  canEditTitle: boolean;
  // Code-mode actions (shown in code mode left side)
  hasUnsavedChanges?: boolean;
  isSaving?: boolean;
  copySuccess?: boolean;
  onSave?: () => void;
  onCopy?: () => void;
  // Plan/Generate mode toggle
  interactionMode?: InteractionMode;
  onInteractionModeChange?: (mode: InteractionMode) => void;
}

const TOGGLE_CONTAINER_CLASSES =
  "flex items-center gap-0.5 bg-muted/50 rounded-lg p-0.5 border border-border";
const INACTIVE_BUTTON_CLASSES =
  "text-muted-foreground hover:text-foreground hover:bg-background/50";

export function ChatPanelToolbar({
  viewMode,
  onViewModeChange,
  workspaceName,
  workspaces,
  onWorkspaceChange,
  currentWorkspaceId,
  isNewDiagram = false,
  diagramTitle,
  onTitleUpdate,
  canEditTitle,
  hasUnsavedChanges = false,
  isSaving = false,
  copySuccess = false,
  onSave,
  onCopy,
  interactionMode = 'generate',
  onInteractionModeChange,
}: ChatPanelToolbarProps) {
  const isChat = viewMode === "chat";
  const isCode = viewMode === "code";

  const canSelectWorkspace = isNewDiagram && !!workspaces?.length && !!onWorkspaceChange;

  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-background shrink-0 gap-2 min-w-0">
      {/* Left: title breadcrumb (chat) or action icons (code) */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        {isChat ? (
          <div className="flex items-center gap-2 min-w-0">
            {workspaceName && (
              <>
                {canSelectWorkspace ? (
                  <DropdownMenu>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <DropdownMenuTrigger asChild>
                          <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground rounded px-1 py-0.5 hover:bg-accent/50 transition-colors shrink-0 group">
                            <Folder className="w-3.5 h-3.5 shrink-0" />
                            <span className="max-w-[120px] truncate">{workspaceName}</span>
                            <ChevronDown className="w-3 h-3 shrink-0 opacity-60 group-hover:opacity-100 transition-opacity" />
                          </button>
                        </DropdownMenuTrigger>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        <p>Change workspace</p>
                      </TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent align="start" className="w-56">
                      <DropdownMenuLabel>Switch Workspace</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuRadioGroup
                        value={currentWorkspaceId || ''}
                        onValueChange={onWorkspaceChange}
                      >
                        {workspaces!.map((workspace) => (
                          <DropdownMenuRadioItem
                            key={workspace.id}
                            value={workspace.id}
                            className="cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <Folder className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                              <span className="truncate">{workspace.name}</span>
                            </div>
                          </DropdownMenuRadioItem>
                        ))}
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <span className="text-sm text-muted-foreground shrink-0">{workspaceName}</span>
                )}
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

      <div className="flex items-center gap-2">
        {/* Plan / Generate mode toggle */}
        {onInteractionModeChange && (
          <div className={TOGGLE_CONTAINER_CLASSES}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={() => onInteractionModeChange("plan")}
                  variant={interactionMode === "plan" ? "default" : "ghost"}
                  size="sm"
                  className={`h-7 px-2 gap-1 text-xs transition-all ${interactionMode === "plan" ? "" : INACTIVE_BUTTON_CLASSES}`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Plan</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Plan mode (review before generating)</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  onClick={() => onInteractionModeChange("generate")}
                  variant={interactionMode === "generate" ? "default" : "ghost"}
                  size="sm"
                  className={`h-7 px-2 gap-1 text-xs transition-all ${interactionMode === "generate" ? "" : INACTIVE_BUTTON_CLASSES}`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Generate</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Generate mode (create diagram directly)</p>
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Chat / Code segmented toggle (icon-only) */}
        <div id="onboarding-chat-code-toggle" className={TOGGLE_CONTAINER_CLASSES}>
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
    </div>
  );
}
