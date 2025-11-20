/**
 * Type definitions for source control integration
 * 
 * Supports: GitHub App installation, GitHub OAuth (legacy), repository management, and workspace associations
 */

// ============================================================================
// GitHub App Types (Primary approach)
// ============================================================================

export interface GitHubAppInstallationState {
  userId: string;
  workspaceId?: string;
  returnUrl?: string;
  nonce: string;
  createdAt: string;
  expiresAt: string; // 10-minute expiration
}

export interface GitHubAppCallbackParams {
  installation_id: string;
  setup_action: 'install' | 'update' | 'request';
  state: string;
}

export interface GitHubAppInstallation {
  id: number;
  account: {
    login: string;
    id: number;
    avatar_url: string;
    type: 'User' | 'Organization';
    html_url: string;
  };
  repository_selection: 'all' | 'selected';
  access_tokens_url: string;
  repositories_url: string;
  html_url: string;
  app_id: number;
  app_slug: string;
  target_id: number;
  target_type: 'User' | 'Organization';
  permissions: {
    contents?: 'read' | 'write';
    metadata?: 'read' | 'write';
    [key: string]: string | undefined;
  };
  events: string[];
  created_at: string;
  updated_at: string;
  single_file_name: string | null;
  suspended_by: null | { login: string };
  suspended_at: string | null;
}

export interface GitHubAppInstallationToken {
  token: string;
  expires_at: string;
  permissions: Record<string, string>;
  repository_selection: 'all' | 'selected';
}

export interface GitHubAppJWTPayload {
  iat: number; // Issued at (current time)
  exp: number; // Expiration (10 minutes from now)
  iss: number; // Issuer (GitHub App ID - must be integer)
}

// GitHub Webhook Event Types
export interface GitHubWebhookInstallationEvent {
  action: 'created' | 'deleted' | 'suspend' | 'unsuspend' | 'new_permissions_accepted';
  installation: GitHubAppInstallation;
  repositories?: Array<{
    id: number;
    name: string;
    full_name: string;
    private: boolean;
  }>;
  sender: {
    login: string;
    id: number;
    type: string;
  };
}

export interface GitHubWebhookInstallationRepositoriesEvent {
  action: 'added' | 'removed';
  installation: GitHubAppInstallation;
  repositories_added?: Array<{
    id: number;
    name: string;
    full_name: string;
    private: boolean;
  }>;
  repositories_removed?: Array<{
    id: number;
    name: string;
    full_name: string;
    private: boolean;
  }>;
  sender: {
    login: string;
    id: number;
  };
}

export type GitHubWebhookEvent = 
  | GitHubWebhookInstallationEvent 
  | GitHubWebhookInstallationRepositoriesEvent;

// ============================================================================
// GitHub OAuth Types (Legacy - for backward compatibility)
// ============================================================================

export interface GitHubOAuthInitiateParams {
  workspaceId?: string; // Optional: associate connection with workspace after OAuth
  redirectUrl?: string; // Optional: custom redirect after OAuth completion
}

export interface GitHubOAuthState {
  userId: string;
  workspaceId?: string;
  redirectUrl?: string;
  nonce: string;
  createdAt: string;
}

export interface GitHubOAuthCallbackParams {
  code: string;
  state: string;
}

export interface GitHubAccessTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
}

// ============================================================================
// GitHub API Response Types
// ============================================================================

export interface GitHubUser {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
  html_url: string;
  type: string;
  created_at: string;
  updated_at: string;
}

export interface GitHubRepository {
  id: number;
  node_id: string;
  name: string;
  full_name: string;
  owner: {
    login: string;
    id: number;
    avatar_url: string;
    type: string;
  };
  private: boolean;
  html_url: string;
  description: string | null;
  fork: boolean;
  url: string;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  size: number;
  stargazers_count: number;
  watchers_count: number;
  language: string | null;
  forks_count: number;
  open_issues_count: number;
  default_branch: string;
  permissions?: {
    admin: boolean;
    push: boolean;
    pull: boolean;
  };
}

