"use client";

import { Streamdown } from "streamdown";
import { chatMessageComponents } from "@/lib/streamdown-components";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ClipboardList, Settings2, LayoutTemplate } from "lucide-react";
import { parsePlanSections } from "@/lib/plan-utils";

interface PlanViewerProps {
  planContent: string;
  editablePlanContent: string;
  streamingPlanContent: string;
  isStreaming: boolean;
  isEditing: boolean;
  onContentChange: (content: string) => void;
}

/** Format a raw diagram type value (e.g. "system_architecture") into a readable label. */
function formatDiagramTypeLabel(value: string): string {
  return value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Remove "Structure Preview" label + code fence from content before rendering — shown in dedicated callout. */
function stripStructurePreview(text: string): string {
  return text
    // Strip "**Structure Preview**:" label together with its code fence block
    .replace(/\*\*?Structure Preview\*\*?:?\s*\n+```[\s\S]*?```/gi, '')
    // Strip any remaining orphan code fences
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function PlanViewer({
  planContent,
  editablePlanContent,
  streamingPlanContent,
  isStreaming,
  isEditing,
  onContentChange,
}: PlanViewerProps) {
  const displayContent = isStreaming
    ? streamingPlanContent
    : isEditing
      ? editablePlanContent
      : planContent;

  if (!displayContent && !isStreaming) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <div className="text-center max-w-md px-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <ClipboardList className="w-8 h-8 text-primary" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Plan Your Diagram
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Describe what you want to diagram in the chat. A structured plan will appear here for you to review and edit before generating.
          </p>
        </div>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="flex-1 overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
        <Textarea
          value={editablePlanContent}
          onChange={(e) => onContentChange(e.target.value)}
          className="w-full h-full resize-none border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0 bg-background font-mono text-sm leading-relaxed p-6"
          placeholder="Edit your plan here..."
        />
      </div>
    );
  }

  // While streaming, render the raw markdown as-is (sections may be incomplete)
  if (isStreaming) {
    return (
      <div className="flex-1 overflow-auto bg-background" style={{ height: 'calc(100% - 2rem)' }}>
        <div className="max-w-3xl mx-auto p-6 lg:p-8">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <Streamdown parseIncompleteMarkdown={true} components={chatMessageComponents}>
              {displayContent}
            </Streamdown>
          </div>
        </div>
      </div>
    );
  }

  // View mode: parse synthesized sections for structured rendering
  const { diagramType, content, systemInstructions, structurePreview } = parsePlanSections(displayContent);
  const isSynthesizedFormat = content !== null;

  if (!isSynthesizedFormat) {
    // Legacy plan format — render as plain markdown
    return (
      <div className="flex-1 overflow-auto bg-background" style={{ height: 'calc(100% - 2rem)' }}>
        <div className="max-w-3xl mx-auto p-6 lg:p-8">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <Streamdown parseIncompleteMarkdown={false} components={chatMessageComponents}>
              {displayContent}
            </Streamdown>
          </div>
        </div>
      </div>
    );
  }

  // Synthesized three-section format
  return (
    <div className="flex-1 overflow-auto bg-background" style={{ height: 'calc(100% - 2rem)' }}>
      <div className="max-w-3xl mx-auto p-6 lg:p-8 space-y-5">

        {/* Diagram Type badge */}
        {diagramType && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Diagram Type
            </span>
            <Badge variant="secondary" className="text-xs font-medium">
              {formatDiagramTypeLabel(diagramType)}
            </Badge>
          </div>
        )}

        {/* Structure Preview — shown prominently at top so user can verify layout at a glance */}
        {structurePreview && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
            <div className="flex items-center gap-1.5 mb-2">
              <LayoutTemplate className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                Structure Preview
              </span>
            </div>
            <pre className="text-xs font-mono text-foreground/80 leading-relaxed overflow-x-auto whitespace-pre">
              {structurePreview}
            </pre>
          </div>
        )}

        {/* Content — strip Structure Preview label + code fence since it's rendered in the callout above */}
        {content && (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <Streamdown parseIncompleteMarkdown={false} components={chatMessageComponents}>
              {stripStructurePreview(content)}
            </Streamdown>
          </div>
        )}

        {/* Diagramming Instructions — styled callout */}
        {systemInstructions && (
          <div className="rounded-lg border border-border bg-muted/40 px-4 py-3">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Settings2 className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Diagramming Instructions
              </span>
            </div>
            <div className="prose prose-sm dark:prose-invert max-w-none [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_strong]:text-muted-foreground">
              <Streamdown parseIncompleteMarkdown={false} components={chatMessageComponents}>
                {systemInstructions}
              </Streamdown>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
