# Quickstart: Private Repository Support

**Date**: November 6, 2025  
**Phase**: 1 (Design & Contracts)  
**Audience**: Developers implementing private repository support

## Overview

This guide helps you set up your development environment and understand the implementation architecture for private repository support via GitHub OAuth integration.

## Prerequisites

Before you begin, ensure you have:

- [x] Node.js 18+ installed
- [x] PostgreSQL database running (or Supabase project)
- [x] GitHub account for creating OAuth App
- [x] Access to the codebase
- [x] Development environment configured (`.env.local` with database credentials)

## 1. GitHub OAuth App Setup

### Create GitHub OAuth App

1. **Navigate to GitHub Settings**:
   - Go to: https://github.com/settings/developers
   - Click: "OAuth Apps" → "New OAuth App"

2. **Configure OAuth App**:
   ```
   Application name: AI Diagram Maker (Dev)
   Homepage URL: http://localhost:3000
   Authorization callback URL: http://localhost:3000/api/auth/github/callback
   ```

3. **Get Credentials**:
   - After creation, note the **Client ID**
   - Click "Generate a new client secret" and note the **Client Secret**
   - ⚠️ **Important**: Save the client secret immediately—you can't view it again!

### For Production

Repeat the above steps with production URLs:
```
Application name: AI Diagram Maker
Homepage URL: https://your-production-domain.com
Authorization callback URL: https://your-production-domain.com/api/auth/github/callback
```

**Security Note**: Use separate OAuth Apps for development and production. Never share credentials between environments.

## 2. Environment Variables

### Generate Encryption Key

The token encryption key MUST be a secure 32-byte (256-bit) random key:

```bash
# Generate encryption key (macOS/Linux)
openssl rand -hex 32

# Output example:
# a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0
```

### Add to `.env.local`

Add the following environment variables to your `.env.local` file:

```bash
# GitHub OAuth Configuration
GITHUB_CLIENT_ID=your_github_client_id_here
GITHUB_CLIENT_SECRET=your_github_client_secret_here
GITHUB_OAUTH_REDIRECT_URI=http://localhost:3000/api/auth/github/callback

# Token Encryption
TOKEN_ENCRYPTION_KEY=your_32_byte_hex_key_from_openssl_command

# Optional: For key rotation (future)
# TOKEN_ENCRYPTION_KEY_OLD=previous_key_for_decryption_only
```

### Verify Configuration

Run the configuration validator:

```bash
npm run validate-config
```

Expected output:
```
✅ GitHub OAuth configuration valid
✅ Token encryption key valid
✅ All required environment variables present
```

## 3. Database Schema Verification

The database schema already includes the necessary tables. Verify they exist:

```bash
# Generate Prisma client
npx prisma generate

# Check for migrations
npm run db:create-migration -- --name verify_source_control_schema
```

Expected output: `No schema changes detected`

### Existing Tables

The following tables already exist (no migrations needed):

1. **SourceControlConnection** - OAuth tokens and connection metadata
2. **SourceControlRepository** - Repository information
3. **WorkspaceSourceControlSettings** - Workspace-repository associations

To view schema:
```bash
npx prisma studio
```

## 4. Implementation Architecture

### Architecture Decision: Server Actions vs API Routes

**Decision**: Hybrid approach based on research findings (see `research.md`)

- **Server Actions**: All user-initiated operations (repository management, code fetching, workspace associations)
- **API Routes**: OAuth callbacks only (required for external redirects)

**Rationale**: Server Actions provide better DX for authenticated operations, while OAuth callbacks require API routes for external redirect handling.

### Directory Structure

```
src/
├── app/
│   ├── actions/
│   │   ├── code2prompt-actions.ts          # ✅ Existing - already supports accessToken
│   │   ├── github-oauth-actions.ts         # ⏳ NEW - OAuth initiation (Server Action)
│   │   └── source-control-actions.ts       # ⏳ NEW - All repository operations (Server Actions)
│   │
│   ├── api/
│   │   └── auth/
│   │       └── github/
│   │           └── callback/
│   │               └── route.ts             # ⏳ NEW - OAuth callback ONLY (API Route)
│   │
│   └── account/
│       └── source-control/
│           └── page.tsx                     # ⏳ NEW - Settings page
│
├── components/
│   └── github/
│       ├── github-oauth-dialog.tsx         # ⏳ NEW - OAuth UI
│       ├── repository-selector.tsx         # ⏳ NEW - Repo selection
│       └── connection-status.tsx           # ⏳ NEW - Status display
│
├── lib/
│   └── server/
│       ├── github-oauth-service.ts         # ⏳ NEW - OAuth logic
│       ├── github-api-service.ts           # ⏳ NEW - GitHub API
│       └── token-encryption.ts             # ⏳ NEW - Encryption
│
└── prisma/
    └── sourceControlFunctions.ts            # ⏳ NEW - Database functions
```

