# Data Model: Private Repository Support

**Date**: November 6, 2025  
**Phase**: 1 (Design & Contracts)  
**Status**: Complete

## Overview

This document defines the data model for private repository support. The schema leverages existing entities in `prisma/schema.prisma` that were designed with source control integration in mind.

## Entity Relationship Diagram

```
Users (1) ──────(n) SourceControlConnection (1) ──────(n) SourceControlRepository
                                                                     │
                                                                    (n)
                                                                     │
                                                                    (1)
                                             Workspace (1) ──────(1) WorkspaceSourceControlSettings
                                                  │
                                                 (n)
                                                  │
                                                 (1)
                                               Diagram
```

**Key Relationships**:
- One user can have multiple GitHub accounts (multiple `SourceControlConnection`)
- One GitHub connection can have multiple repositories (multiple `SourceControlRepository`)
- One workspace has ONE repository association (one `WorkspaceSourceControlSettings`)
- One repository can be used by multiple workspaces (many `WorkspaceSourceControlSettings`)

## Entity Definitions

### 1. SourceControlConnection

**Purpose**: Represents a user's GitHub App installation connection to a source control provider (GitHub, GitLab, etc.)

```prisma
model SourceControlConnection {
  id                String    @id @default(cuid())
  userId            String
  provider          String    // 'github', 'gitlab', 'bitbucket'
  displayName       String
  
  // OAuth tokens (encrypt at application level) - kept for backward compatibility with other providers
  accessToken       String    @db.Text
  refreshToken      String?   @db.Text
  tokenExpiresAt    DateTime? @db.Timestamptz(6)
  
  // GitHub App installation ID (only for GitHub Apps, null for OAuth Apps and other providers)
  githubInstallationId String?
  
  // Provider metadata as JSON
  metadata          Json?     // username, avatar, email, account_id, etc.
  
  isActive          Boolean   @default(true)
  createdAt         DateTime  @default(now()) @db.Timestamptz(6)
  updatedAt         DateTime  @updatedAt @db.Timestamptz(6)
  
  user              Users     @relation(fields: [userId], references: [id], onDelete: Cascade)
  repositories      SourceControlRepository[]
  
  @@index([userId, provider])
  @@index([userId, isActive])
  @@index([githubInstallationId])
}
```

**Field Details**:

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `id` | String | Yes | Unique identifier (CUID) | Auto-generated |
| `userId` | String | Yes | Foreign key to Users table | Must exist in Users |
| `provider` | String | Yes | Source control provider | Must be: 'github', 'gitlab', or 'bitbucket' |
| `displayName` | String | Yes | Display name (GitHub account/organization) | 1-255 characters |
| `accessToken` | String | Yes | Encrypted OAuth access token (legacy, for other providers) | Encrypted with AES-256-GCM, may be empty for GitHub App |
| `refreshToken` | String | No | Encrypted OAuth refresh token (legacy, for other providers) | Encrypted with AES-256-GCM, NULL for GitHub |
| `tokenExpiresAt` | DateTime | No | Token expiration timestamp (legacy, for other providers) | NULL for GitHub App |
| `githubInstallationId` | String | No | GitHub App installation ID | Only set for GitHub App installations, NULL for OAuth or other providers |
| `metadata` | Json | No | Provider-specific metadata | JSON object |
| `isActive` | Boolean | Yes | Connection is valid and usable | Default: true, false if revoked/uninstalled |
| `createdAt` | DateTime | Yes | Creation timestamp | Auto-generated |
| `updatedAt` | DateTime | Yes | Last update timestamp | Auto-updated |

**Metadata Structure** (GitHub App):
```json
{
  "account_type": "User", // or "Organization"
  "account_login": "johndoe",
  "account_id": "12345",
  "avatar_url": "https://avatars.githubusercontent.com/u/12345",
  "profile_url": "https://github.com/johndoe",
  "installation_id": "67890"
}
```

**GitHub App Installation ID Storage**:
- `githubInstallationId` stores the GitHub App installation ID (numeric string)
- Installation access tokens are generated on-demand from the installation ID using GitHub App JWT
- No token storage needed - tokens are ephemeral and generated per API request
- Installation ID is immutable and provided by GitHub via webhook events