export interface GitHubBranch {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
  protected: boolean;
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
  url: string;
}

export interface GitHubTree {
  sha: string;
  url: string;
  tree: GitHubTreeItem[];
  truncated: boolean;
}

export interface GitHubContent {
  type: 'file' | 'dir' | 'symlink' | 'submodule';
  encoding?: string;
  size: number;
  name: string;
  path: string;
  content?: string; // Base64 encoded if type is file
  sha: string;
  url: string;
  git_url: string;
  html_url: string;
  download_url: string | null;
}

export interface GitHubRateLimit {
  limit: number;
  remaining: number;
  reset: number; // Unix timestamp
  used: number;
  resource: string;
}

export interface GitHubRateLimitResponse {
  rate: GitHubRateLimit;
  resources: {
    core: GitHubRateLimit;
    search: GitHubRateLimit;
    graphql: GitHubRateLimit;
    integration_manifest: GitHubRateLimit;
  };
}

// ============================================================================
// Source Control Connection Types
// ============================================================================

export interface SourceControlConnectionMetadata {
  username?: string;
  avatar_url: string;
  profile_url: string;
  account_id: string;
  account_type?: 'User' | 'Organization'; // For GitHub App installations
  account_login?: string; // For GitHub App installations
  installation_id?: string; // For GitHub App installations
  email?: string;
}

export interface CreateSourceControlConnectionParams {
  userId: string;
  provider: 'github' | 'gitlab' | 'bitbucket';
  displayName: string;
  accessToken?: string; // Optional for GitHub App (must be encrypted if provided)
  refreshToken?: string | null; // Must be encrypted before storage
  tokenExpiresAt?: Date | null;
  githubInstallationId?: string | null; // For GitHub App installations
  metadata: SourceControlConnectionMetadata;
}

export interface UpdateSourceControlConnectionParams {
  accessToken?: string; // Must be encrypted
  refreshToken?: string | null; // Must be encrypted
  tokenExpiresAt?: Date | null;
  isActive?: boolean;
  metadata?: SourceControlConnectionMetadata;
}

export interface SourceControlConnectionWithRelations {
  id: string;
  userId: string;
  provider: string;
  displayName: string;
  accessToken: string; // Encrypted (optional for GitHub App)
  refreshToken: string | null; // Encrypted
  tokenExpiresAt: Date | null;
  githubInstallationId: string | null; // For GitHub App installations
  metadata: SourceControlConnectionMetadata;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  repositories?: SourceControlRepositoryWithRelations[];
}

// ============================================================================
// Source Control Repository Types
// ============================================================================

export interface SourceControlRepositoryMetadata {
  description?: string;
  stars?: number;
  language?: string;
  forks?: number;
  open_issues?: number;
  size_kb?: number;
  pushed_at?: string;
}

export interface CreateSourceControlRepositoryParams {
  connectionId: string;
  externalId: string; // Provider's repository ID (e.g., GitHub numeric ID)
  fullName: string; // Format: "owner/repo"
  defaultBranch: string;
  isPrivate: boolean;
  url: string;
  metadata?: SourceControlRepositoryMetadata;
}

export interface UpdateSourceControlRepositoryParams {
  defaultBranch?: string;
  isPrivate?: boolean;
  url?: string;
  metadata?: SourceControlRepositoryMetadata;
}

export interface SourceControlRepositoryWithRelations {
  id: string;
  connectionId: string;
  externalId: string;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
  url: string;
  metadata: SourceControlRepositoryMetadata | null;
  createdAt: Date;
  updatedAt: Date;
  connection?: SourceControlConnectionWithRelations;
  workspaceSettings?: WorkspaceSourceControlSettingsWithRelations[];
}

// ============================================================================
// Workspace Source Control Settings Types
// ============================================================================

