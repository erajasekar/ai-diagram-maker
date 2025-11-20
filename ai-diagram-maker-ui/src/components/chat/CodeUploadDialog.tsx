"use client";

import { useState, useCallback } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { 
  ChevronRight, 
  ChevronLeft, 
  Loader2,
  FileCode,
  AlertCircle
} from "lucide-react";
import { DiagramType } from "@/types/code2prompt";
import { 
  parseGitHubUrl, 
  fetchGitHubRepoTree, 
  buildTreeStructure,
  type TreeNode 
} from "@/lib/github-utils";
import { generateGlobPatterns } from "@/lib/glob-pattern-utils";
import { 
  applySmartDefaultSelection,
  formatSelectionStats,
  getExclusionSummary 
} from "@/lib/smart-file-selection";
import { RepoTypeStep } from "./code-upload/RepoTypeStep";
import { RepoUrlStep } from "./code-upload/RepoUrlStep";
import { FileSelectionStep } from "./code-upload/FileSelectionStep";
import { DiagramConfigStep } from "./code-upload/DiagramConfigStep";
import { GitHubAppInstallDialog } from "@/components/github/github-app-install-dialog";
import { RepositorySelector } from "@/components/github/repository-selector";
import { getWorkspaceSourceControlSettingsAction, associateRepositoryWithWorkspaceAction, getRepositoryAccessTokenAction } from "@/app/actions/source-control-actions";

interface CodeUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGeneratePrompt: (data: CodeUploadData) => Promise<void>;
  onLoadingStart?: () => void;
  workspaceId?: string; // Current workspace ID for private repo association
}

export interface CodeUploadData {
  repositoryUrl: string;
  selectedPaths: string[];
  excludePatterns: string[];
  diagramType: DiagramType;
  instructions: string;
}

type RepoType = "public" | "private";
type Step = "repo-type" | "repo-url" | "file-selection" | "diagram-config";

