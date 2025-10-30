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
import { LoadingOverlay } from "./code-upload/LoadingOverlay";

interface CodeUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGeneratePrompt: (data: CodeUploadData) => Promise<void>;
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

export function CodeUploadDialog({ open, onOpenChange, onGeneratePrompt }: CodeUploadDialogProps) {
  const [step, setStep] = useState<Step>("repo-type");
  const [repoType, setRepoType] = useState<RepoType | null>(null);
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [excludedPaths, setExcludedPaths] = useState<Set<string>>(new Set());
  const [diagramType, setDiagramType] = useState<DiagramType | null>(null);
  const [instructions, setInstructions] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<"analyzing" | "creating" | null>(null);
  const [progress, setProgress] = useState(0);
  const [isFetchingTree, setIsFetchingTree] = useState(false);
  const [treeStructure, setTreeStructure] = useState<TreeNode[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const handleClose = () => {
    // Reset state when closing
    setStep("repo-type");
    setRepoType(null);
    setRepositoryUrl("");
    setSelectedPaths(new Set());
    setExcludedPaths(new Set());
    setDiagramType(null);
    setInstructions("");
    setIsLoading(false);
    setIsFetchingTree(false);
    setTreeStructure([]);
    setFetchError(null);
    onOpenChange(false);
  };

  const handleRepoTypeSelect = (type: RepoType) => {
    setRepoType(type);
    if (type === "public") {
      setStep("repo-url");
    }
    // Private repos will be handled later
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

      const items = await fetchGitHubRepoTree(repoInfo);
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
  }, [repositoryUrl]);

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

    // Close the dialog before showing loading
    onOpenChange(false);

    setIsLoading(true);
    setLoadingStep("analyzing");
    setProgress(0);
    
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
      
      // Animate progress for creating step (50-100%)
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
    
    try {
      // Generate smart glob patterns
      const { includePatterns, excludePatterns } = generateGlobPatterns(
        treeStructure,
        selectedPaths,
        excludedPaths
      );

      await onGeneratePrompt({
        repositoryUrl,
        selectedPaths: includePatterns,
        excludePatterns: excludePatterns,
        diagramType,
        instructions,
      });
      
      // Complete the progress
      setProgress(100);
      
      // Small delay to show completion
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Reset state after completion
      setStep("repo-type");
      setRepoType(null);
      setRepositoryUrl("");
      setSelectedPaths(new Set());
      setExcludedPaths(new Set());
      setDiagramType(null);
      setInstructions("");
      setTreeStructure([]);
      setFetchError(null);
    } catch (error) {
      console.error("Error generating prompt:", error);
    } finally {
      clearTimeout(stepTimer);
      setIsLoading(false);
      setLoadingStep(null);
      setProgress(0);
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
          {/* Loading Overlay */}
          <LoadingOverlay 
            isLoading={isLoading} 
            loadingStep={loadingStep} 
            progress={progress} 
          />

          {/* Step 1: Repository Type Selection */}
          {step === "repo-type" && (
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
              disabled={isLoading}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
          
          {step === "diagram-config" ? (
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={!canProceed() || isLoading}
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
  );
}