**Legend**:
- ✅ Existing code (already supports private repos!)
- ⏳ New files to be implemented

### Key Insight

**The existing `code2prompt-actions.ts` already supports private repositories!**

Line 86 in `src/app/actions/code2prompt-actions.ts`:
```typescript
const source: RepositoryInput = {
  type: 'repository',
  url: input.repositoryUrl,
  accessToken: input.accessToken || undefined,  // ✅ Already here!
  branch: input.branch || undefined,
}
```

**What this means**: 
- The Code2Prompt API client is ready for private repos
- We just need to:
  1. Get `accessToken` via GitHub OAuth
  2. Store it securely (encrypted)
  3. Pass it when calling `generatePromptFromCode()`

## 5. Implementation Flow

### OAuth Flow (High-Level)

```
1. User clicks "Private Repo" in chat interface
   ↓
2. System checks if workspace has repository association
   ↓
3. If NO association:
   → Redirect to /api/auth/github/authorize
   → GitHub shows authorization page
   → User approves
   → GitHub redirects to /api/auth/github/callback?code=xxx
   → Exchange code for access token
   → Store encrypted token in SourceControlConnection
   → Fetch user's repositories from GitHub
   → Store repositories in SourceControlRepository
   → Show repository selector
   ↓
4. User selects repository
   → Store association in WorkspaceSourceControlSettings
   ↓
5. Show code selection interface (files/folders)
   ↓
6. User submits code selection
   → Get accessToken from SourceControlConnection (decrypt)
   → Call generatePromptFromCode({ repositoryUrl, accessToken, ... })
   → Code2Prompt fetches code from private repo ✅
   → Generate diagram as usual
```

### Token Flow

```
GitHub OAuth → Access Token (plaintext)
    ↓
Encrypt with AES-256-GCM
    ↓
Store in database (accessToken column)
    ↓
Later: Retrieve from database
    ↓
Decrypt with same key
    ↓
Pass to Code2Prompt API
    ↓
Code2Prompt uses token for GitHub API calls
```

## 6. Development Workflow

### Step 1: Implement Token Encryption

**File**: `src/lib/server/token-encryption.ts`

**Purpose**: Encrypt/decrypt OAuth tokens using AES-256-GCM

**Key Functions**:
- `encryptToken(plaintext: string): string`
- `decryptToken(encrypted: string): string`

**Reference**: See `research.md` Section 2 for complete implementation

### Step 2: Implement Prisma Functions

**File**: `src/prisma/sourceControlFunctions.ts`

**Purpose**: Database operations for source control entities

**Key Functions**:
- `createSourceControlConnection(userId, provider, accessToken, displayName, metadata)`
- `getSourceControlConnections(userId, provider?)`
- `deactivateSourceControlConnection(connectionId)`
- `createOrUpdateRepository(connectionId, externalId, fullName, ...)`
- `associateRepositoryWithWorkspace(workspaceId, repositoryId, branch)`
- `getWorkspaceSourceControlSettings(workspaceId)`

**Pattern**: Follow existing Prisma functions in `src/prisma/*Functions.ts`

### Step 3: Implement GitHub OAuth Service

**File**: `src/lib/server/github-oauth-service.ts`

**Purpose**: Handle GitHub OAuth flow and token management

**Key Functions**:
- `initiateOAuthFlow(userId, workspaceId?): Promise<{ authUrl: string, state: string }>`
- `handleOAuthCallback(code, state, userId): Promise<SourceControlConnection>`
- `validateAccessToken(accessToken): Promise<boolean>`

**GitHub API Endpoints Used**:
- `POST https://github.com/login/oauth/access_token` - Exchange code for token
- `GET https://api.github.com/user` - Get user info

### Step 4: Implement GitHub API Service

**File**: `src/lib/server/github-api-service.ts`

**Purpose**: Interact with GitHub API

**Key Functions**:
- `listUserRepositories(accessToken): Promise<Repository[]>`
- `getRepositoryMetadata(accessToken, owner, repo): Promise<RepositoryMetadata>`
- `testRepositoryAccess(accessToken, owner, repo): Promise<boolean>`

**GitHub API Endpoints Used**:
- `GET https://api.github.com/user/repos?per_page=100` - List repositories
- `GET https://api.github.com/repos/{owner}/{repo}` - Get repository details

### Step 5: Implement API Route (OAuth Callback Only)

**File**: `src/app/api/auth/github/callback/route.ts`

**Purpose**: Handle GitHub OAuth callback (external redirect)

