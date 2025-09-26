"use client";

import { MessagesSquare, Code, Zap } from "lucide-react";
import { type ViewMode } from '@/lib/diagram-types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ViewModeToggleProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  className?: string;
}

export const ViewModeToggle = ({ viewMode, onViewModeChange, className }: ViewModeToggleProps) => {
  return (
    <div className={cn(
      "inline-flex items-center justify-center rounded-lg border border-border bg-card/50 backdrop-blur-sm p-1 shadow-sm transition-all duration-200",
      className
    )}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onViewModeChange('chat')}
        className={cn(
          "h-8 px-3 transition-all duration-200 relative group",
          viewMode === 'chat'
            ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
        )}
        aria-label="Chat view"
      >
        {/* Chat icon with animation */}
        <MessagesSquare className={cn(
          "h-4 w-4 transition-all duration-200",
          viewMode === 'chat' ? "scale-110" : "scale-100 group-hover:scale-105"
        )} />
        
        {/* Text */}
        <span className={cn(
          "ml-1.5 text-xs font-medium transition-all duration-200",
          viewMode === 'chat' ? "opacity-100" : "opacity-80 group-hover:opacity-100"
        )}>
          Chat
        </span>
        
        {/* Active indicator */}
        {viewMode === 'chat' && (
          <div className="absolute inset-0 rounded-md bg-gradient-to-r from-primary/10 to-primary/5 animate-pulse opacity-30" />
        )}
      </Button>
      
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onViewModeChange('code')}
        className={cn(
          "h-8 px-3 transition-all duration-200 relative group",
          viewMode === 'code'
            ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
            : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
        )}
        aria-label="Code view"
      >
        {/* Code icon with animation */}
        <Code className={cn(
          "h-4 w-4 transition-all duration-200",
          viewMode === 'code' ? "scale-110" : "scale-100 group-hover:scale-105"
        )} />
        
        {/* Text */}
        <span className={cn(
          "ml-1.5 text-xs font-medium transition-all duration-200",
          viewMode === 'code' ? "opacity-100" : "opacity-80 group-hover:opacity-100"
        )}>
          Code
        </span>
        
        {/* Active indicator */}
        {viewMode === 'code' && (
          <div className="absolute inset-0 rounded-md bg-gradient-to-r from-primary/10 to-primary/5 animate-pulse opacity-30" />
        )}
      </Button>
    </div>
  );
};