# Research: Private Repository Support Implementation

**Feature**: Private Repository Support for Code-to-Diagram Generation  
**Date**: November 7, 2025 (Updated: November 17, 2025)  
**Focus**: Server Actions vs API Routes Architecture Decision

**UPDATE (November 17, 2025)**: Authentication approach changed from **GitHub OAuth** to **GitHub App Installation**. This document has been updated to reflect the GitHub App approach, which provides better security (ephemeral tokens), easier permission management (org-level installs), and webhook-driven synchronization.

## Executive Summary

This research document analyzes the optimal architecture for implementing private repository support, with specific focus on when to use Next.js 15 Server Actions versus API Routes. Based on the existing codebase patterns and the nature of GitHub App installation flows, we recommend a **hybrid approach**: API Routes for GitHub App installation callbacks and webhooks, Server Actions for all user-initiated operations.

**Key Architectural Decision: GitHub App vs OAuth**

We've selected **GitHub App installation** over OAuth for the following reasons:

1. **Better Security**: Installation access tokens are ephemeral (1-hour TTL), generated on-demand from installation ID using GitHub App private key. No long-lived tokens stored in database.
2. **Easier Permission Management**: Organization admins can install app once for entire org. Individual developers don't need OAuth approval for each account.
3. **Webhook-Driven Sync**: Installation status automatically synchronized via webhooks (install, uninstall, suspend events).
4. **Fine-Grained Permissions**: App can request only repository read access, not full OAuth scopes.
5. **Future-Proof**: GitHub Apps are the recommended approach for organization integrations.

## Architecture Decision: Server Actions vs API Routes

### Current Codebase Patterns

**Existing Server Actions Usage** (`src/app/actions/`):
- `dashboard-actions.ts`: Workspace CRUD, diagram management, user plan operations
- `diagram-actions.ts`: Diagram/revision CRUD, conversation tracking
- `code2prompt-actions.ts`: Code analysis and prompt generation

**Existing API Routes Usage** (`src/app/api/`):
- `/api/chat/route.ts`: Streaming AI responses (requires streaming Response)
- `/api/v1/diagrams/generate/route.ts`: Public API with API key auth
- `/api/credits/check/route.ts`: SWR polling endpoint
- `/api/auth/callback/route.ts`: Supabase OAuth callback
- `/api/webhook/lemonsqueezy/route.ts`: External webhook handler
- `/api/compile-d2/route.ts`: D2 compilation service

### Decision Matrix

| Operation Type | Use Server Actions | Use API Routes | Rationale |
|----------------|-------------------|----------------|-----------|
| User-initiated CRUD | ✅ Yes | ❌ No | Better DX, automatic serialization, built-in revalidation |
| OAuth callbacks | ❌ No | ✅ Yes | External redirects require full URL control |
| External webhooks | ❌ No | ✅ Yes | Third-party services need stable endpoints |
| Streaming responses | ❌ No | ✅ Yes | Server Actions don't support streaming |
| Public API endpoints | ❌ No | ✅ Yes | Need versioning, CORS, API key auth |
| Data fetching for UI | ✅ Yes | ❌ No | Automatic caching, type safety |
| Form submissions | ✅ Yes | ❌ No | Progressive enhancement, better UX |

### Recommended Architecture for Private Repo Feature

#### Use Server Actions For:

1. **Repository Management** (`src/app/actions/source-control-actions.ts`):
   - `getSourceControlConnections()` - List user's GitHub App installations
   - `disconnectSourceControlConnection(connectionId)` - Remove installation
   - `listRepositoriesForConnection(connectionId)` - Fetch repos for dropdown
   - `associateRepositoryWithWorkspace(workspaceId, repositoryId)` - Link repo to workspace (no branch stored)
   - `getWorkspaceSourceControlSettings(workspaceId)` - Get current repo association
   - `changeWorkspaceRepository(workspaceId, repositoryId)` - Update association
   - `listBranchesForRepository(repositoryId)` - Get branches for selection

2. **GitHub App Installation Initiation** (`src/app/actions/github-app-actions.ts`):
   - `initiateGitHubAppInstall(workspaceId?)` - Generate GitHub App installation URL and state
   - Returns: `{ installUrl: string, state: string }` for client-side redirect
   - `getInstallationStatus(installationId)` - Check installation validity

