"use client";

import { MessageSquare, Code } from "lucide-react";
import { type ViewMode } from '@/lib/diagram-types';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export const ViewModeToggle = ({ viewMode, onViewModeChange }: ViewModeToggleProps) => {
  return (
    <ToggleGroup 
      type="single" 
      value={viewMode} 
      onValueChange={(value) => value && onViewModeChange(value as ViewMode)}
      variant="outline"
      size="sm"
    >
      <ToggleGroupItem value="chat" aria-label="Chat view">
        <MessageSquare className="h-4 w-4" />
        <span className="ml-1 text-xs">Chat</span>
      </ToggleGroupItem>
      <ToggleGroupItem value="code" aria-label="Code view">
        <Code className="h-4 w-4" />
        <span className="ml-1 text-xs">Code</span>
      </ToggleGroupItem>
    </ToggleGroup>
  );
};
