/**
 * GitHub API Service
 * 
 * Provides functions to interact with GitHub REST API for:
 * - Listing user repositories
 * - Getting repository metadata
 * - Listing branches
 * - Fetching file contents
 * - Testing repository access
 * 
 * Handles:
 * - Rate limiting
 * - Error responses
 * - Authentication with access tokens
 */

import {
  GitHubRepository,
  GitHubBranch,
  GitHubContent,
  GitHubRateLimitResponse,
  GitHubRateLimit,
  GitHubAPIError,
  RepositoryAccessTestResult,
  Repository,
} from '@/types/source-control';
import { upsertSourceControlRepository } from '@/prisma/sourceControlFunctions';

// GitHub API base URL
const GITHUB_API_BASE = 'https://api.github.com';

// Default headers for GitHub API requests
const DEFAULT_HEADERS = {
  'Accept': 'application/vnd.github.v3+json',
  'User-Agent': 'AI-Diagram-Maker',
};

/**
 * Parse rate limit from response headers
 */
function parseRateLimit(headers: Headers): GitHubRateLimit {
  return {
    limit: parseInt(headers.get('X-RateLimit-Limit') || '0', 10),
    remaining: parseInt(headers.get('X-RateLimit-Remaining') || '0', 10),
    reset: parseInt(headers.get('X-RateLimit-Reset') || '0', 10),
    used: parseInt(headers.get('X-RateLimit-Used') || '0', 10),
    resource: 'core',
  };
}

/**
 * Make an authenticated request to GitHub API
 * 
 * @param accessToken - GitHub access token
 * @param path - API endpoint path (e.g., '/user/repos')
 * @param options - Fetch options
 * @returns Response data and rate limit info
 * @throws {GitHubAPIError} If request fails
 */
