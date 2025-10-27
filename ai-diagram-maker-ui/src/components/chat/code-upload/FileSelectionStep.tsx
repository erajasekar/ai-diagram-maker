"use client";

import { FileCode, Loader2 } from "lucide-react";
import { DrillDownFileTree } from "../DrillDownFileTree";
import { 
  generateGlobPatterns,
  formatPatternsForDisplay,
  getPatternSummary 
} from "@/lib/glob-pattern-utils";
import { type TreeNode } from "@/lib/github-utils";

interface FileSelectionStepProps {
  treeStructure: TreeNode[];
  selectedPaths: Set<string>;
  excludedPaths: Set<string>;
  onSelectionChange: (selected: Set<string>, excluded: Set<string>) => void;
}

export function FileSelectionStep({ 
  treeStructure, 
  selectedPaths, 
  excludedPaths, 
  onSelectionChange 
}: FileSelectionStepProps) {
  if (treeStructure.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const { includePatterns, excludePatterns } = generateGlobPatterns(
    treeStructure,
    selectedPaths,
    excludedPaths
  );

  return (
    <div className="space-y-4">
      <DrillDownFileTree
        tree={treeStructure}
        selectedPaths={selectedPaths}
        excludedPaths={excludedPaths}
        onSelectionChange={onSelectionChange}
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
                {getPatternSummary(includePatterns)}
              </span>
            </div>
            <div className="text-xs text-muted-foreground pl-4 font-mono break-all">
              {formatPatternsForDisplay(includePatterns)}
            </div>
          </div>
          
          {/* Exclude Patterns */}
          {excludedPaths.size > 0 && (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-xs font-medium text-muted-foreground">Exclude:</span>
                <span className="text-xs text-foreground">
                  {getPatternSummary(excludePatterns)}
                </span>
              </div>
              <div className="text-xs text-muted-foreground pl-4 font-mono break-all">
                {formatPatternsForDisplay(excludePatterns)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
