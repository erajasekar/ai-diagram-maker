"use client";

import { useState, useMemo } from "react";
import { ChevronRight, ChevronDown, File, Folder, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { TreeNode, formatFileSize } from "@/lib/github-utils";
import { Checkbox } from "@/components/ui/checkbox";

interface GitHubFileTreeProps {
  tree: TreeNode[];
  selectedPaths: Set<string>;
  onSelectionChange: (paths: Set<string>) => void;
  className?: string;
}

interface TreeItemProps {
  node: TreeNode;
  level: number;
  selectedPaths: Set<string>;
  onToggle: (path: string) => void;
  onExpand: (path: string) => void;
  expandedPaths: Set<string>;
}

function TreeItem({
  node,
  level,
  selectedPaths,
  onToggle,
  onExpand,
  expandedPaths,
}: TreeItemProps) {
  const isExpanded = expandedPaths.has(node.path);
  const isSelected = selectedPaths.has(node.path);
  const isDirectory = node.type === "directory";

  // Calculate if directory is partially selected
  const isPartiallySelected = useMemo(() => {
    if (!isDirectory || !node.children) return false;
    
    const childPaths = getAllChildPaths(node);
    const selectedChildCount = childPaths.filter((p) => selectedPaths.has(p)).length;
    
    return selectedChildCount > 0 && selectedChildCount < childPaths.length;
  }, [isDirectory, node, selectedPaths]);

  const handleCheckboxChange = (checked: boolean) => {
    onToggle(node.path);
  };

  const handleExpand = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDirectory) {
      onExpand(node.path);
    }
  };

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-accent/50 cursor-pointer transition-colors",
          isSelected && "bg-accent/30"
        )}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
      >
        {/* Expand/Collapse Icon */}
        {isDirectory ? (
          <button
            onClick={handleExpand}
            className="flex-shrink-0 w-4 h-4 flex items-center justify-center hover:bg-accent rounded"
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
            )}
          </button>
        ) : (
          <div className="w-4 h-4 flex-shrink-0" />
        )}

        {/* Checkbox */}
        <Checkbox
          checked={isSelected}
          onCheckedChange={handleCheckboxChange}
          className="flex-shrink-0"
          data-indeterminate={isPartiallySelected}
        />

        {/* Icon */}
        <div className="flex-shrink-0">
          {isDirectory ? (
            isExpanded ? (
              <FolderOpen className="w-4 h-4 text-blue-500" />
            ) : (
              <Folder className="w-4 h-4 text-blue-500" />
            )
          ) : (
            <File className="w-4 h-4 text-muted-foreground" />
          )}
        </div>

        {/* Name and Size */}
        <div className="flex-1 flex items-center justify-between min-w-0">
          <span className="text-sm truncate">{node.name}</span>
          {!isDirectory && node.size !== undefined && (
            <span className="text-xs text-muted-foreground ml-2 flex-shrink-0">
              {formatFileSize(node.size)}
            </span>
          )}
        </div>
      </div>

      {/* Children */}
      {isDirectory && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeItem
              key={child.path}
              node={child}
              level={level + 1}
              selectedPaths={selectedPaths}
              onToggle={onToggle}
              onExpand={onExpand}
              expandedPaths={expandedPaths}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Get all child paths recursively
 */
function getAllChildPaths(node: TreeNode): string[] {
  const paths: string[] = [];
  
  if (node.type === "file") {
    paths.push(node.path);
  } else if (node.children) {
    for (const child of node.children) {
      paths.push(...getAllChildPaths(child));
    }
  }
  
  return paths;
}

/**
 * Get all file paths from tree
 */
function getAllFilePaths(tree: TreeNode[]): string[] {
  const paths: string[] = [];
  
  for (const node of tree) {
    paths.push(...getAllChildPaths(node));
  }
  
  return paths;
}

export function GitHubFileTree({
  tree,
  selectedPaths,
  onSelectionChange,
  className,
}: GitHubFileTreeProps) {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());

  const handleToggle = (path: string) => {
    const node = findNodeByPath(tree, path);
    if (!node) return;

    const newSelection = new Set(selectedPaths);

    if (node.type === "directory") {
      // Toggle all children
      const childPaths = getAllChildPaths(node);
      const allSelected = childPaths.every((p) => selectedPaths.has(p));

      if (allSelected) {
        // Deselect all children
        childPaths.forEach((p) => newSelection.delete(p));
      } else {
        // Select all children
        childPaths.forEach((p) => newSelection.add(p));
      }
    } else {
      // Toggle single file
      if (selectedPaths.has(path)) {
        newSelection.delete(path);
      } else {
        newSelection.add(path);
      }
    }

    onSelectionChange(newSelection);
  };

  const handleExpand = (path: string) => {
    const newExpanded = new Set(expandedPaths);
    if (expandedPaths.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedPaths(newExpanded);
  };

  const handleSelectAll = () => {
    const allPaths = getAllFilePaths(tree);
    onSelectionChange(new Set(allPaths));
  };

  const handleDeselectAll = () => {
    onSelectionChange(new Set());
  };

  const allFilePaths = useMemo(() => getAllFilePaths(tree), [tree]);
  const allSelected = allFilePaths.length > 0 && allFilePaths.every((p) => selectedPaths.has(p));

  return (
    <div className={cn("space-y-2", className)}>
      {/* Select All / Deselect All */}
      <div className="flex items-center justify-between px-2 py-1 border-b border-border">
        <span className="text-sm font-medium">
          {selectedPaths.size} of {allFilePaths.length} files selected
        </span>
        <div className="flex gap-2">
          <button
            onClick={handleSelectAll}
            disabled={allSelected}
            className="text-xs text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Select All
          </button>
          <span className="text-xs text-muted-foreground">|</span>
          <button
            onClick={handleDeselectAll}
            disabled={selectedPaths.size === 0}
            className="text-xs text-primary hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Deselect All
          </button>
        </div>
      </div>

      {/* Tree */}
      <div className="max-h-[400px] overflow-y-auto">
        {tree.map((node) => (
          <TreeItem
            key={node.path}
            node={node}
            level={0}
            selectedPaths={selectedPaths}
            onToggle={handleToggle}
            onExpand={handleExpand}
            expandedPaths={expandedPaths}
          />
        ))}
      </div>
    </div>
  );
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
