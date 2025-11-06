# Research: Private Repository Support

**Date**: November 6, 2025  
**Phase**: 0 (Research & Analysis)  
**Status**: Complete

## Overview

This document resolves all technical unknowns identified in `plan.md` for implementing private repository support via GitHub OAuth integration.

## 1. GitHub OAuth 2.0 Flow

### Decision: OAuth App (not GitHub App)

**Chosen**: GitHub OAuth App  
**Rationale**: 
- Simpler implementation (fewer permissions to manage)
- User-centric authorization (access to user's repositories)
- No webhook infrastructure needed
- No installation process required

**GitHub App** alternative rejected because:
- More complex setup (webhooks, installation lifecycle)
- Designed for integrations that act on behalf of the app
- Overkill for read-only repository access
- Would require additional infrastructure for webhook handling

### Required OAuth Scopes

**Decision**: Request `repo` scope

**Rationale**:
- `repo` grants full access to public and private repositories (read/write)
- Includes: `repo:status`, `repo_deployment`, `public_repo`, `repo:invite`, `security_events`
- For read-only access to private repos, we need full `repo` scope (GitHub doesn't offer a read-only private repo scope)
- Alternative `public_repo` only covers public repositories

**Additional scope**: `read:user`
- Gets user profile information (username, display name, avatar)
- Needed for displaying connection information in UI

**Final scopes**: `repo read:user`

### OAuth Flow Steps

1. **Initiate OAuth**:
   ```
   GET https://github.com/login/oauth/authorize
   Parameters:
   - client_id: {GITHUB_CLIENT_ID}
   - redirect_uri: {APP_URL}/api/auth/github/callback
   - scope: repo read:user
   - state: {CSRF_TOKEN} (random string stored in session)
   - allow_signup: true
   ```

2. **Handle Callback**:
   ```
   GET /api/auth/github/callback?code={CODE}&state={STATE}
   - Verify state matches session (CSRF protection)
   - Exchange code for access token
   ```

3. **Token Exchange**:
   ```
   POST https://github.com/login/oauth/access_token
   Body:
   - client_id: {GITHUB_CLIENT_ID}
   - client_secret: {GITHUB_CLIENT_SECRET}
   - code: {CODE}
   - redirect_uri: {APP_URL}/api/auth/github/callback
   
   Response:
   - access_token: {TOKEN}
   - token_type: bearer
   - scope: repo,read:user
   ```

### Token Lifecycle

**Decision**: GitHub OAuth tokens do NOT expire automatically

**Key Points**:
- Tokens remain valid until user revokes access
- No refresh token needed (GitHub OAuth Apps don't use refresh tokens)
- Token can be revoked by user at: https://github.com/settings/applications
- Token validation: Call GitHub API; 401 response = token revoked

**Token Validation Strategy**:
- Before using token: Test with lightweight API call (`GET /user`)
- On 401 error: Mark token as invalid, prompt re-authentication
- Store `lastUsedAt` timestamp on successful use

## 2. Token Encryption Strategy

### Decision: AES-256-GCM Encryption

**Algorithm**: AES-256-GCM (Galois/Counter Mode)

**Rationale**:
- Industry standard for data encryption at rest
- Authenticated encryption (prevents tampering)
- Fast performance in Node.js (native crypto module)
- NIST approved

**Alternatives Considered**:
- **AES-256-CBC**: Rejected—no authentication, vulnerable to padding oracle attacks
- **RSA**: Rejected—slower, designed for key exchange not bulk data
- **Bcrypt**: Rejected—one-way hash, can't decrypt tokens

### Encryption Key Management

**Decision**: Store encryption key in environment variable with rotation strategy

**Primary Key**: `TOKEN_ENCRYPTION_KEY` environment variable
- 32-byte (256-bit) random key
- Generated using: `openssl rand -hex 32`
- Never committed to version control
- Different keys for dev/staging/production

**Key Rotation Strategy**:
- Support multiple keys: `TOKEN_ENCRYPTION_KEY` (current), `TOKEN_ENCRYPTION_KEY_OLD` (previous)
- When rotating: Keep old key to decrypt existing tokens, re-encrypt with new key on next use
- Gradual migration: Tokens re-encrypted lazily as users authenticate

**Storage Format**:
```
{algorithm}:{iv}:{authTag}:{encryptedData}
Example: aes-256-gcm:a1b2c3...:d4e5f6...:g7h8i9...
```

**Encryption Process**:
1. Generate random IV (Initialization Vector) - 16 bytes
2. Encrypt token with AES-256-GCM
3. Get authentication tag (16 bytes)
4. Store: `algorithm:iv:authTag:encryptedData` in database

**Decryption Process**:
1. Parse stored string: extract algorithm, IV, auth tag, encrypted data
2. Decrypt using AES-256-GCM with key and IV
3. Verify auth tag (ensures data integrity)
4. Return plaintext token

### Implementation Details

**Node.js Crypto Module**:
```typescript
import { randomBytes, createCipheriv, createDecipheriv } from 'crypto'

function encryptToken(token: string, key: Buffer): string {
  const iv = randomBytes(16)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  
  let encrypted = cipher.update(token, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const authTag = cipher.getAuthTag().toString('hex')
  
  return `aes-256-gcm:${iv.toString('hex')}:${authTag}:${encrypted}`
}

function decryptToken(encryptedString: string, key: Buffer): string {
  const [algorithm, ivHex, authTagHex, encrypted] = encryptedString.split(':')
  
  const decipher = createDecipheriv(algorithm, key, Buffer.from(ivHex, 'hex'))
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'))
  
  let decrypted = decipher.update(encrypted, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  
  return decrypted
}
```

## 3. GitHub API Rate Limits

### Rate Limit Details

**Authenticated Requests**: 5,000 requests per hour per user
- Rate limit is per OAuth token (per user)
- Resets hourly
- Rate limit headers included in every response

**Response Headers**:
```
X-RateLimit-Limit: 5000
X-RateLimit-Remaining: 4999
X-RateLimit-Reset: 1699564800 (Unix timestamp)
X-RateLimit-Resource: core
```

### Decision: Implement Rate Limit Handling with Caching

**Strategy**:
1. **Check rate limit headers** on every response
2. **Cache repository lists** for 5 minutes (reduce API calls)
3. **Show rate limit warnings** when remaining < 100 requests
4. **Graceful degradation** when rate limit exceeded

**Caching Strategy**:
- Cache repository lists in memory (Redis in future)
- Cache key: `github:repos:${userId}:${connectionId}`
- TTL: 5 minutes
- Invalidate on: User explicitly refreshes, connection changes

**Rate Limit Error Handling**:
```typescript
if (response.status === 403 && response.headers.get('X-RateLimit-Remaining') === '0') {
  const resetTime = parseInt(response.headers.get('X-RateLimit-Reset') || '0')
  const resetDate = new Date(resetTime * 1000)
  
  throw new RateLimitError(`GitHub rate limit exceeded. Resets at ${resetDate.toLocaleTimeString()}`)
}
```

**User Experience**:
- Show rate limit status in UI: "4,850 / 5,000 requests remaining"
- When near limit: "You're approaching GitHub's rate limit. Consider waiting before making more requests."
- When exceeded: "You've hit GitHub's rate limit. It will reset at {TIME}. Try again then."

## 4. Token Refresh & Expiration

### Decision: Detect Revoked Tokens via API Errors

**GitHub OAuth Tokens**:
- Do NOT expire automatically
- No refresh token mechanism for OAuth Apps
- Tokens become invalid when:
  - User revokes access manually
  - User changes password (revokes all tokens)
  - OAuth app is deleted

**Detection Strategy**:

1. **Pre-emptive Validation** (optional, adds latency):
   - Before critical operations: Call `GET /user` to verify token
   - If 401: Token revoked, mark as invalid

2. **Reactive Detection** (preferred):
   - Attempt repository operation
   - On 401/403: Token invalid, mark as expired
   - Prompt re-authentication

**Database Tracking**:
```typescript
interface SourceControlConnection {
  lastUsedAt: Date        // Updated on successful API call
  expiresAt: Date | null  // NULL for GitHub (doesn't expire)
  isValid: boolean        // FALSE if token revoked
}
```

**Re-Authentication UX**:
1. User clicks "Code" → selects "Private Repo"
2. System detects invalid token (401 from GitHub)
3. Show dialog: "Your GitHub connection expired. Reconnect to continue."
4. Button: "Reconnect GitHub" → Initiate OAuth flow
5. After OAuth: Update existing connection (don't create new one)
6. Resume original action (code selection)

**Workspace Association Preservation**:
- When token expires: Keep workspace-repository associations
- After re-authentication: Associations still work (repositoryId unchanged)
- User doesn't need to re-select repository

## 5. Multi-Account Support

### Decision: Support Multiple Connections with Clear Account Identification

**Data Model**:
- User can have multiple `SourceControlConnection` records
- Each connection = one GitHub account
- Each connection has multiple `SourceControlRepository` records
- Each workspace has ONE repository association

**UI Patterns**:

**Repository Selection Dialog**:
```
┌─────────────────────────────────────────────┐
│ Select Repository                           │
├─────────────────────────────────────────────┤
│                                             │
│ GitHub Account: johndoe                     │
│ ├─ my-private-repo (Private)                │
│ ├─ company-project (Private)                │
│ └─ open-source-lib (Public)                 │
│                                             │
│ GitHub Account: jane-work                   │
│ ├─ work-api (Private)                       │
│ └─ internal-tools (Private)                 │
│                                             │
│ [+ Connect Another GitHub Account]          │
└─────────────────────────────────────────────┘
```

**Account Grouping**:
- Group repositories by `SourceControlConnection.displayName` (GitHub username)
- Show account avatar + username for each connection
- Use ComboBox component from shadcn/ui with grouped options

**Association Logic**:
```typescript
// Workspace -> Repository (One-to-One)
WorkspaceSourceControlSettings {
  workspaceId: unique  // One workspace = one repository
  repositoryId: foreignKey
}

// Repository -> Connection (Many-to-One)
SourceControlRepository {
  connectionId: foreignKey  // Multiple repos per connection
}

// Connection -> User (Many-to-One)
SourceControlConnection {
  userId: foreignKey  // User can have multiple GitHub accounts
}
```

**Account Switching**:
- User can change workspace association to any repository from any connected account
- No need to disconnect/reconnect GitHub account
- Just update `WorkspaceSourceControlSettings.repositoryId`

## 6. Security Best Practices

### Decision: Implement CSRF Protection with State Parameter

**CSRF Protection**:
- Generate random `state` parameter on OAuth initiation
- Store in user session (encrypted cookie)
- Verify on callback: `callbackState === sessionState`
- Prevents: Attacker tricking user into authorizing attacker's GitHub account

**Implementation**:
```typescript
// Initiate OAuth
const state = randomBytes(32).toString('hex')
await setSessionData({ oauthState: state })
const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&state=${state}...`

// Callback
const { code, state: callbackState } = params
const sessionData = await getSessionData()
if (callbackState !== sessionData.oauthState) {
  throw new Error('Invalid state parameter - possible CSRF attack')
}
```

### PKCE Flow

**Decision**: NOT needed for server-side OAuth Apps

**PKCE (Proof Key for Code Exchange)**:
- Designed for public clients (mobile apps, SPAs)
- Protects against authorization code interception
- Not necessary for server-side applications (client secret already provides security)

**GitHub's Position**:
- PKCE not supported for GitHub OAuth Apps
- Only relevant for GitHub Apps with device flow
- Server-side apps secured by client secret

### Token Storage Security

**Decision**: Encrypt tokens in database, never log plaintext

**Security Rules**:
1. **Never log tokens**: Redact in logs (`token: <redacted>`)
2. **Encrypt at rest**: All tokens encrypted in database
3. **Secure in transit**: HTTPS only (Vercel automatic)
4. **Environment variables**: Encryption keys in secure env vars
5. **No client exposure**: Tokens never sent to browser

**Logging Example**:
```typescript
console.log('RAJA: GitHub API call', {
  userId: userId,
  endpoint: '/user/repos',
  token: '<redacted>',  // NEVER log actual token
})
```

### OAuth Redirect URI Validation

**Decision**: Whitelist exact redirect URIs in GitHub OAuth App settings

**Configuration**:
- Development: `http://localhost:3000/api/auth/github/callback`
- Production: `https://app.aiplatform.com/api/auth/github/callback`
- GitHub validates redirect_uri matches registered URIs
- Prevents: Open redirect attacks

### Scope Minimization

**Decision**: Request only necessary scopes (`repo`, `read:user`)

**Rationale**:
- Principle of least privilege
- User sees minimal permission request
- Reduces security risk if token compromised
- Can request additional scopes later if needed

**NOT requesting**:
- `admin:org`: Not needed
- `delete_repo`: Not needed
- `write:discussion`: Not needed
- `user:email`: Not needed (get from Supabase session)

## 7. Integration with Existing Code

### Code2Prompt API Client

**Current Implementation** (`src/app/actions/code2prompt-actions.ts`):
```typescript
const source: RepositoryInput = {
  type: 'repository',
  url: input.repositoryUrl,
  accessToken: input.accessToken || undefined,  // ✅ Already supports accessToken!
  branch: input.branch || undefined,
}
```

**Required Changes**: MINIMAL
- Just pass `accessToken` from `SourceControlConnection`
- No changes to code-to-diagram generation flow
- No changes to credit system

### Workflow Integration

**Current Public Repo Flow**:
1. User enters repository URL
2. Call `generatePromptFromCode({ repositoryUrl, diagramType, config })`
3. Code2Prompt fetches code (fails if private)
4. Generate diagram prompt
5. Stream diagram generation

**New Private Repo Flow**:
1. User clicks "Private Repo" option
2. System checks if workspace has repository association
3. If yes: Get `accessToken` from `SourceControlConnection`
4. Call `generatePromptFromCode({ repositoryUrl, accessToken, diagramType, config })`
5. Code2Prompt fetches code with token ✅
6. Same as steps 4-5 above

**Key Insight**: Code2Prompt server already handles authenticated requests. We just need to pass the token!

## 8. Deployment & Configuration

### Environment Variables

**Required**:
```bash
# GitHub OAuth
GITHUB_CLIENT_ID=your_client_id
GITHUB_CLIENT_SECRET=your_client_secret
GITHUB_OAUTH_REDIRECT_URI=https://your-app.com/api/auth/github/callback

# Token Encryption
TOKEN_ENCRYPTION_KEY=your_32_byte_hex_key  # Generate with: openssl rand -hex 32

# Optional (for key rotation)
TOKEN_ENCRYPTION_KEY_OLD=previous_key
```

**Development Setup**:
1. Create GitHub OAuth App: https://github.com/settings/developers
2. Set Authorization callback URL: `http://localhost:3000/api/auth/github/callback`
3. Copy Client ID and Client Secret
4. Add to `.env.local`
5. Generate encryption key: `openssl rand -hex 32`

**Production Setup**:
1. Create separate production GitHub OAuth App
2. Set callback URL to production domain
3. Add environment variables to Vercel project settings
4. Use different encryption key for production
5. Test OAuth flow in staging environment first

### GitHub OAuth App Configuration

**Settings**:
- **Application name**: AI Diagram Maker (or your app name)
- **Homepage URL**: https://your-app.com
- **Authorization callback URL**: https://your-app.com/api/auth/github/callback
- **Enable Device Flow**: No (not needed)
- **Request user authorization (OAuth) during installation**: Yes

## Summary of Decisions

| Research Question | Decision | Rationale |
|-------------------|----------|-----------|
| OAuth App vs GitHub App | OAuth App | Simpler, user-centric, no webhooks needed |
| OAuth Scopes | `repo read:user` | Full private repo access + user profile |
| Token Encryption | AES-256-GCM | Industry standard, authenticated encryption |
| Encryption Key Storage | Environment variables | Secure, supports rotation |
| Token Expiration | No expiration (detect revocation) | GitHub OAuth tokens don't expire |
| Rate Limiting | Cache + graceful degradation | Reduce API calls, user-friendly errors |
| Multi-Account Support | Multiple connections per user | Flexibility for users with multiple GitHub accounts |
| CSRF Protection | State parameter | Prevent authorization hijacking |
| PKCE | Not implemented | Not needed for server-side apps |
| Integration Changes | Minimal (just pass token) | Code2Prompt already supports auth |

## Next Steps

1. ✅ Research complete
2. ⏳ Phase 1: Generate data-model.md (entity relationships, encryption details)
3. ⏳ Phase 1: Generate API contracts (OpenAPI specs)
4. ⏳ Phase 1: Generate quickstart.md (developer setup guide)
5. ⏳ Phase 1: Update agent context

---

**Research Status**: ✅ Complete  
**All Unknowns Resolved**: Yes  
**Ready for**: Phase 1 Design

