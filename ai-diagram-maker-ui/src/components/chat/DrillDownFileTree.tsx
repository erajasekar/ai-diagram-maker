"use client";

import { useState, useMemo } from "react";
import { ChevronRight, File, Folder, Home, Check, X, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { TreeNode, formatFileSize } from "@/lib/github-utils";
import { Button } from "@/components/ui/button";

interface DrillDownFileTreeProps {
  tree: TreeNode[];
  selectedPaths: Set<string>;
  excludedPaths: Set<string>;
  onSelectionChange: (selected: Set<string>, excluded: Set<string>) => void;
  className?: string;
}

interface BreadcrumbItem {
  name: string;
  path: string | null; // null for root
}

/**
 * Get all child paths recursively (files only)
 */
function getAllChildFilePaths(node: TreeNode): string[] {
  const paths: string[] = [];
  
  if (node.type === "file") {
    paths.push(node.path);
  } else if (node.children) {
    for (const child of node.children) {
      paths.push(...getAllChildFilePaths(child));
    }
  }
  
  return paths;
}

/**
 * Find node by path in tree
 */
function findNodeByPath(tree: TreeNode[], path: string): TreeNode | null {
  for (const node of tree) {
    if (node.path === path) {
      return node;
    }
    if (node.children) {
      const found = findNodeByPath(node.children, path);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Get children of a specific path, or root if path is null
 */
function getChildrenAtPath(tree: TreeNode[], path: string | null): TreeNode[] {
  if (path === null) {
    return tree;
  }
  
  const node = findNodeByPath(tree, path);
  return node?.children || [];
}

export function DrillDownFileTree({
  tree,
  selectedPaths,
  excludedPaths,
  onSelectionChange,
  className,
}: DrillDownFileTreeProps) {
  const [currentPath, setCurrentPath] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { name: "Repository", path: null }
  ]);

  // Get current directory contents
  const currentItems = useMemo(() => {
    return getChildrenAtPath(tree, currentPath);
  }, [tree, currentPath]);

  // Calculate selection state for each item
  const getItemState = (node: TreeNode): "selected" | "excluded" | "partial" | "none" => {
    if (node.type === "file") {
      if (selectedPaths.has(node.path)) return "selected";
      if (excludedPaths.has(node.path)) return "excluded";
      return "none";
    } else {
      // Directory - check children
      const childPaths = getAllChildFilePaths(node);
      const selectedCount = childPaths.filter(p => selectedPaths.has(p)).length;
      const excludedCount = childPaths.filter(p => excludedPaths.has(p)).length;
      
      if (selectedCount === childPaths.length) return "selected";
      if (excludedCount === childPaths.length) return "excluded";
      if (selectedCount > 0 || excludedCount > 0) return "partial";
      return "none";
    }
  };

  const handleNavigate = (node: TreeNode) => {
    if (node.type === "directory") {
      setCurrentPath(node.path);
      setBreadcrumbs([...breadcrumbs, { name: node.name, path: node.path }]);
    }
  };

  const handleBreadcrumbClick = (index: number) => {
    const item = breadcrumbs[index];
    setCurrentPath(item.path);
    setBreadcrumbs(breadcrumbs.slice(0, index + 1));
  };

  const handleInclude = (node: TreeNode) => {
    const newSelected = new Set(selectedPaths);
    const newExcluded = new Set(excludedPaths);

    if (node.type === "file") {
      newSelected.add(node.path);
      newExcluded.delete(node.path);
    } else {
      // Add all child files to selected
      const childPaths = getAllChildFilePaths(node);
      childPaths.forEach(p => {
        newSelected.add(p);
        newExcluded.delete(p);
      });
    }

    onSelectionChange(newSelected, newExcluded);
  };

  const handleExclude = (node: TreeNode) => {
    const newSelected = new Set(selectedPaths);
    const newExcluded = new Set(excludedPaths);

    if (node.type === "file") {
      newExcluded.add(node.path);
      newSelected.delete(node.path);
    } else {
      // Add all child files to excluded
      const childPaths = getAllChildFilePaths(node);
      childPaths.forEach(p => {
        newExcluded.add(p);
        newSelected.delete(p);
      });
    }

    onSelectionChange(newSelected, newExcluded);
  };

  const handleToggle = (node: TreeNode) => {
    const state = getItemState(node);
    
    // Cycle through: none -> included -> excluded -> included -> ...
    if (state === "none") {
      handleInclude(node);
    } else if (state === "selected") {
      handleExclude(node);
    } else if (state === "excluded") {
      handleInclude(node);
    } else if (state === "partial") {
      // For partial state, include all
      handleInclude(node);
    }
  };

  // Calculate totals
  const totalFiles = useMemo(() => {
    const getAllFiles = (nodes: TreeNode[]): number => {
      return nodes.reduce((count, node) => {
        if (node.type === "file") return count + 1;
        return count + (node.children ? getAllFiles(node.children) : 0);
      }, 0);
    };
    return getAllFiles(tree);
  }, [tree]);

  return (
    <div className={cn("space-y-3", className)}>
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-1 px-2 py-2 bg-muted/30 rounded-lg border border-border overflow-x-auto">
        {breadcrumbs.map((crumb, index) => (
          <div key={index} className="flex items-center gap-1 flex-shrink-0">
            {index === 0 ? (
              <button
                onClick={() => handleBreadcrumbClick(index)}
                className={cn(
                  "flex items-center gap-1.5 px-2 py-1 rounded hover:bg-accent transition-colors text-sm",
                  index === breadcrumbs.length - 1 ? "font-semibold text-foreground" : "text-muted-foreground"
                )}
              >
                <Home className="w-3.5 h-3.5" />
                <span>{crumb.name}</span>
              </button>
            ) : (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                <button
                  onClick={() => handleBreadcrumbClick(index)}
                  className={cn(
                    "px-2 py-1 rounded hover:bg-accent transition-colors text-sm",
                    index === breadcrumbs.length - 1 ? "font-semibold text-foreground" : "text-muted-foreground"
                  )}
                >
                  {crumb.name}
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Stats Bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-muted/50 rounded-lg border border-border">
        <span className="text-sm font-medium">
          {selectedPaths.size} included • {excludedPaths.size} excluded • {totalFiles} total
        </span>
      </div>

      {/* File/Directory List */}
      <div className="border border-border rounded-lg overflow-hidden">
        <div className="max-h-[400px] overflow-y-auto">
          {currentItems.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No files or directories found
            </div>
          ) : (
            <div className="divide-y divide-border">
              {currentItems.map((node) => {
                const state = getItemState(node);
                const isDirectory = node.type === "directory";
                
                // Determine state display
                const getStateConfig = () => {
                  switch (state) {
                    case "selected":
                      return {
                        label: "Included",
                        icon: Check,
                        bgColor: "bg-green-50 dark:bg-green-950/20",
                        badgeColor: "bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-400",
                        buttonText: "Exclude",
                        buttonIcon: X,
                        buttonColor: "hover:bg-red-100 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-400"
                      };
                    case "excluded":
                      return {
                        label: "Excluded",
                        icon: X,
                        bgColor: "bg-red-50 dark:bg-red-950/20",
                        badgeColor: "bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400",
                        buttonText: "Include",
                        buttonIcon: Check,
                        buttonColor: "hover:bg-green-100 dark:hover:bg-green-950/30 hover:text-green-700 dark:hover:text-green-400"
                      };
                    case "partial":
                      return {
                        label: "Partial",
                        icon: Minus,
                        bgColor: "bg-yellow-50 dark:bg-yellow-950/20",
                        badgeColor: "bg-yellow-100 dark:bg-yellow-900/50 text-yellow-700 dark:text-yellow-400",
                        buttonText: "Include All",
                        buttonIcon: Check,
                        buttonColor: "hover:bg-green-100 dark:hover:bg-green-950/30 hover:text-green-700 dark:hover:text-green-400"
                      };
                    default: // "none"
                      return {
                        label: "Not Set",
                        icon: Minus,
                        bgColor: "",
                        badgeColor: "bg-muted text-muted-foreground",
                        buttonText: "Include",
                        buttonIcon: Check,
                        buttonColor: "hover:bg-green-100 dark:hover:bg-green-950/30 hover:text-green-700 dark:hover:text-green-400"
                      };
                  }
                };

                const stateConfig = getStateConfig();
                const StateIcon = stateConfig.icon;
                const ButtonIcon = stateConfig.buttonIcon;
                
                return (
                  <div
                    key={node.path}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 hover:bg-accent/50 transition-colors",
                      stateConfig.bgColor
                    )}
                  >
                    {/* State Badge */}
                    <div className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded text-xs font-medium flex-shrink-0 min-w-[90px]",
                      stateConfig.badgeColor
                    )}>
                      <StateIcon className="w-3 h-3" />
                      <span>{stateConfig.label}</span>
                    </div>

                    {/* Icon and Name */}
                    <div 
                      className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer"
                      onClick={() => isDirectory && handleNavigate(node)}
                    >
                      {isDirectory ? (
                        <Folder className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      ) : (
                        <File className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      )}
                      <span className="text-sm truncate">{node.name}</span>
                      {!isDirectory && node.size !== undefined && (
                        <span className="text-xs text-muted-foreground ml-auto flex-shrink-0">
                          {formatFileSize(node.size)}
                        </span>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggle(node)}
                        className={cn("h-7 px-3 text-xs", stateConfig.buttonColor)}
                      >
                        <ButtonIcon className="w-3.5 h-3.5 mr-1" />
                        {stateConfig.buttonText}
                      </Button>
                      {isDirectory && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleNavigate(node)}
                          className="h-7 px-2"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