**Legacy OAuth Token Storage** (for other providers):
- `accessToken` and `refreshToken` fields are kept for backward compatibility with other providers (GitLab, Bitbucket)
- For GitHub App installations, these fields may be empty
- If used, tokens MUST be encrypted before storage
- Encryption format: `aes-256-gcm:{iv}:{authTag}:{encryptedData}`
- Encryption handled by `src/lib/server/token-encryption.ts`
- Tokens NEVER stored in plaintext

**State Transitions**:
```
[Created] → isActive=true, githubInstallationId set (via webhook)
    ↓
[In Use] → Installation access tokens generated on-demand for API calls
    ↓
[Installation Revoked] → isActive=false (detected via webhook or 401 from GitHub)
    ↓
[Reinstalled] → isActive=true, new githubInstallationId, updatedAt changed
```

**Indexes**:
- `(userId, provider)` - Fast lookup of user's connections by provider
- `(userId, isActive)` - Fast lookup of user's active connections
- `(githubInstallationId)` - Fast lookup by GitHub App installation ID (for webhook processing)

**Cascade Behavior**:
- Delete user → Delete all connections (and repositories)
- Deactivate connection → Keep repositories (for history)

### 2. SourceControlRepository

**Purpose**: Represents a specific repository accessible through a source control connection

```prisma
model SourceControlRepository {
  id                String                  @id @default(cuid())
  connectionId      String
  externalId        String                  // Provider's repository ID
  fullName          String                  // "owner/repo"
  defaultBranch     String
  isPrivate         Boolean
  url               String
  
  metadata          Json?                   // description, stars, language, etc.
  
  createdAt         DateTime                @default(now()) @db.Timestamptz(6)
  updatedAt         DateTime                @updatedAt @db.Timestamptz(6)
  
  connection        SourceControlConnection @relation(fields: [connectionId], references: [id], onDelete: Cascade)
  workspaceSettings WorkspaceSourceControlSettings[]
  
  @@unique([connectionId, externalId])
  @@index([connectionId])
}
```

**Field Details**:

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `id` | String | Yes | Unique identifier (CUID) | Auto-generated |
| `connectionId` | String | Yes | Foreign key to SourceControlConnection | Must exist |
| `externalId` | String | Yes | GitHub repository ID (numeric) | Provider's unique ID |
| `fullName` | String | Yes | Repository full name | Format: "owner/repo" |
| `defaultBranch` | String | Yes | Default branch name | Usually "main" or "master" |
| `isPrivate` | Boolean | Yes | Repository privacy status | true=private, false=public |
| `url` | String | Yes | Repository URL | Must be valid HTTPS URL |
| `metadata` | Json | No | Repository metadata | JSON object |
| `createdAt` | DateTime | Yes | Creation timestamp | Auto-generated |
| `updatedAt` | DateTime | Yes | Last sync timestamp | Auto-updated |

**Metadata Structure** (GitHub):
```json
{
  "description": "AI-powered diagram generation",
  "stars": 1234,
  "language": "TypeScript",
  "forks": 56,
  "open_issues": 12,
  "size_kb": 5678,
  "pushed_at": "2025-11-06T10:30:00Z"
}
```

**Unique Constraint**:
- `(connectionId, externalId)` - Prevents duplicate repositories per connection
- Allows same repository to be connected via different GitHub accounts

**Indexes**:
- `(connectionId)` - Fast lookup of repositories by connection

**Cascade Behavior**:
- Delete connection → Delete all repositories (and workspace settings)

**Validation Rules**:
1. `fullName` must match pattern: `^[a-zA-Z0-9-]+/[a-zA-Z0-9._-]+$`
2. `url` must start with: `https://github.com/` (for GitHub provider)
3. `externalId` must be unique per `connectionId`
4. `defaultBranch` cannot be empty string

### 3. WorkspaceSourceControlSettings

**Purpose**: Associates a workspace with a repository and defines source control preferences

```prisma
model WorkspaceSourceControlSettings {
  id                String                   @id @default(cuid())
  workspaceId       String                   @unique
  repositoryId      String
  
  // Storage preferences
  storagePreference String                   // 'database' or 'source_control'
  branch            String                   // Branch to commit to
  destinationPath   String                   @default("/diagrams")
  
  // Export formats to commit (array of format strings)
  exportFormats     String[]                 @default([])
  
  autoCommit        Boolean                  @default(true)
  
  createdAt         DateTime                 @default(now()) @db.Timestamptz(6)
  updatedAt         DateTime                 @updatedAt @db.Timestamptz(6)
  
  workspace         Workspace                @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  repository        SourceControlRepository  @relation(fields: [repositoryId], references: [id], onDelete: Cascade)
  
  @@index([workspaceId])
  @@index([repositoryId])
}
```