3. **Code Fetching** (integrate into existing actions):
   - `fetchRepositoryCode(workspaceId, paths, branch)` - Get code from private repo using installation token
   - Called from chat interface before diagram generation
   - Branch selected per-request (not stored in workspace settings)

**Rationale**: These are all user-initiated operations from authenticated sessions. Server Actions provide:
- Automatic authentication via `getUserId()` from session
- Type-safe parameters and return values
- Built-in `revalidatePath()` for cache invalidation
- Better error handling with structured responses
- No need for manual request/response handling

#### Use API Routes For:

1. **GitHub App Installation Callback** (`src/app/api/auth/github/callback/route.ts`):
   - Handles GitHub redirect after app installation
   - Receives installation_id and setup_action
   - Validates state parameter (CSRF protection)
   - Redirects to setup route

2. **GitHub App Setup** (`src/app/api/auth/github/setup/route.ts`):
   - Generates installation access token from installation ID using GitHub App JWT
   - Fetches user/organization details from GitHub
   - Creates SourceControlConnection record with installation ID
   - Syncs accessible repositories
   - Redirects user back to application

3. **GitHub Webhooks** (`src/app/api/webhook/github/route.ts`):
   - Handles installation lifecycle events:
     - `installation.created` - Activate connection
     - `installation.deleted` - Deactivate connection
     - `installation.suspend` / `installation.unsuspend` - Update status
     - `installation_repositories.added/removed` - Sync repository list
   - Validates webhook signature (HMAC SHA-256)

**Rationale**: GitHub App callbacks and webhooks MUST be API routes because:
- GitHub redirects to a specific URL (not a component)
- Webhooks are external POST requests from GitHub servers
- Need full control over redirect responses
- External service expects stable endpoint
- Cannot use Server Actions for external requests

### Implementation Pattern Comparison

#### Pattern 1: Server Action (Recommended for User Operations)

```typescript
// src/app/actions/source-control-actions.ts
'use server'

import { getUserId } from '@/lib/server/unified-auth'
import { getSourceControlConnections } from '@/prisma/sourceControlFunctions'

export async function getSourceControlConnectionsAction() {
  try {
    const userId = await getUserId()
    const connections = await getSourceControlConnections(userId)
    
    return { success: true, data: connections }
  } catch (error) {
    console.error('Error fetching connections:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to fetch connections' 
    }
  }
}
```

**Benefits**:
- Clean, simple code
- Automatic authentication
- Type-safe returns
- No manual Response construction

#### Pattern 2: API Route (Required for OAuth)

```typescript
// src/app/api/auth/github/callback/route.ts
import { NextResponse } from 'next/server'
import { getUserId } from '@/lib/server/unified-auth'
import { handleGitHubOAuthCallback } from '@/lib/server/github-oauth-service'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const state = searchParams.get('state')
    
    if (!code || !state) {
      return NextResponse.redirect(new URL('/error?message=Invalid OAuth callback', request.url))
    }
    
    const userId = await getUserId()
    await handleGitHubOAuthCallback(code, state, userId)
    
    // Redirect back to chat or settings
    return NextResponse.redirect(new URL('/chat', request.url))
  } catch (error) {
    console.error('OAuth callback error:', error)
    return NextResponse.redirect(new URL('/error?message=OAuth failed', request.url))
  }
}
```

**Benefits**:
- Full control over redirects
- Can handle external callbacks
- Stable URL for GitHub configuration

## Service Layer Architecture

### GitHub App Service

**File**: `src/lib/server/github-app-service.ts`

**Purpose**: Encapsulate GitHub App JWT and token generation logic

