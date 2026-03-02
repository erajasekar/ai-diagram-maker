"use client";

import { CreditCard } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCreditDetails } from "@/hooks/useCredits";
import { cn } from "@/lib/utils";

interface ChatCreditDisplayProps {
  onBuyCredits?: () => void;
  className?: string;
}

export function ChatCreditDisplay({
  onBuyCredits,
  className,
}: ChatCreditDisplayProps) {
  const { remainingCredits, totalCredits, usedCredits, isLoading } =
    useCreditDetails();

  if (isLoading) {
    return (
      <div
        className={cn(
          "flex items-center gap-1.5 px-2 py-1 rounded-md text-muted-foreground",
          className
        )}
      >
        <CreditCard className="w-3.5 h-3.5 animate-pulse" />
        <span className="text-xs">...</span>
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={cn(
              "flex items-center gap-1.5 px-2 py-1 rounded-md",
              "text-muted-foreground hover:text-foreground hover:bg-muted/60",
              "transition-colors cursor-default outline-none",
              className
            )}
            tabIndex={-1}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span className="text-xs font-medium tabular-nums">
              {remainingCredits}
            </span>
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[200px]">
          <div className="space-y-1.5 py-0.5">
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-primary-foreground/80">Total</span>
              <span className="font-medium tabular-nums">{totalCredits}</span>
            </div>
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-primary-foreground/80">Used</span>
              <span className="font-medium tabular-nums">{usedCredits}</span>
            </div>
            <div className="flex justify-between gap-4 text-xs">
              <span className="text-primary-foreground/80">Remaining</span>
              <span className="font-medium tabular-nums">{remainingCredits}</span>
            </div>
            {onBuyCredits && (
              <div className="pt-2 mt-2 border-t border-primary-foreground/20">
                <button
                  type="button"
                  onClick={onBuyCredits}
                  className="text-xs font-medium underline underline-offset-2 hover:no-underline"
                >
                  Buy credits
                </button>
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