**Field Details**:

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `id` | String | Yes | Unique identifier (CUID) | Auto-generated |
| `workspaceId` | String | Yes | Foreign key to Workspace (UNIQUE) | Must exist, one per workspace |
| `repositoryId` | String | Yes | Foreign key to SourceControlRepository | Must exist |
| `storagePreference` | String | Yes | Where to store diagrams | 'database' or 'source_control' |
| `branch` | String | Yes | Git branch for commits | Must be valid branch name |
| `destinationPath` | String | Yes | Folder path in repository | Must start with '/', default: '/diagrams' |
| `exportFormats` | String[] | Yes | Formats to export on commit | Array of: 'd2', 'png', 'svg', 'mermaid' |
| `autoCommit` | Boolean | Yes | Auto-commit on diagram save | Default: true |
| `createdAt` | DateTime | Yes | Creation timestamp | Auto-generated |
| `updatedAt` | DateTime | Yes | Last update timestamp | Auto-updated |

**Unique Constraint**:
- `workspaceId` - One workspace can only have ONE repository association

**Indexes**:
- `(workspaceId)` - Fast lookup by workspace (unique)
- `(repositoryId)` - Fast lookup of all workspaces using a repository

**Cascade Behavior**:
- Delete workspace → Delete settings
- Delete repository → Delete settings (user must re-associate)

**Validation Rules**:
1. `storagePreference` must be: 'database' OR 'source_control'
2. `branch` must match Git branch name pattern: `^[a-zA-Z0-9._/-]+$`
3. `destinationPath` must start with '/'
4. `exportFormats` array items must be: 'd2', 'png', 'svg', or 'mermaid'

**For Private Repo Feature (Phase 1)**:
- Only `repositoryId` is used for workspace association
- `branch` is selected per diagram run (not stored in settings)
- `storagePreference` defaults to 'database' (source control storage is future phase)
- `autoCommit`, `destinationPath`, `exportFormats` not used in Phase 1

**Branch Selection Strategy** (from clarifications):
- Users choose branch for each diagram generation
- Default branch is preselected in UI
- Branch selection is part of code selection interface
- No commit SHA support (branch names only)

## Access Patterns & Queries

### 1. Check if Workspace Has Repository

**Use Case**: Chat interface needs to determine if user has repository connected

```typescript
// Prisma query
const settings = await prisma.workspaceSourceControlSettings.findUnique({
  where: { workspaceId },
  include: {
    repository: {
      include: {
        connection: true
      }
    }
  }
})

// Result
if (settings) {
  const repositoryUrl = settings.repository.url
  const installationId = settings.repository.connection.githubInstallationId
  // Generate installation access token from installation ID using GitHub App JWT
  // Use token for code fetching
}
```

**Performance**: Single query with joins, indexed by `workspaceId` (unique)

### 2. List User's GitHub App Installations

**Use Case**: Source Control Settings page displays all installations

```typescript
// Prisma query
const connections = await prisma.sourceControlConnection.findMany({
  where: { 
    userId,
    provider: 'github',
    isActive: true
  },
  include: {
    repositories: {
      include: {
        workspaceSettings: {
          include: {
            workspace: {
              select: { id: true, name: true }
            }
          }
        }
      }
    }
  },
  orderBy: { createdAt: 'desc' }
})
```

**Performance**: Indexed by `(userId, isActive)`, returns nested structure

### 3. Get Repositories for Connection

**Use Case**: Repository selector needs to list available repositories

```typescript
// Prisma query
const repositories = await prisma.sourceControlRepository.findMany({
  where: { connectionId },
  orderBy: { fullName: 'asc' }
})
```

**Performance**: Indexed by `connectionId`, sorted alphabetically

### 4. Associate Repository with Workspace

**Use Case**: User selects repository for workspace

```typescript
// Upsert (create or update)
const settings = await prisma.workspaceSourceControlSettings.upsert({
  where: { workspaceId },
  create: {
    workspaceId,
    repositoryId,
    storagePreference: 'database',
    branch: defaultBranch,
    destinationPath: '/diagrams',
  },
  update: {
    repositoryId,
    updatedAt: new Date()
  }
})
```

