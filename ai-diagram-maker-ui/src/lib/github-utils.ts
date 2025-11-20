import { Octokit } from "@octokit/rest";

export interface GitHubTreeItem {
  path: string;
  type: "blob" | "tree";
  size?: number;
  sha: string;
  url: string;
}

export interface GitHubRepoInfo {
  owner: string;
  repo: string;
  branch?: string;
}

/**
 * Parse GitHub repository URL to extract owner and repo name
 */
export function parseGitHubUrl(url: string): GitHubRepoInfo | null {
  try {
    // Handle various GitHub URL formats
    const patterns = [
      /github\.com\/([^\/]+)\/([^\/]+?)(?:\.git)?$/,
      /github\.com\/([^\/]+)\/([^\/]+)\/tree\/([^\/]+)/,
      /github\.com\/([^\/]+)\/([^\/]+)/,
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return {
          owner: match[1],
          repo: match[2].replace(/\.git$/, ""),
          branch: match[3] || undefined,
        };
      }
    }

    return null;
  } catch (error) {
    console.error("Error parsing GitHub URL:", error);
    return null;
  }
}

/**
 * Fetch repository tree structure from GitHub
 */
export async function fetchGitHubRepoTree(
  repoInfo: GitHubRepoInfo,
  accessToken?: string
): Promise<GitHubTreeItem[]> {
  console.log('RAJA: Fetching GitHub tree for:', `${repoInfo.owner}/${repoInfo.repo}`);
  console.log('RAJA: Access token provided (length):', accessToken?.length || 0);
  
  const octokit = new Octokit({
    auth: accessToken,
  });

  try {
    // Get default branch if not specified
    let branch = repoInfo.branch;
    if (!branch) {
      const { data: repo } = await octokit.repos.get({
        owner: repoInfo.owner,
        repo: repoInfo.repo,
      });
      branch = repo.default_branch;
    }

    // Get the tree recursively
    const { data: ref } = await octokit.git.getRef({
      owner: repoInfo.owner,
      repo: repoInfo.repo,
      ref: `heads/${branch}`,
    });

    const { data: tree } = await octokit.git.getTree({
      owner: repoInfo.owner,
      repo: repoInfo.repo,
      tree_sha: ref.object.sha,
      recursive: "true",
    });

    console.log('RAJA: Successfully fetched tree with', tree.tree?.length || 0, 'items');

    return (tree.tree || []).map((item) => ({
      path: item.path || "",
      type: item.type as "blob" | "tree",
      size: item.size,
      sha: item.sha || "",
      url: item.url || "",
    }));
  } catch (error) {
    console.error("RAJA: Error fetching GitHub tree:", error);
    
    // Handle specific GitHub API errors
    if (error && typeof error === 'object' && 'status' in error) {
      const status = (error as { status?: number }).status;
      
      if (status === 401) {
        throw new Error('GitHub authentication failed. Your access token may have expired. Please try again.');
      }
      
      if (status === 403) {
        throw new Error('Access denied to this repository. Please verify the repository permissions or reconnect your GitHub account.');
      }
      
      if (status === 404) {
        throw new Error('Repository not found. Please verify the repository URL and that you have access to it.');
      }
    }
    
    throw error;
  }
}

/**
 * Build a hierarchical tree structure from flat GitHub tree items
 */
export interface TreeNode {
  name: string;
  path: string;
  type: "file" | "directory";
  size?: number;
  children?: TreeNode[];
  isExpanded?: boolean;
}

export function buildTreeStructure(items: GitHubTreeItem[]): TreeNode[] {
  const root: TreeNode[] = [];
  const nodeMap = new Map<string, TreeNode>();

  // Sort items by path to ensure parents are processed before children
  const sortedItems = [...items].sort((a, b) => a.path.localeCompare(b.path));

  for (const item of sortedItems) {
    const parts = item.path.split("/");
    const name = parts[parts.length - 1];
    
    const node: TreeNode = {
      name,
      path: item.path,
      type: item.type === "blob" ? "file" : "directory",
      size: item.size,
      children: item.type === "tree" ? [] : undefined,
      isExpanded: false,
    };

    nodeMap.set(item.path, node);

    if (parts.length === 1) {
      // Root level item
      root.push(node);
    } else {
      // Find parent
      const parentPath = parts.slice(0, -1).join("/");
      const parent = nodeMap.get(parentPath);
      
      if (parent && parent.children) {
        parent.children.push(node);
      }
    }
  }

  return root;
}

/**
 * Calculate total size of selected files
 */
export function calculateTotalSize(
  selectedPaths: Set<string>,
  treeItems: GitHubTreeItem[]
): number {
  let totalSize = 0;
  
  for (const path of selectedPaths) {
    const item = treeItems.find((i) => i.path === path && i.type === "blob");
    if (item && item.size) {
      totalSize += item.size;
    }
  }
  
  return totalSize;
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

/**
 * Get file extension from path
 */
export function getFileExtension(path: string): string {
  const parts = path.split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

/**
 * Check if path matches any of the patterns
 */
export function matchesPattern(path: string, patterns: string[]): boolean {
  if (patterns.length === 0) return false;
  
  return patterns.some((pattern) => {
    // Convert glob pattern to regex
    const regexPattern = pattern
      .replace(/\./g, "\\.")
      .replace(/\*/g, ".*")
      .replace(/\?/g, ".");
    
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(path);
  });
}
