"use client";

import { ChevronLeft, ChevronRight, RotateCcw, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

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
  /** Unique coach-mark target id per responsive header instance (mobile vs desktop). */
  coachMarkId?: string;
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
  className,
  coachMarkId,
}: RevisionNavigatorProps) => {
  const hasPrevious = currentVersion > 1;
  const hasNext = currentVersion < latestVersion;
  const hasMultipleVersions = totalRevisions > 1;

  return (
    <TooltipProvider>
      <div id={coachMarkId} className={cn("flex items-center gap-2", className)}>
        <Separator orientation="vertical" className="h-6" />
        
        {/* Version Info with History Icon */}
        <div className="flex items-center gap-1.5">
          <History className={cn(
            "h-4 w-4",
            isViewingLatest ? "text-muted-foreground" : "text-amber-600 dark:text-amber-500"
          )} />
          <span className={cn(
            "text-sm font-medium",
            isViewingLatest ? "text-muted-foreground" : "text-amber-600 dark:text-amber-500"
          )}>
            v{currentVersion}/{latestVersion}
          </span>
        </div>

        {/* Navigation Arrows */}
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onPrevious}
                disabled={!hasPrevious || !hasMultipleVersions}
                className="h-8 w-8"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{hasMultipleVersions ? "Previous version" : "No previous versions"}</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onNext}
                disabled={!hasNext || !hasMultipleVersions}
                className="h-8 w-8"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{hasMultipleVersions ? "Next version" : "No newer versions"}</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Revert Button - Always reserve space to prevent layout shift */}
        <div className="w-[85px]">
          {!isViewingLatest && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="default"
                  size="sm"
                  onClick={onRevert}
                  disabled={isReverting}
                  className="h-8 gap-1.5 w-full"
                >
                  <RotateCcw className={cn(
                    "h-3.5 w-3.5",
                    isReverting && "animate-spin"
                  )} />
                  <span className="text-xs">{isReverting ? "Reverting..." : "Revert"}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Restore this version as the latest revision</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
};