**Key Functions**:
```typescript
import { App } from '@octokit/app'

export class GitHubAppService {
  // Generate JWT for GitHub App authentication
  static generateJWT(): string {
    // Uses GITHUB_APP_ID and GITHUB_APP_PRIVATE_KEY from config
  }
  
  // Generate installation access token from installation ID
  static async generateInstallationToken(installationId: string): Promise<{
    token: string
    expiresAt: Date
  }> {
    // 1. Generate JWT
    // 2. Call GitHub API: POST /app/installations/{installation_id}/access_tokens
    // 3. Return ephemeral token (1-hour TTL)
  }
  
  // Get installation details
  static async getInstallation(installationId: string): Promise<{
    id: number
    account: { login: string, type: string, id: number }
    repository_selection: 'all' | 'selected'
    suspended_at: Date | null
  }>
  
  // List repositories accessible by installation
  static async listInstallationRepositories(
    installationId: string
  ): Promise<Repository[]> {
    // 1. Generate installation token
    // 2. Call GitHub API: GET /installation/repositories
    // 3. Return repository list
  }
  
  // Validate webhook signature
  static validateWebhookSignature(
    payload: string, 
    signature: string
  ): boolean {
    // HMAC SHA-256 validation using GITHUB_APP_WEBHOOK_SECRET
  }
}
```

### GitHub API Service

**File**: `src/lib/server/github-api-service.ts`

**Purpose**: Interact with GitHub REST API using installation tokens

**Key Functions**:
```typescript
import { Octokit } from '@octokit/rest'

export class GitHubAPIService {
  // Repository operations (uses installation token)
  static async listRepositories(installationToken: string): Promise<Repository[]>
  static async getRepository(
    installationToken: string, 
    owner: string, 
    repo: string
  ): Promise<RepositoryMetadata>
  static async listBranches(
    installationToken: string, 
    owner: string, 
    repo: string
  ): Promise<Branch[]>
  
  // Code fetching (uses installation token)
  static async getFileContents(
    installationToken: string, 
    owner: string, 
    repo: string, 
    path: string, 
    branch: string
  ): Promise<string>
  
  static async getDirectoryContents(
    installationToken: string, 
    owner: string, 
    repo: string, 
    path: string, 
    branch: string
  ): Promise<FileTreeNode[]>
}
```

### GitHub Webhook Service

**File**: `src/lib/server/github-webhook-service.ts`

**Purpose**: Process GitHub App webhook events

**Key Functions**:
```typescript
export class GitHubWebhookService {
  // Handle installation.created event
  static async handleInstallationCreated(
    installationId: string,
    account: { login: string, id: number, type: string },
    repositories: Repository[],
    userId: string
  ): Promise<SourceControlConnection>
  
  // Handle installation.deleted event
  static async handleInstallationDeleted(
    installationId: string
  ): Promise<void> {
    // Mark connection as inactive
  }
  
  // Handle installation.suspend event
  static async handleInstallationSuspended(
    installationId: string
  ): Promise<void>
  
  // Handle installation_repositories.added event
  static async handleRepositoriesAdded(
    installationId: string,
    repositories: Repository[]
  ): Promise<void> {
    // Sync new repositories to database
  }
  
  // Handle installation_repositories.removed event
  static async handleRepositoriesRemoved(
    installationId: string,
    repositories: Repository[]
  ): Promise<void> {
    // Mark repositories as inaccessible
  }
}
```

## Security Considerations

### GitHub App Private Key Storage

**Critical**: GitHub App private key must NEVER be committed to version control

**Storage Approach**:
- Store as Base64-encoded string in environment variable: `GITHUB_APP_PRIVATE_KEY`
- Generate JWT on-demand from private key for each API request
- Private key never leaves server memory
- No private key storage in database

**Key Generation** (during GitHub App creation):
```bash
# GitHub provides private key as .pem file
# Convert to Base64 for environment variable storage:
cat github-app-private-key.pem | base64
```

**Environment Variables**:
```bash
GITHUB_APP_ID=123456
GITHUB_APP_PRIVATE_KEY=LS0tLS1CRUdJTi...  # Base64 encoded
GITHUB_APP_WEBHOOK_SECRET=your_webhook_secret_here
```

### Installation Token Management

**Decision**: Generate installation access tokens on-demand (NOT stored in database)

**Rationale**:
- Installation tokens are ephemeral (1-hour TTL)
- Storing them provides no benefit (they expire quickly)
- On-demand generation ensures fresh, valid tokens
- Eliminates token refresh logic

**Flow**:
```typescript
// When fetching code from private repo:
const connection = await getConnection(connectionId)
const installationId = connection.githubInstallationId

// Generate fresh token (1-hour TTL)
const { token, expiresAt } = await GitHubAppService.generateInstallationToken(installationId)

// Use token immediately for GitHub API call
const code = await GitHubAPIService.getFileContents(token, owner, repo, path, branch)

// Token discarded after use (not stored)
```

