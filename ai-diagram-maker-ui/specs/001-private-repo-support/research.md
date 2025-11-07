# Research: Private Repository Support Implementation

**Feature**: Private Repository Support for Code-to-Diagram Generation  
**Date**: November 7, 2025  
**Focus**: Server Actions vs API Routes Architecture Decision

## Executive Summary

This research document analyzes the optimal architecture for implementing private repository support, with specific focus on when to use Next.js 15 Server Actions versus API Routes. Based on the existing codebase patterns and the nature of OAuth flows, we recommend a **hybrid approach**: API Routes for OAuth callbacks and external webhooks, Server Actions for all user-initiated operations.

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
   - `getSourceControlConnections()` - List user's GitHub connections
   - `disconnectSourceControlConnection(connectionId)` - Remove connection
   - `listRepositoriesForConnection(connectionId)` - Fetch repos for dropdown
   - `associateRepositoryWithWorkspace(workspaceId, repositoryId, branch)` - Link repo to workspace
   - `getWorkspaceSourceControlSettings(workspaceId)` - Get current repo association
   - `changeWorkspaceRepository(workspaceId, repositoryId, branch)` - Update association

2. **OAuth Initiation** (`src/app/actions/github-oauth-actions.ts`):
   - `initiateGitHubOAuth(workspaceId?)` - Generate OAuth URL and state
   - Returns: `{ authUrl: string, state: string }` for client-side redirect

3. **Code Fetching** (integrate into existing actions):
   - `fetchRepositoryCode(workspaceId, paths, branch)` - Get code from private repo
   - Called from chat interface before diagram generation

**Rationale**: These are all user-initiated operations from authenticated sessions. Server Actions provide:
- Automatic authentication via `getUserId()` from session
- Type-safe parameters and return values
- Built-in `revalidatePath()` for cache invalidation
- Better error handling with structured responses
- No need for manual request/response handling

#### Use API Routes For:

1. **OAuth Callback** (`src/app/api/auth/github/callback/route.ts`):
   - Handles GitHub redirect after authorization
   - Exchanges code for access token
   - Stores encrypted token in database
   - Redirects user back to application

2. **OAuth Authorization Endpoint** (`src/app/api/auth/github/authorize/route.ts`):
   - Generates OAuth URL with state parameter
   - Redirects to GitHub authorization page
   - Alternative to client-side redirect from Server Action

**Rationale**: OAuth callbacks MUST be API routes because:
- GitHub redirects to a specific URL (not a component)
- Need full control over redirect responses
- External service expects stable endpoint
- Cannot use Server Actions for external redirects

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

### GitHub OAuth Service

**File**: `src/lib/server/github-oauth-service.ts`

**Purpose**: Encapsulate GitHub OAuth logic (reusable by both actions and routes)

**Key Functions**:
```typescript
export class GitHubOAuthService {
  // Generate OAuth URL and state
  static async initiateOAuth(userId: string, workspaceId?: string): Promise<{
    authUrl: string
    state: string
  }>
  
  // Handle callback and store tokens
  static async handleCallback(
    code: string, 
    state: string, 
    userId: string
  ): Promise<SourceControlConnection>
  
  // Validate and refresh tokens
  static async validateToken(accessToken: string): Promise<boolean>
  static async refreshToken(connectionId: string): Promise<string>
}
```

### GitHub API Service

**File**: `src/lib/server/github-api-service.ts`

**Purpose**: Interact with GitHub REST API

**Key Functions**:
```typescript
export class GitHubAPIService {
  // Repository operations
  static async listRepositories(accessToken: string): Promise<Repository[]>
  static async getRepository(accessToken: string, owner: string, repo: string): Promise<RepositoryMetadata>
  static async listBranches(accessToken: string, owner: string, repo: string): Promise<Branch[]>
  
  // Code fetching
  static async getFileContents(
    accessToken: string, 
    owner: string, 
    repo: string, 
    path: string, 
    branch: string
  ): Promise<string>
  
  static async getDirectoryContents(
    accessToken: string, 
    owner: string, 
    repo: string, 
    path: string, 
    branch: string
  ): Promise<FileTreeNode[]>
}
```

## Security Considerations

### Token Storage

**Decision**: Encrypt tokens at application level before storing in database