**Performance**: Unique constraint on `workspaceId` enables fast upsert

### 5. Handle Installation Webhook Events

**Use Case**: GitHub sends webhook when installation is created, deleted, or suspended

```typescript
// Handle installation.created webhook
await prisma.sourceControlConnection.upsert({
  where: { githubInstallationId: installationId },
  create: {
    userId: userId,
    provider: 'github',
    displayName: accountLogin,
    githubInstallationId: installationId,
    metadata: { account_type, account_login, account_id, ... },
    isActive: true
  },
  update: {
    isActive: true,
    updatedAt: new Date()
  }
})

// Handle installation.deleted webhook
await prisma.sourceControlConnection.update({
  where: { githubInstallationId: installationId },
  data: { 
    isActive: false,
    updatedAt: new Date()
  }
})
```

**Performance**: Indexed by `githubInstallationId`, fast webhook processing

## Data Integrity & Constraints

### Foreign Key Constraints

1. **SourceControlConnection → Users**
   - `ON DELETE CASCADE` - Deleting user deletes all connections
   - Ensures no orphaned connections

2. **SourceControlRepository → SourceControlConnection**
   - `ON DELETE CASCADE` - Deleting connection deletes all repositories
   - Ensures no orphaned repositories

3. **WorkspaceSourceControlSettings → Workspace**
   - `ON DELETE CASCADE` - Deleting workspace deletes settings
   - Ensures no orphaned settings

4. **WorkspaceSourceControlSettings → SourceControlRepository**
   - `ON DELETE CASCADE` - Deleting repository deletes settings
   - Forces users to re-associate after repository deletion

### Unique Constraints

1. **SourceControlRepository**: `(connectionId, externalId)`
   - Prevents duplicate repository records per connection
   - Allows same repo via different GitHub accounts

2. **WorkspaceSourceControlSettings**: `workspaceId`
   - One workspace = one repository association
   - User must change (not add multiple)

### Check Constraints

**Application-level validation** (enforced in Prisma functions):

1. **Provider Validation**:
   ```typescript
   if (!['github', 'gitlab', 'bitbucket'].includes(provider)) {
     throw new Error('Invalid provider')
   }
   ```

2. **Storage Preference Validation**:
   ```typescript
   if (!['database', 'source_control'].includes(storagePreference)) {
     throw new Error('Invalid storage preference')
   }
   ```

3. **Token Encryption Validation**:
   ```typescript
   if (!token.startsWith('aes-256-gcm:')) {
     throw new Error('Token must be encrypted before storage')
   }
   ```

## Migration Strategy

### Phase 1: No Migrations Needed

**Reason**: All entities already exist in current schema (`prisma/schema.prisma`)

**Verification**:
```bash
npx prisma generate
npm run db:create-migration -- --name verify_source_control_schema
```

Expected output: `No schema changes detected`

### Future Migrations

**If fields need to be added**:

1. Update `prisma/schema.prisma`
2. Run: `npx prisma generate`
3. Run: `npm run db:create-migration -- --name add_field_name`
4. Review generated SQL in `prisma/migrations/`
5. Test locally
6. Deploy to staging
7. Deploy to production

## Security Considerations

### GitHub App Authentication

**Critical Security Requirement**: GitHub App private key and installation IDs must be handled securely

**GitHub App JWT Generation**:
- Installation access tokens are generated on-demand from installation ID using GitHub App private key
- Private key is stored securely (environment variable, never in code)
- JWT tokens are short-lived (typically 1 hour) and generated per API request
- No long-lived tokens stored in database

**Installation ID Storage**:
- Installation IDs are stored in plaintext (they are not sensitive)
- Installation IDs are immutable identifiers provided by GitHub
- Installation IDs are used to generate ephemeral access tokens

**Legacy OAuth Token Encryption** (for other providers):
- OAuth tokens for other providers (GitLab, Bitbucket) MUST be encrypted before storage
- Encryption Service (`src/lib/server/token-encryption.ts`):
```typescript
export function encryptToken(plaintext: string): string {
  const key = getEncryptionKey() // From TOKEN_ENCRYPTION_KEY env var
  const iv = randomBytes(16)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  
  const authTag = cipher.getAuthTag().toString('hex')
  
  return `aes-256-gcm:${iv.toString('hex')}:${authTag}:${encrypted}`
}

export function decryptToken(encrypted: string): string {
  const key = getEncryptionKey()
  const [algorithm, ivHex, authTagHex, ciphertext] = encrypted.split(':')
  
  const decipher = createDecipheriv(algorithm, key, Buffer.from(ivHex, 'hex'))
  decipher.setAuthTag(Buffer.from(authTagHex, 'hex'))
  
  let decrypted = decipher.update(ciphertext, 'hex', 'utf8')
  decrypted += decipher.final('utf8')
  
  return decrypted
}
```

