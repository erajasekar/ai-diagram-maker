/**
 * Smart file selection utilities for automatically including/excluding files
 * based on common patterns and best practices
 */

import { GitHubTreeItem } from "./github-utils";
import { shouldExcludeByDefault } from "@/config/default-exclusions";

export interface SmartSelectionResult {
  selectedPaths: Set<string>;
  excludedPaths: Set<string>;
  stats: {
    totalFiles: number;
    selectedFiles: number;
    excludedFiles: number;
    excludedByPattern: Map<string, number>; // pattern -> count
  };
}

/**
 * Apply smart default selection to repository files
 * Automatically excludes hidden files, dependencies, build artifacts, etc.
 * 
 * @param items - All files and directories from the repository
 * @returns Selection result with selected and excluded paths
 */
export function applySmartDefaultSelection(
  items: GitHubTreeItem[]
): SmartSelectionResult {
  const selectedPaths = new Set<string>();
  const excludedPaths = new Set<string>();
  const excludedByPattern = new Map<string, number>();
  
  let totalFiles = 0;
  let selectedFiles = 0;
  let excludedFiles = 0;

  // Process only files (blobs), not directories
  const files = items.filter((item) => item.type === "blob");
  totalFiles = files.length;

  for (const file of files) {
    const path = file.path;
    
    // Check if file should be excluded by default patterns
    if (shouldExcludeByDefault(path)) {
      excludedPaths.add(path);
      excludedFiles++;
      
      // Track which pattern caused the exclusion (for debugging/stats)
      const matchedPattern = getMatchingExclusionPattern(path);
      if (matchedPattern) {
        excludedByPattern.set(
          matchedPattern,
          (excludedByPattern.get(matchedPattern) || 0) + 1
        );
      }
    } else {
      // Include the file by default
      selectedPaths.add(path);
      selectedFiles++;
    }
  }

  return {
    selectedPaths,
    excludedPaths,
    stats: {
      totalFiles,
      selectedFiles,
      excludedFiles,
      excludedByPattern,
    },
  };
}

/**
 * Get the specific exclusion pattern that matches a given path
 * Used for debugging and statistics
 */
function getMatchingExclusionPattern(path: string): string | null {
  // Check for hidden files/directories first
  const pathParts = path.split("/");
  if (pathParts.some((part) => part.startsWith("."))) {
    return ".*";
  }

  // Import patterns dynamically to avoid circular dependencies
  const { DEFAULT_EXCLUSION_PATTERNS } = require("@/config/default-exclusions");
  
  for (const { pattern } of DEFAULT_EXCLUSION_PATTERNS) {
    const regexPattern = pattern
      .replace(/\./g, "\\.")
      .replace(/\*\*/g, "DOUBLESTAR")
      .replace(/\*/g, "[^/]*")
      .replace(/DOUBLESTAR/g, ".*")
      .replace(/\?/g, ".");
    
    const regex = new RegExp(`^${regexPattern}$`);
    if (regex.test(path)) {
      return pattern;
    }
  }

  return null;
}

/**
 * Format selection statistics for display
 */
export function formatSelectionStats(stats: SmartSelectionResult["stats"]): string {
  const { totalFiles, selectedFiles, excludedFiles } = stats;
  const percentage = totalFiles > 0 
    ? Math.round((selectedFiles / totalFiles) * 100) 
    : 0;
  
  return `${selectedFiles} of ${totalFiles} files selected (${percentage}%)`;
}

/**
 * Get a summary of excluded files by category
 */
export function getExclusionSummary(
  stats: SmartSelectionResult["stats"]
): Array<{ pattern: string; count: number }> {
  return Array.from(stats.excludedByPattern.entries())
    .map(([pattern, count]) => ({ pattern, count }))
    .sort((a, b) => b.count - a.count) // Sort by count descending
    .slice(0, 5); // Top 5 patterns
}

/**
 * Check if a specific path would be excluded by smart defaults
 * Useful for UI feedback
 */
export function wouldBeExcluded(path: string): boolean {
  return shouldExcludeByDefault(path);
}

/**
 * Validate that the selection includes at least some files
 * Returns an error message if selection is invalid
 */
export function validateSelection(
  selectedPaths: Set<string>
): string | null {
  if (selectedPaths.size === 0) {
    return "No files selected. Please select at least one file to generate a diagram.";
  }
  
  // Could add more validation rules here
  // e.g., check for minimum file count, file types, etc.
  
  return null;
}