**Implementation**:
```typescript
// src/lib/server/encryption-service.ts
import crypto from 'crypto'
import { config } from '@/lib/config'

export class EncryptionService {
  private static algorithm = 'aes-256-gcm'
  private static key = Buffer.from(config.encryption.key, 'hex') // 32 bytes
  
  static encrypt(text: string): string {
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv(this.algorithm, this.key, iv)
    
    let encrypted = cipher.update(text, 'utf8', 'hex')
    encrypted += cipher.final('hex')
    
    const authTag = cipher.getAuthTag()
    
    // Format: iv:authTag:encrypted
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
  }
  
  static decrypt(encrypted: string): string {
    const [ivHex, authTagHex, encryptedText] = encrypted.split(':')
    
    const iv = Buffer.from(ivHex, 'hex')
    const authTag = Buffer.from(authTagHex, 'hex')
    const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv)
    
    decipher.setAuthTag(authTag)
    
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    
    return decrypted
  }
}
```

**Environment Variable**: `ENCRYPTION_KEY` (32-byte hex string)

### OAuth State Management

**Decision**: Store state in database with expiration (not in session/cookie)

**Rationale**:
- Prevents CSRF attacks
- Works across server instances
- Can track OAuth flow metrics
- Automatic cleanup via expiration

**Schema**:
```prisma
model OAuthState {
  id          String   @id @default(cuid())
  state       String   @unique
  userId      String
  workspaceId String?
  createdAt   DateTime @default(now())
  expiresAt   DateTime // 10 minutes from creation
  used        Boolean  @default(false)
  
  @@index([state])
  @@index([expiresAt])
}
```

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
   - If repo associated → Show code selection UI
   - If no repo → Initiate OAuth flow
3. **OAuth flow** (if needed):
   - Call `initiateGitHubOAuth(workspaceId)` server action
   - Redirect to GitHub authorization
   - GitHub redirects to `/api/auth/github/callback`
   - Callback stores token and redirects back
4. **Repository selection** (if needed):
   - Fetch repositories via `listRepositoriesForConnection()`
   - User selects repository
   - Call `associateRepositoryWithWorkspace()`
5. **Code selection**:
   - User specifies files/folders and branch
   - System fetches code via `fetchRepositoryCode()`
6. **Diagram generation**:
   - Use existing AI generation flow
   - No changes to diagram generation logic

### Code Fetching Integration

**Option A**: Direct GitHub API calls (Recommended)

```typescript
// In chat service, before AI generation
if (codeContext.source === 'private-repo') {
  const settings = await getWorkspaceSourceControlSettings(workspaceId)
  const connection = await getSourceControlConnection(settings.connectionId)
  
  const code = await GitHubAPIService.getFileContents(
    connection.accessToken, // decrypted
    settings.repositoryOwner,
    settings.repositoryName,
    codeContext.paths,
    codeContext.branch
  )
  
  // Format code for AI prompt
  const codePrompt = formatCodeForDiagram(code, codeContext.diagramType)
  messages.push({ role: 'user', content: codePrompt })
}
```

**Option B**: Extend Code2Prompt API (Future)

- Add private repo support to Code2Prompt service
- Pass access token to Code2Prompt API
- Code2Prompt handles cloning and analysis
- More consistent with existing public repo flow

**Recommendation**: Start with Option A (simpler, no external service changes), migrate to Option B later if needed.

## Performance Considerations

### Token Caching

**Decision**: Cache decrypted tokens in memory for request duration only

```typescript
// src/lib/server/token-cache.ts
const tokenCache = new Map<string, { token: string, expiresAt: number }>()

export class TokenCache {
  static get(connectionId: string): string | null {
    const cached = tokenCache.get(connectionId)
    if (!cached || Date.now() > cached.expiresAt) {
      tokenCache.delete(connectionId)
      return null
    }
    return cached.token
  }
  
  static set(connectionId: string, token: string, ttlMs: number = 60000) {
    tokenCache.set(connectionId, {
      token,
      expiresAt: Date.now() + ttlMs
    })
  }
}
```

**Rationale**: Reduces decryption overhead without persisting tokens insecurely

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
- **Server Actions**: All user-initiated operations (repository management, code fetching, workspace associations)
- **API Routes**: OAuth callbacks only
- **Service Layer**: Reusable business logic (GitHub OAuth, GitHub API, encryption)
- **Hybrid Pattern**: Matches existing codebase patterns and provides best DX

This architecture:
✅ Follows existing codebase patterns  
✅ Provides excellent developer experience  
✅ Maintains security best practices  
✅ Scales to future providers (GitLab, Bitbucket)  
✅ Minimizes code duplication  
✅ Supports both web UI and future API access  

## References

- Next.js 15 Server Actions: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
- GitHub OAuth: https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- Existing codebase patterns: `src/app/actions/`, `src/app/api/`
- Constitution Principle III: Service-Oriented Architecture
