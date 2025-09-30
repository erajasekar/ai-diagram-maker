"use client";

import { ChevronLeft, ChevronRight, RotateCcw, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RevisionNavigatorProps {
  currentVersion: number;
  latestVersion: number;
  totalRevisions: number;
  isViewingLatest: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onRevert: () => void;
  isReverting?: boolean;
  className?: string;
}

export const RevisionNavigator = ({
  currentVersion,
  latestVersion,
  totalRevisions,
  isViewingLatest,
  onPrevious,
  onNext,
  onRevert,
  isReverting = false,
  className
}: RevisionNavigatorProps) => {
  const hasPrevious = currentVersion > 1;
  const hasNext = currentVersion < latestVersion;
  
  if (totalRevisions <= 1) {
    return null; // Don't show if there's only one revision
  }

  return (
    <div className={cn(
      "flex items-center gap-2 px-3 py-2 bg-muted/50 border border-border rounded-lg",
      className
    )}>
      <TooltipProvider>
        {/* Revision Info */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span className="font-medium">
            Version {currentVersion} of {latestVersion}
          </span>
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-1 ml-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={onPrevious}
                disabled={!hasPrevious}
                className="h-8 w-8 p-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Previous version</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={onNext}
                disabled={!hasNext}
                className="h-8 w-8 p-0"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Next version</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Revert Button - Only show when not viewing latest */}
        {!isViewingLatest && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="default"
                size="sm"
                onClick={onRevert}
                disabled={isReverting}
                className="ml-2 h-8"
              >
                <RotateCcw className={cn(
                  "h-4 w-4 mr-2",
                  isReverting && "animate-spin"
                )} />
                {isReverting ? "Reverting..." : "Revert to this version"}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Restore this version as the latest revision</p>
            </TooltipContent>
          </Tooltip>
        )}

        {/* Viewing History Indicator */}
        {!isViewingLatest && (
          <div className="ml-auto text-xs font-medium text-amber-600 dark:text-amber-500 bg-amber-50 dark:bg-amber-950/30 px-2 py-1 rounded">
            Viewing History
          </div>
        )}
      </TooltipProvider>
    </div>
  );
};
