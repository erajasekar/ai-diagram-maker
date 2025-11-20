"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Github, AlertCircle, CheckCircle2 } from "lucide-react";
import { RepositorySelector } from "@/components/github/repository-selector";
import { GitHubAppInstallDialog } from "@/components/github/github-app-install-dialog";
import type { Repository } from "@/types/source-control";

interface RepoSelectionStepProps {
  selectedRepositoryId: string | undefined;
  onRepositorySelect: (repoId: string, repository: Repository) => void;
  workspaceId?: string;
  error?: string;
}

export function RepoSelectionStep({
  selectedRepositoryId,
  onRepositorySelect,
  workspaceId,
  error,
}: RepoSelectionStepProps) {
  const [showAppInstallDialog, setShowAppInstallDialog] = useState(false);
  const [hasConnection, setHasConnection] = useState(false);
  // Key to force RepositorySelector to remount and refresh after new connection
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <>
      <div className="space-y-4">
        {/* Info Banner */}
        <Alert className="border-primary/20 bg-primary/5">
          <CheckCircle2 className="size-4 text-primary" />
          <div className="ml-2">
            <p className="text-sm font-medium">Select Private Repository</p>
            <p className="text-xs text-muted-foreground mt-1">
              Choose from your connected GitHub repositories or connect a new account
            </p>
          </div>
        </Alert>

        {/* Repository Selector */}
        <div className="border rounded-lg p-4 bg-card">
          <RepositorySelector
            key={refreshKey}
            value={selectedRepositoryId}
            onChange={(repoId, repository) => {
              setHasConnection(true);
              onRepositorySelect(repoId, repository);
            }}
            label="Repository"
            error={error}
          />
        </div>

        {/* Connect Different Account */}
        <div className="border-t pt-4">
          <div className="flex items-start gap-3">
            <Github className="size-5 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium">Need a repository from a different account?</p>
              <p className="text-xs text-muted-foreground mt-1">
                Install the app on another GitHub account or organization
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAppInstallDialog(true)}
                className="mt-3"
              >
                <Github className="size-4 mr-2" />
                Connect Another Account
              </Button>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <div className="ml-2">
              <p className="text-sm font-medium">Error</p>
              <p className="text-xs mt-1">{error}</p>
            </div>
          </Alert>
        )}
      </div>

      {/* GitHub App Installation Dialog */}
      <GitHubAppInstallDialog
        open={showAppInstallDialog}
        onOpenChange={setShowAppInstallDialog}
        workspaceId={workspaceId}
        returnUrl={typeof window !== 'undefined' ? window.location.pathname : undefined}
        onSuccess={(connectionId) => {
          console.log('[RAJA] GitHub App installation successful, refreshing repository list:', connectionId);
          setShowAppInstallDialog(false);
          // Force RepositorySelector to remount and reload connections
          setRefreshKey(prev => prev + 1);
        }}
      />
    </>
  );
}