### Token Encryption Service

**Purpose**: Encrypt OAuth tokens for OTHER providers (GitLab, Bitbucket) in future

**File**: `src/lib/server/token-encryption.ts`

**Implementation**:
```typescript
// NOTE: GitHub App installation does NOT use this (no tokens stored)
// This service is for future OAuth-based providers (GitLab, Bitbucket)

import crypto from 'crypto'
import { config } from '@/lib/config'

export class TokenEncryptionService {
  private static algorithm = 'aes-256-gcm'
  private static key = Buffer.from(config.encryption.key, 'hex') // 32 bytes
  
  static encrypt(text: string): string {
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv)
    
    let encrypted = cipher.update(text, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    
    const authTag = cipher.getAuthTag()
    
    // Format: aes-256-gcm:iv:authTag:encrypted
    return `aes-256-gcm:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
  }
  
  static decrypt(encrypted: string): string {
    const [algorithm, ivHex, authTagHex, encryptedText] = encrypted.split(':')
    
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')
    const decipher = crypto.createDecipheriv(algorithm, this.key, iv)
    
    decipher.setAuthTag(authTag)
    
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  }
}
```

**Environment Variable**: `TOKEN_ENCRYPTION_KEY` (32-byte hex string, for future use)

### Webhook Signature Validation

**Critical**: ALL webhook requests MUST validate signature before processing

**Implementation**:
```typescript
export function validateWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const hmac = crypto.createHmac('sha256', secret)
  hmac.update(payload)
  const expectedSignature = `sha256=${hmac.digest('hex')}`
  
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  )
}
```

**Flow**:
```typescript
// In /api/webhook/github/route.ts
const signature = request.headers.get('X-Hub-Signature-256')
const payload = await request.text()

if (!validateWebhookSignature(payload, signature, WEBHOOK_SECRET)) {
  return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
}