export interface CreateWorkspaceSourceControlSettingsParams {
  workspaceId: string;
  repositoryId: string;
  storagePreference?: 'database' | 'source_control';
  branch?: string;
  destinationPath?: string;
  exportFormats?: string[];
  autoCommit?: boolean;
}

export interface UpdateWorkspaceSourceControlSettingsParams {
  repositoryId?: string;
  storagePreference?: 'database' | 'source_control';
  branch?: string;
  destinationPath?: string;
  exportFormats?: string[];
  autoCommit?: boolean;
}

export interface WorkspaceSourceControlSettingsWithRelations {
  id: string;
  workspaceId: string;
  repositoryId: string;
  storagePreference: string;
  branch: string;
  destinationPath: string;
  exportFormats: string[];
  autoCommit: boolean;
  createdAt: Date;
  updatedAt: Date;
  repository?: SourceControlRepositoryWithRelations;
  workspace?: {
    id: string;
    name: string;
    userId: string;
  };
}

// ============================================================================
// Service Response Types
// ============================================================================

/**
 * Generic action result type for server actions
 */
export type ActionResult<T = void> = 
  | { success: true; data: T }
  | { success: false; error: string };

export interface OAuthFlowResult {
  success: boolean;
  connectionId?: string;
  error?: string;
  redirectUrl?: string;
}

export interface RepositoryListResult {
  repositories: SourceControlRepositoryWithRelations[];
  totalCount: number;
  fromCache: boolean;
}

export interface BranchListResult {
  branches: GitHubBranch[];
  defaultBranch: string;
}

export interface TokenValidationResult {
  valid: boolean;
  user?: GitHubUser;
  scopes?: string[];
  rateLimit?: GitHubRateLimit;
  error?: string;
}

export interface RepositoryAccessTestResult {
  hasAccess: boolean;
  repository?: GitHubRepository;
  error?: string;
}

// ============================================================================
// Error Types
// ============================================================================

export class SourceControlError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number,
    public details?: unknown
  ) {
    super(message);
    this.name = 'SourceControlError';
  }
}

export class OAuthError extends SourceControlError {
  constructor(message: string, code: string, details?: unknown) {
    super(message, code, 401, details);
    this.name = 'OAuthError';
  }
}

export class GitHubAPIError extends SourceControlError {
  constructor(
    message: string,
    code: string,
    statusCode: number,
    public rateLimit?: GitHubRateLimit,
    details?: unknown
  ) {
    super(message, code, statusCode, details);
    this.name = 'GitHubAPIError';
  }
}

export class TokenEncryptionError extends SourceControlError {
  constructor(message: string, details?: unknown) {
    super(message, 'TOKEN_ENCRYPTION_ERROR', 500, details);
    this.name = 'TokenEncryptionError';
  }
}

// ============================================================================
// Validation Schemas (runtime validation patterns)
// ============================================================================

export const REPOSITORY_FULL_NAME_PATTERN = /^[a-zA-Z0-9-]+\/[a-zA-Z0-9._-]+$/;
export const BRANCH_NAME_PATTERN = /^[a-zA-Z0-9._/-]+$/;
export const VALID_PROVIDERS = ['github', 'gitlab', 'bitbucket'] as const;
export const VALID_STORAGE_PREFERENCES = ['database', 'source_control'] as const;
export const VALID_EXPORT_FORMATS = ['d2', 'png', 'svg', 'mermaid'] as const;

export type Provider = typeof VALID_PROVIDERS[number];
export type StoragePreference = typeof VALID_STORAGE_PREFERENCES[number];
export type ExportFormat = typeof VALID_EXPORT_FORMATS[number];

// ============================================================================
// Convenience Type Aliases (for cleaner action layer imports)
// ============================================================================

export type Connection = SourceControlConnectionWithRelations & {
  repositoryCount?: number;
};
export type Repository = Omit<SourceControlRepositoryWithRelations, 'connection' | 'workspaceSettings'>;
export type Branch = GitHubBranch;
export type WorkspaceSourceControlSettings = WorkspaceSourceControlSettingsWithRelations;

