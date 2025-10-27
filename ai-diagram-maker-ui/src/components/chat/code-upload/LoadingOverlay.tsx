"use client";

import { Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type LoadingStep = "analyzing" | "creating";

interface LoadingOverlayProps {
  isLoading: boolean;
  loadingStep: LoadingStep | null;
  progress: number;
}

export function LoadingOverlay({ isLoading, loadingStep, progress }: LoadingOverlayProps) {
  if (!isLoading) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg">
      <Card className="w-[90%] max-w-md border-2 shadow-lg">
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">
                  {loadingStep === "analyzing" ? "Analyzing code..." : "Creating prompt from code..."}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {loadingStep === "analyzing" 
                    ? "Examining repository structure and files" 
                    : "Generating optimized diagram prompt"}
                </p>
              </div>
            </div>
            
            <div className="space-y-2">
              <Progress value={progress} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span className={cn(
                  "transition-colors",
                  loadingStep === "analyzing" ? "text-primary font-medium" : ""
                )}>
                  1. Analyzing
                </span>
                <span className={cn(
                  "transition-colors",
                  loadingStep === "creating" ? "text-primary font-medium" : ""
                )}>
                  2. Creating
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