export function CodeUploadDialog({ open, onOpenChange, onGeneratePrompt, onLoadingStart, workspaceId }: CodeUploadDialogProps) {
  const [step, setStep] = useState<Step>("repo-type");
  const [repoType, setRepoType] = useState<RepoType | null>(null);
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [excludedPaths, setExcludedPaths] = useState<Set<string>>(new Set());
  const [diagramType, setDiagramType] = useState<DiagramType | null>(null);
  const [instructions, setInstructions] = useState("");
  const [isFetchingTree, setIsFetchingTree] = useState(false);
  const [treeStructure, setTreeStructure] = useState<TreeNode[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showAppInstallDialog, setShowAppInstallDialog] = useState(false);
  const [showRepositorySelector, setShowRepositorySelector] = useState(false);
  const [selectedRepositoryId, setSelectedRepositoryId] = useState<string | undefined>(undefined);
  const [isCheckingAssociation, setIsCheckingAssociation] = useState(false);

  const handleClose = () => {
    // Reset state when closing
    setStep("repo-type");
    setRepoType(null);
    setRepositoryUrl("");
    setSelectedPaths(new Set());
    setExcludedPaths(new Set());
    setDiagramType(null);
    setInstructions("");
    setIsFetchingTree(false);
    setTreeStructure([]);
    setFetchError(null);
    setShowAppInstallDialog(false);
    setShowRepositorySelector(false);
    setSelectedRepositoryId(undefined);
    setIsCheckingAssociation(false);
    onOpenChange(false);
  };

  const handleRepoTypeSelect = async (type: RepoType) => {
    setRepoType(type);
    
    if (type === "public") {
      setStep("repo-url");
    } else if (type === "private") {
      // Check if workspace has a source control association
      if (!workspaceId) {
        console.log('[RAJA] No workspaceId provided for private repo selection');
        setFetchError("Please select a workspace before connecting a private repository");
        return;
      }
      
      setIsCheckingAssociation(true);
      setFetchError(null);
      
      try {
        console.log('[RAJA] Checking workspace source control settings for workspace:', workspaceId);
        const result = await getWorkspaceSourceControlSettingsAction(workspaceId);
        
        if (!result.success) {
          console.error('[RAJA] Error checking workspace settings:', result.error);
          setFetchError(result.error || 'Failed to check workspace settings');
          setIsCheckingAssociation(false);
          return;
        }
        
        if (result.data && result.data.repository) {
          // Workspace has repository association - use it
          console.log('[RAJA] Workspace has repository association:', result.data.repository.fullName);
          setRepositoryUrl(`https://github.com/${result.data.repository.fullName}`);
          setStep("repo-url");
        } else {
          // No association - show repository selector (which will trigger GitHub App installation if needed)
          console.log('[RAJA] No workspace association found, showing repository selector');
          setShowRepositorySelector(true);
        }
      } catch (error) {
        console.error('[RAJA] Error checking workspace association:', error);
        setFetchError(error instanceof Error ? error.message : 'Failed to check workspace settings');
      } finally {
        setIsCheckingAssociation(false);
      }
    }
  };

  const handleNext = async () => {
    if (step === "repo-url" && repositoryUrl) {
      // Fetch GitHub tree
      await fetchRepoTree();
    } else if (step === "file-selection") {
      setStep("diagram-config");
    }
  };

  const fetchRepoTree = useCallback(async () => {
    setIsFetchingTree(true);
    setFetchError(null);

    try {
      const repoInfo = parseGitHubUrl(repositoryUrl);
      if (!repoInfo) {
        setFetchError("Invalid GitHub repository URL");
        return;
      }

      // For private repos, get the installation token
      let accessToken: string | undefined;
      if (repoType === 'private' && selectedRepositoryId) {
        console.log('[RAJA] Fetching access token for private repo:', selectedRepositoryId);
        const tokenResult = await getRepositoryAccessTokenAction(selectedRepositoryId);
        
        if (!tokenResult.success) {
          setFetchError(tokenResult.error || 'Failed to get repository access token');
          return;
        }
        
        accessToken = tokenResult.data.accessToken;
        console.log('[RAJA] Got access token for private repo');
      }

      const items = await fetchGitHubRepoTree(repoInfo, accessToken);
      const tree = buildTreeStructure(items);
      
      setTreeStructure(tree);
      
      // Apply smart default selection (excludes hidden files, dependencies, build artifacts, etc.)
      const smartSelection = applySmartDefaultSelection(items);
      setSelectedPaths(smartSelection.selectedPaths);
      setExcludedPaths(smartSelection.excludedPaths);
      
      // Log selection statistics for debugging
      console.log("Smart file selection applied:", {
        stats: formatSelectionStats(smartSelection.stats),
        topExclusions: getExclusionSummary(smartSelection.stats),
      });
      
      setStep("file-selection");
    } catch (error) {
      console.error("Error fetching repository tree:", error);
      setFetchError(
        error instanceof Error 
          ? error.message 
          : "Failed to fetch repository structure. Please check the URL and try again."
      );
    } finally {
      setIsFetchingTree(false);
    }
  }, [repositoryUrl, repoType, selectedRepositoryId]);

  const handleBack = () => {
    if (step === "repo-url") {
      setStep("repo-type");
      setFetchError(null);
    } else if (step === "file-selection") {
      setStep("repo-url");
    } else if (step === "diagram-config") {
      setStep("file-selection");
    }
  };

  const handleGenerate = async () => {
    if (!diagramType || !instructions.trim()) return;

    // Generate smart glob patterns
    const { includePatterns, excludePatterns } = generateGlobPatterns(
      treeStructure,
      selectedPaths,
      excludedPaths
    );

    const data = {
      repositoryUrl,
      selectedPaths: includePatterns,
      excludePatterns: excludePatterns,
      diagramType,
      instructions,
    };

    // Close dialog immediately
    handleClose();
    
    // Notify parent that loading has started
    onLoadingStart?.();
    
    // Call the generation function (parent will handle loading state)
    try {
      await onGeneratePrompt(data);
    } catch (error) {
      console.error("Error generating prompt:", error);
    }
  };

  const getStepTitle = () => {
    switch (step) {
      case "repo-type":
        return "Select Repository Type";
      case "repo-url":
        return "Enter Repository URL";
      case "file-selection":
        return "Select Files";
      case "diagram-config":
        return "Configure Diagram";
      default:
        return "";
    }
  };

  const getStepDescription = () => {
    switch (step) {
      case "repo-type":
        return "Choose whether your repository is public or private";
      case "repo-url":
        return "Provide the URL of your GitHub repository";
      case "file-selection":
        return "Choose which files to include in the diagram generation";
      case "diagram-config":
        return "Select diagram type and provide instructions";
      default:
        return "";
    }
  };

  const canProceed = () => {
    switch (step) {
      case "repo-type":
        return repoType !== null;
      case "repo-url":
        return repositoryUrl.trim() !== "" && !fetchError;
      case "file-selection":
        return selectedPaths.size > 0;
      case "diagram-config":
        return diagramType !== null && instructions.trim() !== "";
      default:
        return false;
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCode className="w-5 h-5 text-primary" />
              {getStepTitle()}
            </DialogTitle>
            <DialogDescription>{getStepDescription()}</DialogDescription>
          </DialogHeader>

          <div className="py-6 relative">
            {/* Loading indicator for checking workspace association */}
            {isCheckingAssociation && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="ml-2 text-sm text-muted-foreground">
                  Checking workspace connection...
                </span>
              </div>
            )}

            {/* Step 1: Repository Type Selection */}
            {!isCheckingAssociation && step === "repo-type" && (
              <RepoTypeStep 
                selectedType={repoType} 
                onSelect={handleRepoTypeSelect} 
              />
            )}

          {/* Step 2: Repository URL Input */}
          {step === "repo-url" && (
            <RepoUrlStep 
              repositoryUrl={repositoryUrl} 
              onChange={setRepositoryUrl} 
            />
          )}

          {/* Step 3: File Selection */}
          {step === "file-selection" && (
            <FileSelectionStep
              treeStructure={treeStructure}
              selectedPaths={selectedPaths}
              excludedPaths={excludedPaths}
              onSelectionChange={(selected, excluded) => {
                setSelectedPaths(selected);
                setExcludedPaths(excluded);
              }}
            />
          )}

          {/* Step 4: Diagram Configuration */}
          {step === "diagram-config" && (
            <DiagramConfigStep
              diagramType={diagramType}
              instructions={instructions}
              onDiagramTypeChange={setDiagramType}
              onInstructionsChange={setInstructions}
            />
          )}
        </div>

        {/* Error Display */}
        {fetchError && step === "repo-url" && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{fetchError}</p>
          </div>
        )}

        <DialogFooter className="gap-2">
          {step !== "repo-type" && (
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
          
          {step === "diagram-config" ? (
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={!canProceed()}
            >
              Generate Diagram
            </Button>
          ) : (
            <Button
              type="button"
              onClick={step === "repo-type" && repoType === "public" ? () => setStep("repo-url") : handleNext}
              disabled={!canProceed() || isFetchingTree}
            >
              {isFetchingTree ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* GitHub App Installation Dialog */}
    <GitHubAppInstallDialog
      open={showAppInstallDialog}
      onOpenChange={setShowAppInstallDialog}
      workspaceId={workspaceId}
      returnUrl={typeof window !== 'undefined' ? window.location.pathname : undefined}
      onSuccess={() => {
        setShowAppInstallDialog(false);
        setShowRepositorySelector(true);
      }}
    />

    {/* Repository Selection Dialog */}
    <Dialog open={showRepositorySelector} onOpenChange={setShowRepositorySelector}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Select Private Repository</DialogTitle>
          <DialogDescription>
            Choose a repository from your connected GitHub account to generate diagrams from.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <RepositorySelector
            value={selectedRepositoryId}
            onChange={async (repoId, repository) => {
              console.log('[RAJA] Repository selected:', repository.fullName);
              setSelectedRepositoryId(repoId);

              // Associate repository with workspace
              if (workspaceId) {
                try {
                  const result = await associateRepositoryWithWorkspaceAction(workspaceId, repoId);
                  if (result.success) {
                    console.log('[RAJA] Repository associated with workspace');
                    setRepositoryUrl(`https://github.com/${repository.fullName}`);
                    setShowRepositorySelector(false);
                    setStep("repo-url");
                  } else {
                    console.error('[RAJA] Failed to associate repository:', result.error);
                    setFetchError(result.error || 'Failed to associate repository with workspace');
                  }
                } catch (error) {
                  console.error('[RAJA] Error associating repository:', error);
                  setFetchError('Failed to associate repository with workspace');
                }
              }
            }}
            label="Select Repository"
          />

          {fetchError && (
            <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="size-5 text-destructive flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-destructive">Error</p>
                  <p className="text-sm text-muted-foreground mt-1">{fetchError}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              setShowRepositorySelector(false);
              setShowAppInstallDialog(true);
            }}
          >
            Install on Different Account
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setShowRepositorySelector(false);
              setStep("repo-type");
            }}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
}
