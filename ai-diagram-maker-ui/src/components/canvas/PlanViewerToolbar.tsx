"use client";

import { Workflow, Pencil, Save, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface PlanViewerToolbarProps {
  planStatus: string;
  isEditing: boolean;
  isDirty: boolean;
  isSaving: boolean;
  hasPlanContent: boolean;
  isStreaming: boolean;
  isClarifyingQuestions: boolean;
  onStartEditing: () => void;
  onSaveEditing: () => void;
  onCancelEditing: () => void;
  onGenerate: () => void;
}

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  draft: { label: "Draft", variant: "secondary" },
  approved: { label: "Ready", variant: "default" },
  generating: { label: "Generating...", variant: "outline" },
  completed: { label: "Generated", variant: "default" },
};

export function PlanViewerToolbar({
  planStatus,
  isEditing,
  isDirty,
  isSaving,
  hasPlanContent,
  isStreaming,
  isClarifyingQuestions,
  onStartEditing,
  onSaveEditing,
  onCancelEditing,
  onGenerate,
}: PlanViewerToolbarProps) {
  const statusInfo = STATUS_LABELS[planStatus] || STATUS_LABELS.draft;

  return (
    <div className="bg-background border-b border-border p-2 lg:p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-sm lg:text-lg font-semibold text-foreground">
            Diagram Plan
          </h2>
          {hasPlanContent && (
            <Badge variant={statusInfo.variant} className="text-xs">
              {statusInfo.label}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isClarifyingQuestions && (
            <>
              {isEditing ? (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={onCancelEditing}
                        className="h-8"
                      >
                        <X className="w-3.5 h-3.5 mr-1.5" />
                        Cancel
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom"><p>Discard changes</p></TooltipContent>
                  </Tooltip>

                  <Button
                    variant={isDirty ? "default" : "ghost"}
                    size="sm"
                    onClick={onSaveEditing}
                    disabled={!isDirty || isSaving}
                    className="h-8"
                  >
                    {isSaving ? (
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5 mr-1.5" />
                    )}
                    Save
                  </Button>
                </>
              ) : (
                hasPlanContent && !isStreaming && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={onStartEditing}
                        className="h-8"
                      >
                        <Pencil className="w-3.5 h-3.5 mr-1.5" />
                        Edit
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom"><p>Edit plan directly</p></TooltipContent>
                  </Tooltip>
                )
              )}

              {hasPlanContent && !isEditing && !isStreaming && planStatus !== 'generating' && (
                <Button
                  size="sm"
                  onClick={onGenerate}
                  className="h-8 bg-primary hover:bg-primary/90"
                >
                  <Workflow className="w-3.5 h-3.5 mr-1.5" />
                  Generate Diagram
                </Button>
              )}

              {planStatus === 'generating' && (
                <Button size="sm" disabled className="h-8">
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Generating...
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
