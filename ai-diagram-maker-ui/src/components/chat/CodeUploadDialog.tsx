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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  GitBranch, 
  Lock, 
  Globe, 
  ChevronRight, 
  ChevronLeft, 
  Loader2,
  FileCode,
  Sparkles,
  AlertCircle,
  Workflow,
  ArrowLeftRight,
  Database,
  Box
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DiagramType } from "@/types/code2prompt";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { DrillDownFileTree } from "./DrillDownFileTree";
import { 
  parseGitHubUrl, 
  fetchGitHubRepoTree, 
  buildTreeStructure,
  type TreeNode 
} from "@/lib/github-utils";
import { 
  generateGlobPatterns,
  formatPatternsForDisplay,
  getPatternSummary 
} from "@/lib/glob-pattern-utils";
import { 
  applySmartDefaultSelection,
  formatSelectionStats,
  getExclusionSummary 
} from "@/lib/smart-file-selection";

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
  customInstructions?: string;
}

type RepoType = "public" | "private";
type Step = "repo-type" | "repo-url" | "file-selection" | "diagram-config";

const DIAGRAM_TYPES = [
  { 
    value: DiagramType.Flowchart, 
    label: "Flowchart", 
    description: "Process flows and decision trees",
    icon: Workflow
  },
  { 
    value: DiagramType.Sequence, 
    label: "Sequence Diagram", 
    description: "Interactions between components",
    icon: ArrowLeftRight
  },
  { 
    value: DiagramType.Erd, 
    label: "ERD", 
    description: "Database schema and relationships",
    icon: Database
  },
  { 
    value: DiagramType.Uml, 
    label: "UML Class Diagram", 
    description: "Class structures and relationships",
    icon: Box
  },
];

export function CodeUploadDialog({ open, onOpenChange, onGeneratePrompt }: CodeUploadDialogProps) {
  const [step, setStep] = useState<Step>("repo-type");
  const [repoType, setRepoType] = useState<RepoType | null>(null);
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [excludedPaths, setExcludedPaths] = useState<Set<string>>(new Set());
  const [diagramType, setDiagramType] = useState<DiagramType | null>(null);
  const [customInstructions, setCustomInstructions] = useState("");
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
    setCustomInstructions("");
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
    if (!diagramType) return;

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
        customInstructions: customInstructions || undefined,
      });
      
      // Complete the progress
      setProgress(100);
      
      // Small delay to show completion before closing
      await new Promise(resolve => setTimeout(resolve, 300));
      
      handleClose();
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
        return "Select diagram type and add custom instructions";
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
        return diagramType !== null;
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
          {isLoading && (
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
          )}

          {/* Step 1: Repository Type Selection */}
          {step === "repo-type" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                {/* Public Repository Option */}
                <button
                  onClick={() => handleRepoTypeSelect("public")}
                  className={cn(
                    "group relative flex items-start gap-4 rounded-lg border-2 p-6 text-left transition-all hover:border-primary/50 hover:shadow-md",
                    repoType === "public" 
                      ? "border-primary bg-primary/5 dark:bg-primary/10" 
                      : "border-border bg-card hover:bg-accent/50"
                  )}
                >
                  <div className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-lg transition-colors",
                    repoType === "public"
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
                        repoType === "public" ? "text-primary" : "text-muted-foreground"
                      )} />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Access any public GitHub repository without authentication
                    </p>
                  </div>
                </button>

                {/* Private Repository Option (Disabled) */}
                <div className="relative">
                  <button
                    disabled
                    className="group relative flex w-full items-start gap-4 rounded-lg border-2 border-border bg-muted/30 p-6 text-left opacity-60 cursor-not-allowed"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Lock className="h-6 w-6" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-foreground">Private Repository</h3>
                        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                          Coming Soon
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Access private repositories with authentication
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Repository URL Input */}
          {step === "repo-url" && (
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
                  onChange={(e) => setRepositoryUrl(e.target.value)}
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Enter the full GitHub repository URL (e.g., https://github.com/owner/repo)
                </p>
              </div>
            </div>
          )}

          {/* Step 3: File Selection */}
          {step === "file-selection" && (
            <div className="space-y-4">
              {treeStructure.length > 0 ? (
                <>
                  <DrillDownFileTree
                    tree={treeStructure}
                    selectedPaths={selectedPaths}
                    excludedPaths={excludedPaths}
                    onSelectionChange={(selected, excluded) => {
                      setSelectedPaths(selected);
                      setExcludedPaths(excluded);
                    }}
                  />
                  
                  {/* Glob Pattern Preview */}
                  <div className="space-y-3 p-4 rounded-lg bg-muted/30 border border-border">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-primary" />
                      <span className="text-sm font-semibold">Selection Summary</span>
                    </div>
                    
                    <div className="space-y-2">
                      {/* Include Patterns */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          <span className="text-xs font-medium text-muted-foreground">Include:</span>
                          <span className="text-xs text-foreground">
                            {getPatternSummary(generateGlobPatterns(treeStructure, selectedPaths, excludedPaths).includePatterns)}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground pl-4 font-mono break-all">
                          {formatPatternsForDisplay(generateGlobPatterns(treeStructure, selectedPaths, excludedPaths).includePatterns)}
                        </div>
                      </div>
                      
                      {/* Exclude Patterns */}
                      {excludedPaths.size > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-red-500" />
                            <span className="text-xs font-medium text-muted-foreground">Exclude:</span>
                            <span className="text-xs text-foreground">
                              {getPatternSummary(generateGlobPatterns(treeStructure, selectedPaths, excludedPaths).excludePatterns)}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground pl-4 font-mono break-all">
                            {formatPatternsForDisplay(generateGlobPatterns(treeStructure, selectedPaths, excludedPaths).excludePatterns)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
          )}

          {/* Step 4: Diagram Configuration */}
          {step === "diagram-config" && (
            <div className="space-y-6">
              {/* Diagram Type Selection */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  Diagram Type
                </Label>
                <div className="grid grid-cols-1 gap-3">
                  {DIAGRAM_TYPES.map((type) => {
                    const IconComponent = type.icon;
                    return (
                      <button
                        key={type.value}
                        onClick={() => setDiagramType(type.value)}
                        className={cn(
                          "flex items-start gap-3 rounded-lg border-2 p-4 text-left transition-all hover:border-primary/50",
                          diagramType === type.value
                            ? "border-primary bg-primary/5 dark:bg-primary/10"
                            : "border-border bg-card hover:bg-accent/50"
                        )}
                      >
                        <div className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-lg transition-colors flex-shrink-0",
                          diagramType === type.value
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        )}>
                          <IconComponent className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground">{type.label}</h4>
                          <p className="text-sm text-muted-foreground">{type.description}</p>
                        </div>
                        {diagramType === type.value && (
                          <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                            <div className="h-2 w-2 rounded-full bg-primary-foreground" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Instructions */}
              <div className="space-y-2">
                <Label htmlFor="custom-instructions">
                  Custom Instructions <span className="text-muted-foreground">(Optional)</span>
                </Label>
                <Textarea
                  id="custom-instructions"
                  placeholder="Add any specific requirements or focus areas for the diagram..."
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  Provide additional context to help generate a more accurate diagram
                </p>
              </div>
            </div>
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
