"use client";

import React, { useEffect, useState, useCallback } from 'react';
import { Loader2, CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ChatBubble } from './ChatBubble';
import type { TaskStage, TaskStatus } from '@/types/task-progress';

interface TaskProgressIndicatorProps {
  tasks: TaskStage[];
  onComplete?: () => void;
  className?: string;
}

/**
 * Reusable multi-stage progress indicator component
 * Displays a list of tasks with their current status (pending, in-progress, completed)
 * Auto-dismisses after all tasks complete
 */
export const TaskProgressIndicator = React.memo(({ 
  tasks, 
  onComplete,
  className 
}: TaskProgressIndicatorProps) => {
  const [isVisible, setIsVisible] = useState(true);
  const [allCompleted, setAllCompleted] = useState(false);

  // Check if all tasks are completed
  const checkAllCompleted = useCallback(() => {
    return tasks.length > 0 && tasks.every(task => task.status === 'completed');
  }, [tasks]);

  // Monitor task completion and trigger auto-dismiss
  useEffect(() => {
    const completed = checkAllCompleted();
    
    if (completed && !allCompleted) {
      setAllCompleted(true);
      
      // Show completed state for 1.5 seconds before fading out
      const dismissTimer = setTimeout(() => {
        setIsVisible(false);
        
        // Call onComplete callback after fade out animation
        setTimeout(() => {
          onComplete?.();
        }, 300); // Match fade-out animation duration
      }, 1500);

      return () => clearTimeout(dismissTimer);
    }
  }, [tasks, allCompleted, checkAllCompleted, onComplete]);

  // Render status icon based on task status
  const renderStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return (
          <CheckCircle2 
            className="w-4 h-4 text-emerald-600 dark:text-emerald-400 transition-all duration-300 ease-in-out" 
            aria-label="Completed"
          />
        );
      case 'in-progress':
        return (
          <Loader2 
            className="w-4 h-4 text-primary animate-spin" 
            aria-label="In progress"
          />
        );
      case 'pending':
        return (
          <Circle 
            className="w-4 h-4 text-muted-foreground/40" 
            aria-label="Pending"
          />
        );
    }
  };

  // Get text styling based on task status
  const getTextClassName = (status: TaskStatus) => {
    switch (status) {
      case 'completed':
        return 'text-muted-foreground';
      case 'in-progress':
        return 'text-foreground font-medium';
      case 'pending':
        return 'text-muted-foreground/60';
    }
  };

  if (tasks.length === 0) {
    return null;
  }

  return (
    <div 
      className={cn(
        "transition-opacity duration-300 ease-in-out",
        !isVisible && "opacity-0",
        className
      )}
    >
      <ChatBubble role="assistant" className="max-w-full">
        <div className="space-y-2" role="status" aria-live="polite">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={cn(
                "flex items-center space-x-2 transition-all duration-300 ease-in-out",
                task.status === 'completed' && "opacity-80"
              )}
            >
              {renderStatusIcon(task.status)}
              <span className={cn("text-sm whitespace-nowrap", getTextClassName(task.status))}>
                {task.label}
              </span>
            </div>
          ))}
        </div>
      </ChatBubble>
    </div>
  );
});

TaskProgressIndicator.displayName = 'TaskProgressIndicator';
