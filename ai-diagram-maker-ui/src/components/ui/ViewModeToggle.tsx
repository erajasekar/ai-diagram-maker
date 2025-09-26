"use client";

import { Code } from "lucide-react";
import { type ViewMode } from '@/lib/diagram-types';
import { Button } from '@/components/ui/button';
import { ChatBubbleIcon } from './icons/ChatBubbleIcon';
import { cn } from '@/lib/utils';

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  className?: string;
}

export const ViewModeToggle = ({ viewMode, onViewModeChange, className }: ViewModeToggleProps) => {
  return (
    <div className={cn(
      "inline-flex items-center justify-center rounded-lg border border-border bg-card/50 backdrop-blur-sm p-1",
      className
    )}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onViewModeChange('chat')}
        className={cn(
          "h-8 px-3",
          viewMode === 'chat'
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
        )}
        aria-label="Chat view"
      >
        {/* Custom chat bubble icon */}
        <ChatBubbleIcon className="h-4 w-4" size={16} />
        
        {/* Text */}
        <span className="ml-1.5 text-xs font-medium">
          Chat
        </span>
      </Button>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onViewModeChange('code')}
        className={cn(
          "h-8 px-3",
          viewMode === 'code'
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
        )}
        aria-label="Code view"
      >
        {/* Code icon */}
        <Code className="h-4 w-4" />
        
        {/* Text */}
        <span className="ml-1.5 text-xs font-medium">
          Code
        </span>
      </Button>
    </div>
  );
};