// Process webhook...
```

### Installation State Management

**Decision**: Store state in database with expiration for CSRF protection

**Rationale**:
- Prevents CSRF attacks during installation flow
- Works across server instances (Vercel serverless)
- Can track installation flow metrics
- Automatic cleanup via expiration

**Implementation**: Managed via `src/prisma/installationFunctions.ts` following the standard Prisma function pattern used throughout the codebase.

**Schema**:
```prisma
model GitHubAppInstallationState {
  state        String    @id @db.Text
  userId       String
  workspaceId  String?
  returnUrl    String?   @db.Text
  createdAt    DateTime  @default(now()) @db.Timestamptz(6)
  expiresAt    DateTime  @db.Timestamptz(6)
  
  @@index([expiresAt])
  @@index([userId])
  @@map("github_app_installation_states")
}
```

**Key Functions** (`installationFunctions.ts`):
- `createGitHubAppInstallationState()` - Create new CSRF state with 10-minute expiration
- `consumeGitHubAppInstallationState()` - Validate and delete state (ensures single use)
- `deleteExpiredGitHubAppInstallationStates()` - Cleanup expired states (periodic maintenance)
- `countUserGitHubAppInstallationStates()` - Monitor active states per user (rate limiting)

## Integration with Existing Code-to-Diagram Flow

### Current Flow (Public Repositories)

1. User clicks code icon → selects "Public Repo"
2. User enters GitHub URL
3. System calls Code2Prompt API to fetch code
4. Code2Prompt returns prompt
5. System generates diagram via AI

### New Flow (Private Repositories)

1. User clicks code icon → selects "Private Repo"
2. **Check workspace association**:
   - If repo associated → Show code selection UI with branch selector
   - If no repo → Initiate GitHub App installation flow
3. **GitHub App installation flow** (if needed):
   - Call `initiateGitHubAppInstall(workspaceId)` server action
   - Redirect to GitHub App installation page
   - User installs app on account/organization
   - GitHub redirects to `/api/auth/github/callback?installation_id=xxx&state=xxx`
   - Callback validates state, redirects to `/api/auth/github/setup`
   - Setup route:
     1. Generates installation access token from installation ID
     2. Fetches installation details (account, repositories)
     3. Creates SourceControlConnection record (stores installation ID, NOT token)
     4. Syncs accessible repositories to database
     5. Redirects to repository selection
4. **Repository selection** (if needed):
   - Fetch repositories via `listRepositoriesForConnection()`
   - User selects repository
   - Call `associateRepositoryWithWorkspace()` (no branch stored)
5. **Code selection**:
   - User specifies files/folders AND selects branch (per-request)
   - Branch dropdown populated via `listBranchesForRepository()`
   - Default branch preselected
   - System generates installation token and fetches code via `fetchRepositoryCode()`
6. **Diagram generation**:
   - Use existing AI generation flow
   - No changes to diagram generation logic

### Code Fetching Integration

**Option A**: Direct GitHub API calls with installation token (Recommended)

```typescript
// In chat service, before AI generation
if (codeContext.source === 'private-repo') {
  const settings = await getWorkspaceSourceControlSettings(workspaceId)
  const connection = await getSourceControlConnection(settings.repository.connectionId)
  
  // Generate fresh installation access token (1-hour TTL)
  const { token } = await GitHubAppService.generateInstallationToken(
    connection.githubInstallationId
  )
  
  // Fetch code using installation token
  const code = await GitHubAPIService.getFileContents(
    token,
    settings.repositoryOwner,
    settings.repositoryName,
    codeContext.paths,
    codeContext.branch  // Branch selected by user per-request
  )
  
  // Format code for AI prompt
  const codePrompt = formatCodeForDiagram(code, codeContext.diagramType)
  messages.push({ role: 'user', content: codePrompt })
  
  // Token automatically discarded (ephemeral, not stored)
}
```

**Option B**: Extend Code2Prompt API with installation token support (Future)

- Add GitHub App support to Code2Prompt service
- Pass installation token to Code2Prompt API
- Code2Prompt handles cloning and analysis
- More consistent with existing public repo flow
- Requires Code2Prompt service updates

**Recommendation**: Start with Option A (simpler, no external service changes), migrate to Option B later if needed for advanced code analysis features.

## Performance Considerations

### Installation Token Caching

**Decision**: Cache installation access tokens in memory with 50-minute TTL

**Rationale**:
- Installation tokens have 1-hour TTL from GitHub
- Generating new tokens requires JWT creation + GitHub API call (~200-500ms)
- Caching reduces latency for repeated operations
- 50-minute cache ensures tokens refreshed before expiration

**Implementation**:
```typescript
// src/lib/server/installation-token-cache.ts
interface CachedToken {
  token: string
  expiresAt: Date
}

const tokenCache = new Map<string, CachedToken>()

export class InstallationTokenCache {
  // Get cached token if valid (not expired)
  static get(installationId: string): string | null {
    const cached = tokenCache.get(installationId)
    if (!cached || new Date() >= cached.expiresAt) {
      tokenCache.delete(installationId)
      return null
    }
    return cached.token
  }
  
  // Cache token with expiration (50 minutes from now)
  static set(installationId: string, token: string) {
    const expiresAt = new Date(Date.now() + 50 * 60 * 1000) // 50 minutes
    tokenCache.set(installationId, { token, expiresAt })
  }
  
