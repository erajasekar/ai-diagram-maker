"use client";

import { useState, useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Github, AlertCircle, CheckCircle2, Lock, Loader2, Info } from "lucide-react";
import { RepositorySelector } from "@/components/github/repository-selector";
import { getSourceControlConnectionsAction } from "@/app/actions/source-control-actions";
import { initiateGitHubAppInstallAction } from "@/app/actions/github-app-actions";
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
  const [isPending, startTransition] = useTransition();
  const [hasConnections, setHasConnections] = useState(false);
  const [isLoadingConnections, setIsLoadingConnections] = useState(true);
  const [installError, setInstallError] = useState<string | undefined>(undefined);
  // Key to force RepositorySelector to remount and refresh after new connection
  const [refreshKey, setRefreshKey] = useState(0);

  // Check if user has any GitHub connections
  useEffect(() => {
    const checkConnections = async () => {
      try {
        const result = await getSourceControlConnectionsAction('github');
        if (result.success && result.data.length > 0) {
          setHasConnections(true);
        }
      } catch (err) {
        console.error('Error checking GitHub connections:', err);
      } finally {
        setIsLoadingConnections(false);
      }
    };
    
    checkConnections();
  }, [refreshKey]);

  // Monitor for installation completion via window messages
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Verify the message is from our app
      if (event.origin !== window.location.origin) {
        return;
      }

      if (event.data?.type === 'github-installation-complete') {
        // Force RepositorySelector to remount and reload connections
        setRefreshKey(prev => prev + 1);
        setHasConnections(true);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleConnectGitHub = () => {
    startTransition(async () => {
      try {
        setInstallError(undefined);

        // Initiate GitHub App installation flow
        const returnUrl = typeof window !== 'undefined' ? window.location.pathname : undefined;
        const result = await initiateGitHubAppInstallAction(workspaceId, returnUrl);

        if (result.success) {
          // Open GitHub App installation page in new tab
          const newWindow = window.open(result.data.installUrl, '_blank', 'width=800,height=800');
          
          if (!newWindow) {
            // Popup was blocked, fallback to same window
            window.location.href = result.data.installUrl;
          }
        } else {
          setInstallError(result.error || 'Failed to initiate GitHub App installation');
        }
      } catch (err) {
        setInstallError(
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred. Please try again.'
        );
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Info Banner */}
      <Alert className="border-primary/20 bg-primary/5">
        <CheckCircle2 className="size-4 text-primary" />
        <div className="ml-2">
          <p className="text-sm font-medium">Select Private Repository</p>
          <p className="text-xs text-muted-foreground mt-1">
            {hasConnections 
              ? "Choose from your connected GitHub repositories"
              : "Connect your GitHub account to access private repositories"}
          </p>
        </div>
      </Alert>

      {/* Repository Selector */}
      {hasConnections && (
        <div className="border rounded-lg p-4 bg-card">
          <RepositorySelector
            key={refreshKey}
            value={selectedRepositoryId}
            onChange={(repoId, repository) => {
              onRepositorySelect(repoId, repository);
            }}
            label="Repository"
            error={error}
          />
        </div>
      )}

      {/* Add More Repositories Guidance */}
      {hasConnections && (
        <Alert className="border-primary/20 bg-primary/5 text-xs">
          <Info className="size-3 text-primary" />
          <div className="ml-2">
            <p className="text-xs font-medium">Need a repository that's not listed?</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Click &quot;Add More Repositories&quot; → Select repos on GitHub → Save → Click &quot;Refresh&quot;
            </p>
          </div>
        </Alert>
      )}

      {/* Connect Account Section */}
      {!isLoadingConnections && (
        <div className={`border rounded-lg p-4 ${hasConnections ? 'bg-muted/30' : 'bg-card border-dashed'}`}>
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10 flex-shrink-0">
              <Github className="size-5 text-primary" />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <p className="text-sm font-medium">
                  {hasConnections 
                    ? "Connect Another Account" 
                    : "Connect GitHub Account"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {hasConnections
                    ? "Add repositories from a different GitHub account or organization"
                    : "You choose which repositories to grant access to"}
                </p>
              </div>

              {/* Trust-building details - only show during first-time setup */}
              {!hasConnections && (
                <div className="flex items-start gap-2 text-xs text-muted-foreground">
                  <Lock className="size-3 mt-0.5 flex-shrink-0" />
                  <div className="space-y-0.5">
                    <div>Your tokens are never stored</div>
                    <div>You control repository access</div>
                    <div>One-time setup</div>
                  </div>
                </div>
              )}

              <Button
                type="button"
                variant={hasConnections ? "outline" : "default"}
                size="sm"
                onClick={handleConnectGitHub}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 mr-2 animate-spin" />
                    Opening GitHub...
                  </>
                ) : (
                  <>
                    <Github className="size-4 mr-2" />
                    {hasConnections ? "Connect Another Account" : "Connect GitHub"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Error Display */}
      {(error || installError) && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <div className="ml-2">
            <p className="text-sm font-medium">Error</p>
            <p className="text-xs mt-1">{error || installError}</p>
          </div>
        </Alert>
      )}
    </div>
  );
}

