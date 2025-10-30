"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type LoadingStep = "analyzing" | "creating";

interface CodeGenerationLoadingOverlayProps {
  isLoading: boolean;
}

export function CodeGenerationLoadingOverlay({ isLoading }: CodeGenerationLoadingOverlayProps) {
  const [loadingStep, setLoadingStep] = useState<LoadingStep>("analyzing");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      setLoadingStep("analyzing");
      setProgress(0);
      return;
    }

    // Animate progress for analyzing step (0-50% over 4 seconds)
    const analyzeInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 50) {
          clearInterval(analyzeInterval);
          return 50;
        }
        return prev + 2.5;
      });
    }, 200);
    
    // Switch to creating step after 4 seconds
    const stepTimer = setTimeout(() => {
      clearInterval(analyzeInterval);
      setLoadingStep("creating");
      setProgress(50);
      
      // Animate progress for creating step (50-95%)
      const createInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 95) {
            clearInterval(createInterval);
            return 95;
          }
          return prev + 5;
        });
      }, 100);
    }, 4000);

    return () => {
      clearInterval(analyzeInterval);
      clearTimeout(stepTimer);
    };
  }, [isLoading]);

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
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