  // Clear cache for installation (on webhook events)
  static clear(installationId: string) {
    tokenCache.delete(installationId)
  }
}
```

**Usage**:
```typescript
async function getInstallationToken(installationId: string): Promise<string> {
  // Check cache first
  let token = InstallationTokenCache.get(installationId)
  
  if (!token) {
    // Generate new token from GitHub
    const result = await GitHubAppService.generateInstallationToken(installationId)
    token = result.token
    
    // Cache for future requests
    InstallationTokenCache.set(installationId, token)
  }
  
  return token
}
```

**Cache Invalidation**:
- Automatic: Tokens expire from cache after 50 minutes
- Webhook-driven: Clear cache when installation is deleted/suspended
- Manual: Clear cache on 401 Unauthorized from GitHub API

### Repository List Caching

**Decision**: Cache repository lists in database with TTL

**Schema Addition**:
```prisma
model SourceControlRepository {
  // ... existing fields
  lastFetchedAt DateTime?
  
  @@index([connectionId, lastFetchedAt])
}
```

**Strategy**:
- Fetch from GitHub if `lastFetchedAt` > 1 hour old
- Otherwise return cached list
- User can force refresh via UI button

## Error Handling Strategy

### Token Expiration

**Detection**: GitHub API returns 401 Unauthorized

**Response**:
1. Mark connection as `expired` in database
2. Return error to client: "GitHub connection expired"
3. Client shows re-authentication dialog
4. User clicks "Reconnect" → initiates OAuth flow
5. New token replaces old token (same connection record)

### Repository Access Revoked

**Detection**: GitHub API returns 404 Not Found

**Response**:
1. Log error with repository details
2. Return error: "Repository no longer accessible"
3. Client shows repository selection dialog
4. User selects different repository

### Rate Limiting

**Detection**: GitHub API returns 403 with rate limit headers

**Response**:
1. Parse `X-RateLimit-Reset` header
2. Return error: "GitHub rate limit exceeded. Try again at [time]"
3. Optionally queue request for retry after reset

## Testing Strategy

### Unit Tests

**Service Layer**:
- `GitHubOAuthService`: Mock GitHub API responses
- `GitHubAPIService`: Mock fetch calls
- `EncryptionService`: Test encrypt/decrypt roundtrip

**Server Actions**:
- Mock Prisma functions
- Test error handling
- Verify authorization checks

### Integration Tests

**OAuth Flow**:
1. Initiate OAuth → verify state stored
2. Mock GitHub callback → verify token stored encrypted
3. Verify expired states rejected

**Repository Operations**:
1. List repositories → verify GitHub API called
2. Associate repository → verify database updated
3. Fetch code → verify correct API calls

### E2E Tests

**Full Flow**:
1. Click "Private Repo" → OAuth initiated
2. Complete OAuth → token stored
3. Select repository → association saved
4. Generate diagram → code fetched and diagram created

## Migration & Rollout Strategy

### Phase 1: Core Infrastructure (Week 1)
- Database schema updates
- Encryption service
- GitHub OAuth service
- GitHub API service
- OAuth callback route

### Phase 2: Server Actions (Week 1-2)
- Source control actions
- Integration with workspace settings
- Repository management UI

### Phase 3: Chat Integration (Week 2)
- Code selection UI
- Branch selection
- Integration with diagram generation

### Phase 4: Settings Page (Week 2-3)
- Source control settings page
- Connection management
- Workspace associations view

### Phase 5: Testing & Polish (Week 3)
- E2E tests
- Error handling refinement
- Performance optimization

## Alternatives Considered

### Alternative 1: All API Routes

**Pros**:
- Consistent pattern
- Easier to version
- Can add CORS if needed

**Cons**:
- More boilerplate code
- Manual Response construction
- No automatic revalidation
- Worse DX for simple operations

**Decision**: Rejected - Server Actions provide better DX for user operations

### Alternative 2: All Server Actions

**Pros**:
- Maximally simple
- Consistent pattern
- Best DX

**Cons**:
- Cannot handle OAuth callbacks
- Cannot handle external webhooks
- No streaming support

**Decision**: Rejected - OAuth callbacks require API routes

### Alternative 3: Client-Side OAuth (PKCE)

**Pros**:
- No server-side state management
- More secure (no token on server)

**Cons**:
- Tokens exposed to client
- Cannot use tokens in server-side operations
- More complex client-side logic
- Requires CORS configuration

**Decision**: Rejected - Need server-side token storage for code fetching

## Conclusion

**Recommended Architecture**:
- **GitHub App Installation**: Superior to OAuth for security, permission management, and organization support
- **Server Actions**: All user-initiated operations (repository management, code fetching, workspace associations)
- **API Routes**: GitHub App installation callbacks and webhooks only
- **Service Layer**: Reusable business logic (GitHub App JWT/tokens, GitHub API, webhook processing)
- **Hybrid Pattern**: Matches existing codebase patterns and provides best DX
- **Ephemeral Tokens**: Installation access tokens generated on-demand, cached in memory (50-min TTL)

**Key Architectural Decisions**:

1. **GitHub App over OAuth**: 
   - ✅ Ephemeral tokens (1-hour TTL) = better security
   - ✅ Organization-level installs = easier for teams
   - ✅ Webhook-driven sync = automatic status updates
   - ✅ No token storage in database = simpler data model

2. **On-Demand Token Generation**:
   - ✅ No token refresh logic needed
   - ✅ Always have valid tokens
   - ✅ Reduced database operations
   - ✅ Memory cache for performance

3. **Per-Request Branch Selection**:
   - ✅ Maximum flexibility for users
   - ✅ No stale branch associations
   - ✅ Simpler workspace settings
   - ✅ Supports multi-branch workflows

This architecture:
✅ Follows existing codebase patterns  
✅ Provides excellent developer experience  
✅ Maintains security best practices (private key protection, webhook validation)  
✅ Scales to future providers (GitLab, Bitbucket can use OAuth + encryption)  
✅ Minimizes code duplication (reuses existing code2prompt, services, UI)  
✅ Supports both web UI and future API access  
✅ Future-proof (GitHub Apps are recommended by GitHub)  

---

## Decision 10: Improved GitHub Disconnect Flow

**Updated**: December 3, 2025

### Problem Statement

The current disconnect flow simply marks the database entry as inactive (`isActive = false`) without:
- Actually uninstalling the GitHub App at the GitHub level
- Removing data completely (soft delete keeps orphaned records)
- Ensuring the user properly disconnects on GitHub's side

This creates:
- Orphaned GitHub App connections
- Confusing UX (appears disconnected in app, still connected on GitHub)
- Accumulating inactive database entries
- Potential security concern (permissions not fully revoked)

### Decision: User-Guided Uninstall with Webhook Cleanup

**Selected Approach**: Guide users to uninstall the GitHub App on GitHub, then automatically clean up database via webhook.

**Flow**:
1. User clicks "Disconnect" → System shows instructions
2. System opens GitHub App settings in new window
3. User uninstalls app on GitHub
4. GitHub sends `installation.deleted` webhook
5. System deletes connection + cascades to repositories and workspace settings
6. UI polls for deletion (404 = success)
7. Fallback: Manual cleanup if webhook times out (>2 minutes)

### Key Technical Decisions

**1. Hard Delete vs Soft Delete**
- **Decision**: Change from soft delete to hard delete
- **Current**: `isActive = false` (soft delete)
- **New**: Complete record deletion with cascade
- **Rationale**: Clean data hygiene, no orphaned records, proper app lifecycle

**2. Database Cascade Strategy**
- **Decision**: Use existing Prisma cascade deletes (already configured)
- **No migration needed**: Schema already has `onDelete: Cascade`
- **Chain**: Connection → Repositories → WorkspaceSettings (all auto-deleted)
- **Function**: Reuse existing `deleteSourceControlConnection()`

**3. Webhook Reliability**
- **Decision**: Use GitHub webhooks with manual fallback
- **Reliability**: 99.9% delivery rate from GitHub
- **Retry**: GitHub automatically retries up to 3 times
- **Fallback**: Manual cleanup button if timeout (2 minutes)

**4. Status Detection Method**
- **Decision**: HTTP 404 polling to detect completion
- **Implementation**: Poll `/api/github/disconnect/status/:installationId` every 5 seconds
- **Success indicator**: 404 response means connection deleted
- **Timeout**: 2 minutes → show manual cleanup option

**5. GitHub Settings URL Construction**
- **Decision**: Deterministic URL pattern (no API call needed)
- **URL**: `https://github.com/settings/installations/{installation_id}`
- **Benefit**: Instant, no rate limit impact

