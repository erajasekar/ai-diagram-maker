/**
 * Credit Display Component
 * 
 * Shows current credit balance with SWR integration.
 * Can be used in dashboard header or other locations.
 */

"use client";

import { CreditCard, RefreshCw } from "lucide-react";
import { useCreditDetails, useCanPerformAction } from "@/hooks/useCredits";
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface CreditDisplayProps {
  className?: string;
  variant?: "compact" | "full";
}

export function CreditDisplay({ 
  className = "", 
  variant = "full" 
}: CreditDisplayProps) {
  const { hasCredits, remainingCredits, isLoading } = useCreditDetails();
  const { refreshCredits } = useCanPerformAction();
  const notYetLoaded = remainingCredits === undefined;

  if (isLoading || notYetLoaded) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <CreditCard className="w-4 h-4 text-muted-foreground animate-pulse" />
        <span className="text-sm text-muted-foreground">Loading...</span>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <CreditCard className={`w-4 h-4 ${hasCredits ? 'text-primary' : 'text-destructive'}`} />
        <span className={`text-sm font-medium ${hasCredits ? 'text-primary' : 'text-destructive'}`}>
          {remainingCredits ?? "…"}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-between p-3 bg-muted/50 rounded-lg border border-border ${className}`}>
      <div className="flex items-center space-x-3">
        <div className={`p-2 rounded-full ${hasCredits ? 'bg-primary/10' : 'bg-destructive/10'}`}>
          <CreditCard className={`w-4 h-4 ${hasCredits ? 'text-primary' : 'text-destructive'}`} />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-foreground">
              {remainingCredits ?? "…"} credits remaining
            </span>
            <Button
              onClick={refreshCredits}
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              title="Refresh credit balance"
            >
              <RefreshCw className="w-3 h-3" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {hasCredits ? "Ready to create diagrams" : "No credits remaining"}
          </p>
        </div>
      </div>

    </div>
  );
}

/**
 * Simple inline credit counter for headers/nav
 */
export function CreditCounter({ className = "" }: { className?: string }) {
  return <CreditDisplay variant="compact" className={className} />;
}

/**
 * Credit status badge for quick reference
 */
export function CreditBadge({ className = "" }: { className?: string }) {
  const { hasCredits, remainingCredits, isLoading } = useCreditDetails();
  const notYetLoaded = remainingCredits === undefined;

  if (isLoading || notYetLoaded) {
    return (
      <Badge variant="secondary" className={className}>
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse mr-1"></div>
        Loading
      </Badge>
    );
  }

  return (
    <Badge 
      variant={hasCredits ? "default" : "destructive"} 
      className={className}
    >
      <div className={`w-2 h-2 rounded-full mr-1 ${
        hasCredits ? 'bg-primary-foreground' : 'bg-destructive-foreground'
      }`}></div>
      {remainingCredits ?? "…"} credits
    </Badge>
  );
}
