"use client";

import { Globe, Lock, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

type RepoType = "public" | "private";

interface RepoTypeStepProps {
  selectedType: RepoType | null;
  onSelect: (type: RepoType) => void;
}

export function RepoTypeStep({ selectedType, onSelect }: RepoTypeStepProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        {/* Public Repository Option */}
        <button
          onClick={() => onSelect("public")}
          className={cn(
            "group relative flex items-start gap-4 rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50 hover:shadow-md",
            selectedType === "public" 
              ? "border-primary bg-primary/5 dark:bg-primary/10" 
              : "border-border bg-card hover:bg-accent/50"
          )}
        >
          <div className={cn(
            "flex h-12 w-12 items-center justify-center rounded-lg transition-colors",
            selectedType === "public"
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
          )}>
            <Globe className="h-6 w-6" />
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Public Repository</h3>
              <ChevronRight className={cn(
                "h-5 w-5 transition-colors",
                selectedType === "public" ? "text-primary" : "text-muted-foreground"
              )} />
            </div>
            <p className="text-sm text-muted-foreground">
              Access any public GitHub repository without authentication
            </p>
          </div>
        </button>

        {/* Private Repository Option */}
        <button
          onClick={() => onSelect("private")}
          className={cn(
            "group relative flex items-start gap-4 rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50 hover:shadow-md",
            selectedType === "private" 
              ? "border-primary bg-primary/5 dark:bg-primary/10" 
              : "border-border bg-card hover:bg-accent/50"
          )}
        >
          <div className={cn(
            "flex h-12 w-12 items-center justify-center rounded-lg transition-colors",
            selectedType === "private"
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
          )}>
            <Lock className="h-6 w-6" />
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Private Repository</h3>
              <ChevronRight className={cn(
                "h-5 w-5 transition-colors",
                selectedType === "private" ? "text-primary" : "text-muted-foreground"
              )} />
            </div>
            <p className="text-sm text-muted-foreground">
              Connect your GitHub account to access private repositories
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