### Implementation Changes

**New Endpoints** (3):
```
POST /api/github/disconnect/initiate
GET  /api/github/disconnect/status/:installationId
POST /api/github/disconnect/manual
```

**Modified Code** (4 files):
```
src/app/api/webhook/github/route.ts               # Change soft-delete to hard-delete
src/app/actions/source-control-actions.ts         # Use delete instead of deactivate
src/components/github/connection-card.tsx         # Add polling logic
src/components/github/disconnect-connection-dialog.tsx # Update UI guidance
```

**Total**: 7 file changes (3 new, 4 modified)

### User Experience Flow

**Step 1: Initiate**
- User clicks "Disconnect" → Dialog with instructions

**Step 2: GitHub Action**
- Click "Open GitHub Settings" → Opens new window
- User uninstalls app on GitHub

**Step 3: Automatic Detection**
- UI polls every 5 seconds
- Detects webhook completion (404)
- Shows success message

**Step 4: Fallback (if needed)**
- Timeout after 2 minutes → Show manual cleanup button
- User clicks "Clean Up Now" → Immediate deletion

### Security & Error Handling

**Security Layers**:
1. Webhook signature verification (HMAC SHA-256)
2. User ownership check before deletion
3. Session authentication for manual cleanup

**Idempotency**:
- Webhook may be delivered multiple times (GitHub retry)
- Deletion is idempotent (safe to call multiple times)
- Prisma error P2025 (record not found) handled gracefully

