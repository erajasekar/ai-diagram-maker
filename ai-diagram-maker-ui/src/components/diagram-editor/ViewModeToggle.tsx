"use client";

import { Code, MessageSquare } from "lucide-react";
import { type ViewMode } from '@/lib/diagram-types';
import { Button } from '@/components/ui/button';

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export function ViewModeToggle({ viewMode, onViewModeChange }: ViewModeToggleProps) {
  const isChat = viewMode === "chat";
  
  return (
    <Button
      variant="outline"
      className="w-full justify-start"
      onClick={() => onViewModeChange(isChat ? "code" : "chat")}
    >
      <div className="flex items-center gap-2">
        {isChat ? (
          <>
            <Code className="w-4 h-4 shrink-0" />
            <span>Code</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>Chat</span>
          </>
        )}
      </div>
    </Button>
  );
}