**Security Rules**:
1. Never log installation access tokens or private keys
2. Never send installation access tokens to client
3. Generate tokens only when needed (just before API call)
4. Validate webhook signatures before processing installation events
5. For legacy OAuth: Never log decrypted tokens, decrypt only when needed

### Access Control

**Authorization Rules**:

1. **Connection Management**:
   - Users can only view/modify their own connections
   - Query filter: `WHERE userId = currentUserId`

2. **Repository Access**:
   - Users can only access repositories via their connections
   - Query filter: `WHERE connection.userId = currentUserId`

3. **Workspace Settings**:
   - Users can only modify settings for their workspaces
   - Query filter: `WHERE workspace.userId = currentUserId`

**Implementation Example**:
```typescript
export async function getUserConnections(userId: string) {
  // Implicit authorization via userId filter
  return await prisma.sourceControlConnection.findMany({
    where: { userId, isActive: true }
  })
}

// ❌ BAD: No authorization check
export async function getConnection(connectionId: string) {
  return await prisma.sourceControlConnection.findUnique({
    where: { id: connectionId }
  })
}

// ✅ GOOD: Authorization included
export async function getConnection(connectionId: string, userId: string) {
  return await prisma.sourceControlConnection.findUnique({
    where: { 
      id: connectionId,
      userId: userId  // Ensures user owns this connection
    }
  })
}
```

## Testing Considerations

### Unit Tests

**Test Cases for GitHub App JWT Generation**:
1. Generate valid JWT from installation ID
2. JWT contains correct claims (iss, exp, iat)
3. JWT can be used to generate installation access token
4. Invalid private key throws error
5. Expired JWT is rejected

**Test Cases for Installation ID Storage**:
1. Store installation ID in connection
2. Retrieve connection by installation ID
3. Update connection status (mark inactive on uninstall)
4. Cascade deletion (user deletion removes connections)
5. Unique constraint on installation ID (if added)

**Test Cases for Legacy OAuth Encryption** (for other providers):
1. Encrypt then decrypt returns original value
2. Different IVs produce different ciphertext
3. Invalid auth tag throws error
4. Wrong encryption key throws error
5. Key rotation works (decrypt with old key, re-encrypt with new)

**Test Cases for Prisma Functions**:
1. Create connection with installation ID
2. Retrieve connection and generate access token
3. Update connection status (mark inactive)
4. Cascade deletion (user deletion removes connections)
5. Unique constraint violation (duplicate externalId)

### Integration Tests

**Test Scenarios**:
1. Full GitHub App installation flow: Install app → Receive webhook → Store installation ID → Generate access token → Use for API call
2. Repository sync: Fetch from GitHub → Store in database → Associate with workspace
3. Installation revocation: Receive uninstall webhook → Mark inactive → Prompt reinstall
4. Multi-account: Multiple installations → List repositories grouped by account/organization
5. Workspace association: Select repo → Store settings → Use for code fetching
6. Webhook signature validation: Verify webhook payload signature before processing

## Summary

The data model for private repository support leverages existing, well-designed entities:

- **SourceControlConnection**: Stores GitHub App installation ID per GitHub account/organization (installation access tokens generated on-demand)
- **SourceControlRepository**: Stores repository metadata
- **WorkspaceSourceControlSettings**: Associates workspace with repository

Key design principles:
- **Security first**: Installation access tokens generated on-demand, never stored; private keys secured in environment variables
- **Multi-account support**: Users can install app on multiple GitHub accounts/organizations
- **Flexible associations**: Repositories can be used across multiple workspaces
- **Proper cascading**: Deletions handled safely with foreign key constraints
- **Efficient queries**: Indexes support fast lookups for common patterns
- **Webhook-driven**: Installation status synchronized via GitHub webhooks

Schema includes `githubInstallationId` field—ready for GitHub App implementation.

---

**Data Model Status**: ✅ Complete  
**Schema Review**: ✅ All entities exist  
**Ready for**: API Contracts & Quickstart