**Error Scenarios**:
| Scenario | Detection | Resolution |
|----------|-----------|------------|
| Webhook never arrives | Polling timeout | Manual cleanup button |
| User closes window | Polling stops | Can retry disconnect later |
| Network failure | GitHub retries | Eventual consistency |
| Already deleted | 404 or P2025 | Silent success (idempotent) |

### Alternatives Considered

**Alternative 1: Keep Soft Delete**
- Rejected: Accumulates orphaned data, confusing UX

**Alternative 2: Delete Without GitHub Uninstall**
- Rejected: GitHub App remains connected, permissions not revoked

**Alternative 3: Automatic Uninstall via API**
- Rejected: GitHub requires user action to uninstall

**Alternative 4: Email-Based Flow**
- Rejected: Adds friction, users want immediate completion

### Testing Strategy

**1. Happy Path**:
- Initiate → Open GitHub → Uninstall → Webhook → Polling detects 404 → Success

**2. Webhook Timeout**:
- Initiate → Open GitHub → Uninstall → Webhook delayed → Manual cleanup

**3. Idempotency**:
- Multiple webhook deliveries → All succeed (no errors)

**4. Edge Cases**:
- User closes window without uninstall → No side effects, can retry
- Connection already deleted → 404 response, show as already disconnected

### Impact Assessment

**Benefits**:
- ✅ Clean data removal (no orphaned records)
- ✅ Proper GitHub App uninstall
- ✅ Clear user guidance
- ✅ Robust error handling (manual fallback)
- ✅ Security (multi-layer verification)

**Risks** (all mitigated):
- Webhook delivery failure → Manual fallback
- User abandons flow → No side effects, can retry
- Race conditions → Idempotent deletion
- Unauthorized access → Multi-layer auth

**Estimated Effort**: 4-6 hours
- Backend: 2 hours (3 endpoints + webhook change)
- Frontend: 2 hours (UI + polling)
- Testing: 1-2 hours (webhook + status polling)

### References

- GitHub Webhook Reliability: https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks
- GitHub Installation Events: https://docs.github.com/en/webhooks/webhook-events-and-payloads#installation
- Prisma Cascade Deletes: https://www.prisma.io/docs/concepts/components/prisma-schema/relations/referential-actions#cascade
- Current Implementation: `src/app/actions/source-control-actions.ts:disconnectSourceControlConnectionAction`

---

## Summary of All Research Decisions

1. ✅ GitHub App Installation (vs OAuth)
2. ✅ Installation ID Storage (vs token storage)
3. ✅ On-Demand Token Generation (vs persistent tokens)
4. ✅ Webhook-Driven Synchronization (vs polling)
5. ✅ Provider-Agnostic Schema (vs GitHub-specific)
6. ✅ Workspace-Level Repository Association (vs user-level)
7. ✅ Installation State Management (CSRF protection)
8. ✅ Per-Request Branch Selection (vs stored branch preference)
9. ✅ Server Actions + API Routes Architecture
10. ✅ User-Guided Uninstall with Webhook Cleanup (vs soft delete)

---

## References

- Next.js 15 Server Actions: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
- GitHub Apps: https://docs.github.com/en/apps/creating-github-apps
- GitHub App Authentication: https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app
- GitHub Webhooks: https://docs.github.com/en/webhooks
- Existing codebase patterns: `src/app/actions/`, `src/app/api/`
- Constitution Principle III: Service-Oriented Architecture
- Constitution Principle V: Authentication & Authorization
