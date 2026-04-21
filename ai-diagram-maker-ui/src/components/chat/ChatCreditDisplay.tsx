"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  const [open, setOpen] = useState(false);
  const { remainingCredits, totalCredits, usedCredits, isLoading, error } =
    useCreditDetails();

  // Show loading until we have real data (avoids showing 0 before session/API is ready)
  const notYetLoaded = remainingCredits === undefined;
  const showLoading = isLoading || notYetLoaded;

  if (showLoading && !error) {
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

  const display = (n: number | undefined) =>
    n === undefined ? "—" : n;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          className={cn(
            "flex items-center gap-1.5 px-2 py-1 rounded-md",
            "text-muted-foreground hover:text-foreground hover:bg-muted/60",
            "transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background",
            open && "bg-muted/60 text-foreground",
            className
          )}
        >
          <CreditCard className="w-3.5 h-3.5 shrink-0" />
          <span className="text-xs font-medium tabular-nums">
            {display(remainingCredits)}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        collisionPadding={16}
        className={cn(
          "w-[min(calc(100vw-2rem),260px)] p-0 overflow-hidden",
          "border-border bg-card text-card-foreground shadow-lg"
        )}
      >
        <div className="px-4 pt-3 pb-2 border-b border-border/80">
          <p className="text-sm font-semibold text-foreground">Credits</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Your balance for AI diagram generation
          </p>
        </div>
        <div className="px-4 py-3 space-y-2">
          <div className="flex justify-between gap-6 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-medium tabular-nums text-foreground">
              {display(totalCredits)}
            </span>
          </div>
          <div className="flex justify-between gap-6 text-sm">
            <span className="text-muted-foreground">Used</span>
            <span className="font-medium tabular-nums text-foreground">
              {display(usedCredits)}
            </span>
          </div>
          <div className="flex justify-between gap-6 text-sm">
            <span className="text-muted-foreground">Remaining</span>
            <span className="font-semibold tabular-nums text-foreground">
              {display(remainingCredits)}
            </span>
          </div>
        </div>
        {onBuyCredits && (
          <div className="px-4 pb-3 pt-1 border-t border-border/80">
            <button
              type="button"
              onClick={() => {
                onBuyCredits();
                setOpen(false);
              }}
              className="text-sm font-medium text-primary underline underline-offset-4 hover:no-underline w-full text-left"
            >
              Buy credits
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
