import { TreeNode } from "./github-utils";

/**
 * Find node by path in tree
 */
export function findNodeByPath(tree: TreeNode[], path: string): TreeNode | null {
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
 * Get all child file paths recursively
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
 * Check if all files in a directory are selected
 */
function areAllFilesInDirSelected(
  node: TreeNode,
  selectedPaths: Set<string>
): boolean {
  const childPaths = getAllChildFilePaths(node);
  return childPaths.length > 0 && childPaths.every(p => selectedPaths.has(p));
}

/**
 * Get parent directory path
 */
export function getParentPath(path: string): string | null {
  const parts = path.split("/");
  if (parts.length <= 1) return null;
  return parts.slice(0, -1).join("/");
}

/**
 * Generate smart glob patterns for include/exclude
 * 
 * Strategy:
 * 1. For directories where all files are selected, use directory pattern (e.g., "src/**")
 * 2. For individual files, use exact paths
 * 3. Optimize by finding common patterns
 */
export function generateGlobPatterns(
  tree: TreeNode[],
  selectedPaths: Set<string>,
  excludedPaths: Set<string>
): { includePatterns: string[]; excludePatterns: string[] } {
  const includePatterns: string[] = [];
  const excludePatterns: string[] = [];
  
  // Track which paths we've already covered
  const coveredSelected = new Set<string>();
  const coveredExcluded = new Set<string>();

  // Helper to find all directories in tree
  const getAllDirectories = (nodes: TreeNode[]): TreeNode[] => {
    const dirs: TreeNode[] = [];
    for (const node of nodes) {
      if (node.type === "directory") {
        dirs.push(node);
        if (node.children) {
          dirs.push(...getAllDirectories(node.children));
        }
      }
    }
    return dirs;
  };

  const allDirectories = getAllDirectories(tree);

  // Sort directories by depth (deepest first) to optimize patterns
  allDirectories.sort((a, b) => {
    const depthA = a.path.split("/").length;
    const depthB = b.path.split("/").length;
    return depthB - depthA;
  });

  // Process selected paths - find directories where all files are selected
  for (const dir of allDirectories) {
    if (areAllFilesInDirSelected(dir, selectedPaths)) {
      const childPaths = getAllChildFilePaths(dir);
      
      // Check if any child is already covered
      const alreadyCovered = childPaths.some(p => coveredSelected.has(p));
      if (!alreadyCovered) {
        // Use directory pattern
        includePatterns.push(`${dir.path}/**`);
        childPaths.forEach(p => coveredSelected.add(p));
      }
    }
  }

  // Add remaining individual files
  for (const path of selectedPaths) {
    if (!coveredSelected.has(path)) {
      includePatterns.push(path);
      coveredSelected.add(path);
    }
  }

  // Process excluded paths - find directories where all files are excluded
  for (const dir of allDirectories) {
    const childPaths = getAllChildFilePaths(dir);
    const allExcluded = childPaths.length > 0 && childPaths.every(p => excludedPaths.has(p));
    
    if (allExcluded) {
      const alreadyCovered = childPaths.some(p => coveredExcluded.has(p));
      if (!alreadyCovered) {
        // Use directory pattern
        excludePatterns.push(`${dir.path}/**`);
        childPaths.forEach(p => coveredExcluded.add(p));
      }
    }
  }

  // Add remaining individual excluded files
  for (const path of excludedPaths) {
    if (!coveredExcluded.has(path)) {
      excludePatterns.push(path);
      coveredExcluded.add(path);
    }
  }

  return {
    includePatterns: includePatterns.sort(),
    excludePatterns: excludePatterns.sort(),
  };
}

/**
 * Format patterns for display (comma-separated)
 */
export function formatPatternsForDisplay(patterns: string[]): string {
  if (patterns.length === 0) return "None";
  
  // Group by type for better readability
  const directories = patterns.filter(p => p.endsWith("/**"));
  const files = patterns.filter(p => !p.endsWith("/**"));
  
  const formatted: string[] = [];
  
  if (directories.length > 0) {
    formatted.push(...directories);
  }
  
  if (files.length > 0) {
    // If there are many files, show count instead
    if (files.length > 5) {
      formatted.push(`${files.length} individual files`);
    } else {
      formatted.push(...files);
    }
  }
  
  return formatted.join(", ");
}

/**
 * Get pattern summary for display
 */
export function getPatternSummary(patterns: string[]): string {
  if (patterns.length === 0) return "None";
  
  const directories = patterns.filter(p => p.endsWith("/**")).length;
  const files = patterns.filter(p => !p.endsWith("/**")).length;
  
  const parts: string[] = [];
  if (directories > 0) parts.push(`${directories} ${directories === 1 ? 'directory' : 'directories'}`);
  if (files > 0) parts.push(`${files} ${files === 1 ? 'file' : 'files'}`);
  
  return parts.join(", ");
}