**Why API Route**: OAuth callbacks require full URL control for external redirects. Server Actions cannot handle this.

**Reference**: See `contracts/github-oauth-api.yaml` for complete API specification

### Step 6: Implement Server Actions (All User Operations)

**Files**:
- `src/app/actions/github-oauth-actions.ts`
- `src/app/actions/source-control-actions.ts`

**Purpose**: Server actions called from UI components (preferred over API routes)

**Key Actions**:
- `initiateGitHubOAuthAction(workspaceId?)` - Generate OAuth URL
- `getSourceControlConnectionsAction()` - List connections
- `disconnectSourceControlConnectionAction(connectionId)` - Remove connection
- `listRepositoriesForConnectionAction(connectionId, forceRefresh?)` - List repos
- `listBranchesForRepositoryAction(repositoryId)` - List branches (NEW)
- `associateRepositoryWithWorkspaceAction(workspaceId, repositoryId)` - Link repo (no branch stored)
- `getWorkspaceSourceControlSettingsAction(workspaceId)` - Get current association
- `fetchRepositoryCodeAction(workspaceId, paths, branch, maxFiles?)` - Fetch code with branch selection

**Branch Selection**: Branch is passed per request, NOT stored in workspace settings

**Reference**: See `contracts/server-actions-api.yaml` for complete specification

### Step 7: Implement UI Components

**Files**:
- `src/components/github/github-oauth-dialog.tsx` - OAuth connection UI
- `src/components/github/repository-selector.tsx` - Repository selection dropdown
- `src/components/github/branch-selector.tsx` - Branch selection dropdown (NEW)
- `src/components/github/connection-status.tsx` - Connection status display
- `src/components/github/code-selection-interface.tsx` - File/folder + branch selection

**UI Framework**: shadcn/ui components (Button, Dialog, Select, Alert, Card)

**Branch Selector Component**: 
- Fetches branches via `listBranchesForRepositoryAction()`
- Preselects default branch
- User can change before generating diagram
- No branch is stored in workspace settings

### Step 8: Update Code2Prompt Actions

**File**: `src/app/actions/code2prompt-actions.ts`

**Changes**: Minimal—just fetch and pass `accessToken`

```typescript
// Before calling generatePromptFromCode:
const settings = await getWorkspaceSourceControlSettings(workspaceId)
const accessToken = settings 
  ? decryptToken(settings.repository.connection.accessToken)
  : undefined

// Pass to existing function
await generatePromptFromCode({
  repositoryUrl,
  accessToken,  // ← Add this
  diagramType,
  config
})
```

## 7. Testing Strategy

### Unit Tests

**Token Encryption** (`src/lib/server/__tests__/token-encryption.test.ts`):
```typescript
describe('Token Encryption', () => {
  it('should encrypt and decrypt tokens correctly', () => {
    const plaintext = 'ghp_abc123def456'
    const encrypted = encryptToken(plaintext)
    const decrypted = decryptToken(encrypted)
    expect(decrypted).toBe(plaintext)
  })
  
  it('should produce different ciphertext for same plaintext', () => {
    const plaintext = 'ghp_abc123def456'
    const encrypted1 = encryptToken(plaintext)
    const encrypted2 = encryptToken(plaintext)
    expect(encrypted1).not.toBe(encrypted2) // Different IVs
  })
})
```

**Prisma Functions** (`src/prisma/__tests__/sourceControlFunctions.test.ts`):
```typescript
describe('Source Control Functions', () => {
  it('should create connection with encrypted token', async () => {
    const connection = await createSourceControlConnection(
      userId,
      'github',
      'ghp_test_token',
      'testuser',
      { username: 'testuser' }
    )
    
    expect(connection.accessToken).toContain('aes-256-gcm:')
    expect(connection.displayName).toBe('testuser')
  })
})
```

### Integration Tests

**OAuth Flow** (E2E):
1. Mock GitHub OAuth endpoints
2. Initiate OAuth flow
3. Handle callback with mock code
4. Verify connection created
5. Verify token encrypted
6. Verify repositories synced

**Code Fetching** (E2E):
1. Create connection with test token
2. Associate repository with workspace
3. Call `generatePromptFromCode()`
4. Verify token passed to Code2Prompt API
5. Verify code fetched successfully

### Manual Testing

**OAuth Flow**:
```bash
# Start dev server
npm run dev

# Open browser
open http://localhost:3000/dashboard

# Click "Code" icon → "Private Repo"
# Should redirect to GitHub OAuth page
# Authorize application
# Should return to app with connection created
```

**Token Validation**:
```bash
# Create a test script
node -e "
  const { decryptToken } = require('./src/lib/server/token-encryption')
  const encrypted = 'aes-256-gcm:...'  // Copy from database
  const decrypted = decryptToken(encrypted)
  console.log('Token valid:', decrypted.startsWith('ghp_'))
"
```