async function githubRequest<T>(
  accessToken: string,
  path: string,
  options?: RequestInit
): Promise<{ data: T; rateLimit: GitHubRateLimit }> {
  const url = path.startsWith('http') ? path : `${GITHUB_API_BASE}${path}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...DEFAULT_HEADERS,
        'Authorization': `Bearer ${accessToken}`,
        ...options?.headers,
      },
    });

    const rateLimit = parseRateLimit(response.headers);

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText };
      }

      console.error('GitHub API error:', {
        status: response.status,
        path,
        error: errorData,
        rateLimit,
      });

      // Handle specific error cases
      if (response.status === 401) {
        throw new GitHubAPIError(
          'GitHub access token is invalid or has been revoked. Please reconnect your account.',
          'INVALID_TOKEN',
          401,
          rateLimit
        );
      }

      if (response.status === 403) {
        // Check if rate limited
        if (rateLimit.remaining === 0) {
          const resetDate = new Date(rateLimit.reset * 1000);
          throw new GitHubAPIError(
            `GitHub API rate limit exceeded. Resets at ${resetDate.toLocaleTimeString()}.`,
            'RATE_LIMIT_EXCEEDED',
            403,
            rateLimit
          );
        }

        throw new GitHubAPIError(
          errorData.message || 'Access forbidden. You may not have permission to access this resource.',
          'FORBIDDEN',
          403,
          rateLimit
        );
      }

      if (response.status === 404) {
        throw new GitHubAPIError(
          errorData.message || 'Resource not found. The repository may have been deleted or you may not have access.',
          'NOT_FOUND',
          404,
          rateLimit
        );
      }

      throw new GitHubAPIError(
        errorData.message || `GitHub API request failed with status ${response.status}`,
        'API_ERROR',
        response.status,
        rateLimit,
        errorData
      );
    }

    const data = await response.json();

    return { data: data as T, rateLimit };
  } catch (error) {
    if (error instanceof GitHubAPIError) {
      throw error;
    }

    console.error('GitHub API request failed:', error);
    throw new GitHubAPIError(
      error instanceof Error ? error.message : 'GitHub API request failed',
      'NETWORK_ERROR',
      0,
      undefined,
      error
    );
  }
}

/**
 * List installation repositories (for GitHub App tokens)
 * 
 * Fetches all repositories that the GitHub App installation has access to.
 * This is the correct endpoint to use with installation access tokens.
 * 
 * @param accessToken - GitHub App installation access token
 * @param options - Listing options
 * @returns List of repositories with pagination info
 * @throws {GitHubAPIError} If request fails
 * 
 * @example
 * const result = await listInstallationRepositories(installationToken, { 
 *   perPage: 100 
 * })
 */
export async function listInstallationRepositories(
  accessToken: string,
  options?: {
    perPage?: number;
    page?: number;
  }
): Promise<{
  repositories: GitHubRepository[];
  rateLimit: GitHubRateLimit;
  hasMore: boolean;
}> {
  const params = new URLSearchParams({
    per_page: (options?.perPage || 100).toString(),
    page: (options?.page || 1).toString(),
  });

  const { data, rateLimit } = await githubRequest<{
    total_count: number;
    repositories: GitHubRepository[];
  }>(
    accessToken,
    `/installation/repositories?${params.toString()}`
  );

  const hasMore = data.repositories.length === (options?.perPage || 100);

  return {
    repositories: data.repositories,
    rateLimit,
    hasMore,
  };
}

/**
 * List user's repositories (for OAuth user tokens)
 * 
 * Fetches all repositories (public and private) that the user has access to.
 * Use this with OAuth user access tokens, not GitHub App installation tokens.
 * For GitHub App installation tokens, use listInstallationRepositories instead.
 * 
 * @param accessToken - GitHub OAuth user access token
 * @param options - Listing options
 * @returns List of repositories with pagination info
 * @throws {GitHubAPIError} If request fails
 * 
 * @example
 * const result = await listUserRepositories(userToken, { 
 *   type: 'all',
 *   sort: 'updated',
 *   perPage: 100 
 * })
 */
export async function listUserRepositories(
  accessToken: string,
  options?: {
    type?: 'all' | 'owner' | 'public' | 'private' | 'member';
    sort?: 'created' | 'updated' | 'pushed' | 'full_name';
    direction?: 'asc' | 'desc';
    perPage?: number;
    page?: number;
  }
): Promise<{
  repositories: GitHubRepository[];
  rateLimit: GitHubRateLimit;
  hasMore: boolean;
}> {
  const params = new URLSearchParams({
    type: options?.type || 'all',
    sort: options?.sort || 'updated',
    direction: options?.direction || 'desc',
    per_page: (options?.perPage || 100).toString(),
    page: (options?.page || 1).toString(),
  });

  const { data, rateLimit } = await githubRequest<GitHubRepository[]>(
    accessToken,
    `/user/repos?${params.toString()}`
  );

  const hasMore = data.length === (options?.perPage || 100);

  return {
    repositories: data,
    rateLimit,
    hasMore,
  };
}

/**
 * Get repository metadata
 * 
 * Fetches detailed information about a specific repository.
 * 
 * @param accessToken - GitHub access token
 * @param owner - Repository owner username
 * @param repo - Repository name
 * @returns Repository metadata
 * @throws {GitHubAPIError} If request fails or repository not found
 * 
 * @example
 * const repo = await getRepositoryMetadata(token, 'octocat', 'Hello-World')
 */
export async function getRepositoryMetadata(
  accessToken: string,
  owner: string,
  repo: string
): Promise<{
  repository: GitHubRepository;
  rateLimit: GitHubRateLimit;
}> {
  const { data, rateLimit } = await githubRequest<GitHubRepository>(
    accessToken,
    `/repos/${owner}/${repo}`
  );

  return {
    repository: data,
    rateLimit,
  };
}

/**
 * List branches for a repository
 * 
 * @param accessToken - GitHub access token
 * @param owner - Repository owner username
 * @param repo - Repository name
 * @param options - Listing options
 * @returns List of branches
 * @throws {GitHubAPIError} If request fails
 * 
 * @example
 * const result = await listBranches(token, 'octocat', 'Hello-World')
 */
export async function listBranches(
  accessToken: string,
  owner: string,
  repo: string,
  options?: {
    protected?: boolean;
    perPage?: number;
    page?: number;
  }
): Promise<{
  branches: GitHubBranch[];
  rateLimit: GitHubRateLimit;
  hasMore: boolean;
}> {
  const params = new URLSearchParams({
    per_page: (options?.perPage || 100).toString(),
    page: (options?.page || 1).toString(),
  });

  if (options?.protected !== undefined) {
    params.set('protected', options.protected.toString());
  }

  const { data, rateLimit } = await githubRequest<GitHubBranch[]>(
    accessToken,
    `/repos/${owner}/${repo}/branches?${params.toString()}`
  );

  const hasMore = data.length === (options?.perPage || 100);

  return {
    branches: data,
    rateLimit,
    hasMore,
  };
}

/**
 * Get file or directory contents from a repository
 * 
 * @param accessToken - GitHub access token
 * @param owner - Repository owner username
 * @param repo - Repository name
 * @param path - File or directory path
 * @param ref - Branch, tag, or commit SHA (defaults to default branch)
 * @returns File contents or directory listing
 * @throws {GitHubAPIError} If request fails
 * 
 * @example
 * const result = await getContents(token, 'octocat', 'Hello-World', 'README.md', 'main')
 * if (result.content.type === 'file' && result.content.content) {
 *   const decoded = Buffer.from(result.content.content, 'base64').toString('utf8')
 * }
 */
export async function getContents(
  accessToken: string,
  owner: string,
  repo: string,
  path: string,
  ref?: string
): Promise<{
  content: GitHubContent | GitHubContent[];
  rateLimit: GitHubRateLimit;
}> {
  const params = new URLSearchParams();
  if (ref) {
    params.set('ref', ref);
  }

  const queryString = params.toString() ? `?${params.toString()}` : '';
  const { data, rateLimit } = await githubRequest<GitHubContent | GitHubContent[]>(
    accessToken,
    `/repos/${owner}/${repo}/contents/${path}${queryString}`
  );

  return {
    content: data,
    rateLimit,
  };
}

/**
 * Test repository access
 * 
 * Verifies that the access token can access a specific repository.
 * Useful for validating tokens before storing repository associations.
 * 
 * @param accessToken - GitHub access token
 * @param owner - Repository owner username
 * @param repo - Repository name
 * @returns Access test result
 * 
 * @example
 * const result = await testRepositoryAccess(token, 'octocat', 'Hello-World')
 * if (result.hasAccess) {
 *   console.log('Access granted to', result.repository.full_name)
 * }
 */
export async function testRepositoryAccess(
  accessToken: string,
  owner: string,
  repo: string
): Promise<RepositoryAccessTestResult> {
  try {
    const { repository } = await getRepositoryMetadata(accessToken, owner, repo);

    return {
      hasAccess: true,
      repository,
    };
  } catch (error) {
    if (error instanceof GitHubAPIError) {

      return {
        hasAccess: false,
        error: error.message,
      };
    }

    return {
      hasAccess: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get current rate limit status
 * 
 * Fetches detailed rate limit information for all API resources.
 * 
 * @param accessToken - GitHub access token
 * @returns Rate limit information
 * @throws {GitHubAPIError} If request fails
 * 
 * @example
 * const limits = await getRateLimit(token)
 * console.log('Core API:', limits.resources.core.remaining, '/', limits.resources.core.limit)
 */
export async function getRateLimit(
  accessToken: string
): Promise<GitHubRateLimitResponse> {
  const { data } = await githubRequest<GitHubRateLimitResponse>(
    accessToken,
    '/rate_limit'
  );

  return data;
}

/**
 * Parse repository full name into owner and repo
 * 
 * @param fullName - Repository full name (e.g., 'octocat/Hello-World')
 * @returns Owner and repo name
 * @throws {Error} If format is invalid
 * 
 * @example
 * const { owner, repo } = parseRepositoryFullName('octocat/Hello-World')
 * // owner = 'octocat', repo = 'Hello-World'
 */
export function parseRepositoryFullName(fullName: string): {
  owner: string;
  repo: string;
} {
  const parts = fullName.split('/');
  
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error(`Invalid repository full name format: ${fullName}. Expected: owner/repo`);
  }

  return {
    owner: parts[0],
    repo: parts[1],
  };
}

/**
 * Sync GitHub repositories to database
 * 
 * Takes a list of repositories from GitHub API and syncs them to the database.
 * Creates new entries or updates existing ones.
 * 
 * @param connectionId - Source control connection ID
 * @param githubRepos - Array of repositories from GitHub API
 * @returns Array of synced repositories from database
 * 
 * @example
 * const { repositories } = await listUserRepositories(token)
 * const synced = await syncRepositoriesToDatabase(connectionId, repositories)
 */
export async function syncRepositoriesToDatabase(
  connectionId: string,
  githubRepos: GitHubRepository[]
): Promise<Repository[]> {
  const syncedRepos: Repository[] = [];

  for (const githubRepo of githubRepos) {
    try {
      const repo = await upsertSourceControlRepository({
        connectionId,
        externalId: githubRepo.id.toString(),
        fullName: githubRepo.full_name,
        defaultBranch: githubRepo.default_branch || 'main',
        isPrivate: githubRepo.private,
        url: githubRepo.html_url,
        metadata: {
          description: githubRepo.description || undefined,
          language: githubRepo.language || undefined,
          stars: githubRepo.stargazers_count,
          forks: githubRepo.forks_count,
          open_issues: githubRepo.open_issues_count,
          size_kb: githubRepo.size,
          pushed_at: githubRepo.pushed_at,
        },
      });

      // Transform to match Repository type
      syncedRepos.push({
        id: repo.id,
        connectionId: repo.connectionId,
        externalId: repo.externalId,
        fullName: repo.fullName,
        defaultBranch: repo.defaultBranch,
        isPrivate: repo.isPrivate,
        url: repo.url,
        metadata: repo.metadata as Record<string, unknown>,
        createdAt: repo.createdAt,
        updatedAt: repo.updatedAt,
      });
    } catch (error) {
      console.error('Failed to sync repository:', githubRepo.full_name, error);
      // Continue syncing other repositories even if one fails
    }
  }

  return syncedRepos;
}

