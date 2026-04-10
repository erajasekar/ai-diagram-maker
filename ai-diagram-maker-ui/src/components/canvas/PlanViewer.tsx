"use client";

import { Streamdown } from "streamdown";
import { chatMessageComponents } from "@/lib/streamdown-components";
import { Textarea } from "@/components/ui/textarea";
import { ClipboardList } from "lucide-react";

interface PlanViewerProps {
  planContent: string;
  editablePlanContent: string;
  streamingPlanContent: string;
  isStreaming: boolean;
  isEditing: boolean;
  onContentChange: (content: string) => void;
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

  return (
    <div className="flex-1 overflow-auto bg-background" style={{ height: 'calc(100% - 2rem)' }}>
      <div className="max-w-3xl mx-auto p-6 lg:p-8">
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <Streamdown
            parseIncompleteMarkdown={true}
            components={chatMessageComponents}
          >
            {displayContent}
          </Streamdown>
        </div>
      </div>
    </div>
  );
}