## 8. Deployment Checklist

### Pre-Deployment

- [ ] Create production GitHub OAuth App
- [ ] Generate production encryption key: `openssl rand -hex 32`
- [ ] Add environment variables to Vercel/production:
  - `GITHUB_CLIENT_ID`
  - `GITHUB_CLIENT_SECRET`
  - `GITHUB_OAUTH_REDIRECT_URI`
  - `TOKEN_ENCRYPTION_KEY`
- [ ] Verify database schema (no migrations needed)
- [ ] Run tests: `npm test`
- [ ] Run linter: `npm run lint`
- [ ] Build successfully: `npm run build`
- [ ] Validate config: `npm run validate-config`

### Post-Deployment

- [ ] Test OAuth flow in production
- [ ] Verify tokens encrypted in database
- [ ] Test repository listing
- [ ] Test workspace association
- [ ] Test diagram generation with private repo
- [ ] Monitor logs for errors
- [ ] Check GitHub API rate limits

## 9. Security Checklist

- [ ] OAuth state parameter implemented (CSRF protection)
- [ ] Tokens encrypted before database storage (AES-256-GCM)
- [ ] Encryption key stored in environment variables (never committed)
- [ ] Tokens never logged in plaintext
- [ ] Tokens never sent to client/browser
- [ ] Authorization checks on all API endpoints (`userId` validation)
- [ ] HTTPS enforced (automatic on Vercel)
- [ ] GitHub OAuth redirect URI whitelisted
- [ ] Client secret kept secure (separate for dev/prod)

## 10. Troubleshooting

### Issue: OAuth redirect not working

**Symptoms**: After GitHub authorization, callback returns 404

**Solution**:
1. Verify callback URL in GitHub OAuth App settings matches exactly
2. Check `GITHUB_OAUTH_REDIRECT_URI` in `.env.local`
3. Ensure API route exists: `src/app/api/auth/github/callback/route.ts`

### Issue: Token decryption fails

**Symptoms**: `Error: Unsupported state or unable to authenticate data`

**Solution**:
1. Verify `TOKEN_ENCRYPTION_KEY` matches the key used for encryption
2. Check encrypted string format: `aes-256-gcm:iv:authTag:ciphertext`
3. Ensure key is 32 bytes (64 hex characters)

### Issue: GitHub API returns 401

**Symptoms**: `Failed to fetch repositories - 401 Unauthorized`

**Solution**:
1. Token may be revoked—check `isActive` flag in database
2. Verify token decryption works correctly
3. Check GitHub Personal Access Tokens page for app authorization
4. Re-authenticate: Mark connection inactive, prompt user to reconnect

### Issue: Rate limit exceeded

**Symptoms**: `GitHub rate limit exceeded. Try again in X minutes.`

**Solution**:
1. Implement caching for repository lists (5-minute TTL)
2. Show rate limit status in UI
3. Inform users to wait before retrying
4. Consider using conditional requests (ETags) for GitHub API

## 11. Resources

### Documentation

- [GitHub OAuth Apps](https://docs.github.com/en/developers/apps/building-oauth-apps)
- [GitHub REST API](https://docs.github.com/en/rest)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Next.js App Router](https://nextjs.org/docs/app)
- [Vercel AI SDK](https://sdk.vercel.ai/docs)

### Internal Documentation

- `specs/001-private-repo-support/spec.md` - Feature specification
- `specs/001-private-repo-support/research.md` - Technical research
- `specs/001-private-repo-support/data-model.md` - Database schema details
- `specs/001-private-repo-support/contracts/` - API contracts (OpenAPI)
- `docs/CLAUDE.md` - Project overview and architecture

### Example Implementations

- `src/lib/server/chat-service.ts` - Service layer pattern
- `src/prisma/userPlanFunctions.ts` - Prisma functions pattern
- `src/app/api/chat/route.ts` - API route pattern
- `src/components/ui/` - shadcn/ui components

## 12. Next Steps

After setup is complete:

1. ✅ Review implementation plan: `specs/001-private-repo-support/plan.md`
2. ⏳ Implement Phase 2 tasks (generated via `/speckit.tasks` command)
3. ⏳ Write tests for each component
4. ⏳ Build UI components with shadcn/ui
5. ⏳ Integration testing with real GitHub OAuth
6. ⏳ Deploy to staging environment
7. ⏳ User acceptance testing
8. ⏳ Deploy to production

---

**Quickstart Status**: ✅ Complete  
**Environment Setup**: Ready for implementation  
**Next Command**: `/speckit.tasks` to generate implementation tasks

