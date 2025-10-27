"use client";

import { GitBranch } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RepoUrlStepProps {
  repositoryUrl: string;
  onChange: (url: string) => void;
}

export function RepoUrlStep({ repositoryUrl, onChange }: RepoUrlStepProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="repo-url" className="flex items-center gap-2">
          <GitBranch className="w-4 h-4" />
          Repository URL
        </Label>
        <Input
          id="repo-url"
          placeholder="https://github.com/username/repository"
          value={repositoryUrl}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Enter the full GitHub repository URL (e.g., https://github.com/owner/repo)
        </p>
      </div>
    </div>
  );
}
