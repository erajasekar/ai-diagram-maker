# Implementation Plan: Private Repository Support for Code-to-Diagram Generation

**Branch**: `001-private-repo-support` | **Date**: November 6, 2025 | **Spec**: [spec.md](./spec.md)

## Summary

Enable users to generate diagrams from private GitHub repositories by implementing OAuth 2.0 authentication flow, secure token storage, and repository connection management. The core diagram generation flow remains unchanged—we simply pass the GitHub access token to the existing Code2Prompt service which already supports authenticated repository access.

## Technical Context

**Language/Version**: TypeScript 5.x / Node.js 18+ (Next.js 15 App Router)  
**Primary Dependencies**: Next.js 15, React 19, Prisma (PostgreSQL), Supabase Auth, Vercel AI SDK  
**Storage**: PostgreSQL via Prisma (entities: SourceControlConnection, SourceControlRepository, WorkspaceSourceControlSettings)  
**Testing**: Vitest (unit/integration tests)  
**Target Platform**: Web application (Next.js deployed on Vercel)  
**Project Type**: Web (frontend + backend unified in Next.js)  
**Architecture Pattern**: Hybrid - Server Actions for user operations, API Routes for OAuth callbacks only  
**Performance Goals**: OAuth flow <2s, token encryption <100ms, repository list fetch <3s  
**Constraints**: Secure token storage (encrypted at application level), session-based auth integration, API rate limit handling  
**Scale/Scope**: Support multiple GitHub accounts per user, workspace-specific repository associations, reusable OAuth component, per-request branch selection

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### ✅ Principle I: Understand Before Modifying
- **Status**: PASS
- **Evidence**: Code2Prompt API client already exists (`src/code2prompt-api-client/`), current implementation in `src/app/actions/code2prompt-actions.ts` already supports `accessToken` parameter (line 86). Database schema already has `SourceControlConnection`, `SourceControlRepository`, and `WorkspaceSourceControlSettings` entities.

### ✅ Principle II: Reuse Over Reinvent
- **Status**: PASS
- **Evidence**: Will reuse:
  - Existing `generatePromptFromCode()` action (just needs token passed in)
  - Existing `getUserId()` from `src/lib/server/unified-auth.ts`
  - Existing Prisma functions pattern (`src/prisma/*Functions.ts`)
  - Existing shadcn/ui components for OAuth UI
  - Existing database schema (no new tables needed)

### ✅ Principle III: Service-Oriented Architecture
- **Status**: PASS
- **Evidence**: Will follow established layers with hybrid approach (Server Actions + API Routes):
  - **UI Layer**: OAuth dialog components, repository selector, branch selector (shadcn/ui)
  - **Server Actions Layer**: `src/app/actions/source-control-actions.ts` for all user-initiated operations (follows existing pattern)
  - **API Layer**: `/api/auth/github/callback` ONLY for OAuth callback (external redirect requirement)
  - **Service Layer**: `src/lib/server/github-oauth-service.ts` for OAuth logic, `src/lib/server/github-api-service.ts` for GitHub API calls
  - **Data Layer**: New Prisma functions in `src/prisma/sourceControlFunctions.ts`
- **Rationale**: Server Actions provide better DX for authenticated operations (automatic auth, type safety, revalidation). API Routes only used where external redirects require full URL control.

### ✅ Principle IV: Cost-Based Credit System Integrity
- **Status**: PASS
- **Evidence**: No changes to credit system. Code-to-diagram generation already has credit checks in `generateDiagramPromptFromCode()`. Private repos use same flow, same credit deduction.

### ✅ Principle V: Authentication & Authorization
- **Status**: PASS
- **Evidence**: All OAuth endpoints will use `getUserId()` to verify session. Token storage will be encrypted per user. GitHub OAuth tokens stored per user with proper foreign key constraints to Users table.

### ✅ Principle VI: UI Consistency & Theme Compliance
- **Status**: PASS
- **Evidence**: Will use shadcn/ui components exclusively:
  - Dialog for OAuth flow
  - Select/Combobox for repository selection
  - Button, Card, Alert components
  - Form components for repository management

### ✅ Principle VII: Documentation Organization
- **Status**: PASS
- **Evidence**: All documentation created in `specs/001-private-repo-support/` directory:
  - `plan.md` (this file)
  - `research.md` (Phase 0)
  - `data-model.md` (Phase 1)
  - `quickstart.md` (Phase 1)
  - `contracts/` (Phase 1)

### Overall Assessment: **PASS** ✅

No constitution violations. Feature follows established patterns, reuses existing infrastructure, and maintains all architectural principles.

## Project Structure

### Documentation (this feature)

```text
specs/001-private-repo-support/
├── plan.md              # This file
├── research.md          # Phase 0 output (OAuth best practices, GitHub API patterns)
├── data-model.md        # Phase 1 output (entity relationships, token encryption)
├── quickstart.md        # Phase 1 output (developer setup, OAuth configuration)
├── contracts/           # Phase 1 output (API contracts)
│   ├── github-oauth-api.yaml
│   └── source-control-api.yaml
└── checklists/
    └── requirements.md  # Existing checklist
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── actions/
│   │   ├── code2prompt-actions.ts          # Existing - minor updates to pass token
│   │   ├── github-oauth-actions.ts         # NEW - OAuth initiation (Server Action)
│   │   └── source-control-actions.ts       # NEW - All user operations (Server Actions)
│   │       # Actions: getConnections, listRepositories, listBranches,
│   │       #          associateRepository, fetchCode, disconnect
│   ├── api/
│   │   └── auth/
│   │       └── github/
│   │           └── callback/
│   │               └── route.ts             # NEW - OAuth callback ONLY (API Route)
│   └── account/
│       └── source-control/
│           └── page.tsx                     # NEW - Source Control Settings page
├── components/
│   ├── github/
│   │   ├── github-oauth-dialog.tsx         # NEW - Reusable OAuth flow dialog
│   │   ├── repository-selector.tsx         # NEW - Repository selection component
│   │   ├── branch-selector.tsx             # NEW - Branch selection component
│   │   └── connection-status.tsx           # NEW - Connection status display
│   └── workspace/
│       └── workspace-source-control.tsx    # NEW - Workspace settings integration
├── lib/
│   ├── server/
│   │   ├── github-oauth-service.ts         # NEW - OAuth token exchange, validation
│   │   ├── github-api-service.ts           # NEW - GitHub API calls (repos, branches, code)
│   │   └── token-encryption.ts             # NEW - Token encryption/decryption (AES-256-GCM)
│   └── types/
│       └── github.ts                        # NEW - GitHub API types
└── prisma/
    └── sourceControlFunctions.ts            # NEW - Prisma functions for source control entities
```

**Structure Decision**: Single Next.js web application (App Router) with hybrid architecture:
- **Server Actions** for all user-initiated operations (preferred pattern, follows existing codebase)
- **API Route** only for OAuth callback (required for external redirect handling)
- Reusable components for multiple entry points (chat, workspace settings, profile settings)
- Service layer handles GitHub API interactions and token management
- Branch selection per diagram run (not stored in workspace settings)

## Complexity Tracking

> No violations found—this section intentionally left empty.

## Phase 0: Research & Unknowns

### Research Tasks (to be completed in research.md)

1. **GitHub OAuth 2.0 Flow**
   - Scopes needed: `repo` (full access to private repos), `read:user` (user metadata)
   - Token refresh strategy (GitHub tokens don't expire unless revoked—how to handle?)
   - OAuth app vs GitHub App (which to use and why)

2. **Token Encryption Strategy**
   - Which encryption algorithm? (AES-256-GCM recommended)
   - Where to store encryption key? (environment variable, rotate strategy)
   - Encryption at rest vs in transit

3. **GitHub API Rate Limits**
   - Authenticated rate limits (5,000 requests/hour)
   - How to handle rate limit errors
   - Caching strategy for repository lists

4. **Token Refresh & Expiration**
   - GitHub tokens don't expire automatically—how to detect revoked tokens?
   - Re-authentication UX flow
   - Token validation before use

5. **Multi-Account Support**
   - How to display multiple GitHub connections in UI
   - Account switching UX
   - Workspace-to-repository association logic

6. **Security Best Practices**
   - PKCE flow for OAuth (if applicable)
   - CSRF protection for OAuth callback
   - Secure token storage patterns

### Technologies to Research

- **Next.js API Routes**: OAuth callback handling patterns
- **Prisma**: Encrypted fields or manual encryption
- **GitHub API**: REST API for listing repositories, fetching file contents
- **Vercel Security**: Environment variable encryption, secrets management

### Integration Patterns

- **Chat Interface**: How to trigger OAuth dialog from code icon dropdown
- **Workspace Settings**: How to embed repository connection flow
- **Profile Settings**: How to display all connections with workspace associations

## Phase 1: Design & Contracts

### Data Model (data-model.md)

**Entities** (already defined in `prisma/schema.prisma`):

1. **SourceControlConnection**
   - Fields: `id`, `userId`, `provider`, `displayName`, `accessToken` (encrypted), `refreshToken` (encrypted), `externalUserId`, `metadata`, `connectedAt`, `lastUsedAt`, `expiresAt`
   - Relationships: `User` (many-to-one), `SourceControlRepository` (one-to-many)

2. **SourceControlRepository**
   - Fields: `id`, `connectionId`, `externalId`, `fullName`, `defaultBranch`, `isPrivate`, `url`, `lastSyncedAt`
   - Relationships: `SourceControlConnection` (many-to-one), `WorkspaceSourceControlSettings` (one-to-many)

3. **WorkspaceSourceControlSettings**
   - Fields: `id`, `workspaceId`, `repositoryId`, `branch` (not used in Phase 1), `autoCommit`, `commitMessage`, `storeDiagramInRepo`
   - Relationships: `Workspace` (one-to-one), `SourceControlRepository` (many-to-one)
   - **Note**: Branch selection is per-request, not stored in settings (see clarifications in spec.md)

### API Contracts (contracts/)

**API Route** (OAuth callback only):
- `GET /api/auth/github/callback` - Handle OAuth callback from GitHub

**Server Actions** (all user operations):
- See `contracts/server-actions-api.yaml` for complete specification
- Key actions:
  - `initiateGitHubOAuthAction(workspaceId?)` - Generate OAuth URL
  - `getSourceControlConnectionsAction(provider?)` - List connections
  - `disconnectSourceControlConnectionAction(connectionId)` - Disconnect
  - `listRepositoriesForConnectionAction(connectionId, forceRefresh?)` - List repos
  - `listBranchesForRepositoryAction(repositoryId)` - List branches
  - `associateRepositoryWithWorkspaceAction(workspaceId, repositoryId)` - Associate
  - `fetchRepositoryCodeAction(workspaceId, paths, branch, maxFiles?)` - Fetch code

**Legacy REST API** (for reference):
- See `contracts/github-oauth-api.yaml` and `contracts/source-control-api.yaml`
- These document the OAuth flow and potential REST endpoints
- Implementation uses Server Actions instead of REST endpoints where possible

### Services Design

**GitHub OAuth Service** (`github-oauth-service.ts`):
- `initiateOAuthFlow()` - Generate OAuth URL with state parameter
- `handleOAuthCallback()` - Exchange code for access token
- `refreshAccessToken()` - Refresh token if needed (GitHub tokens don't expire)
- `validateToken()` - Check if token is still valid

**GitHub API Service** (`github-api-service.ts`):
- `listUserRepositories()` - Fetch user's repositories
- `getRepositoryMetadata()` - Get repository details
- `listBranches()` - List branches for a repository
- `getFileContents()` - Fetch file contents from specific branch
- `testRepositoryAccess()` - Verify token can access repository

**Token Encryption Service** (`token-encryption.ts`):
- `encryptToken()` - Encrypt access/refresh tokens
- `decryptToken()` - Decrypt tokens for use
- Uses AES-256-GCM with key from environment variable

### Quickstart (quickstart.md)

Developer setup steps:
1. Register GitHub OAuth App (get CLIENT_ID and CLIENT_SECRET)
2. Add environment variables to `.env.local`
3. Set OAuth callback URL: `http://localhost:3000/api/auth/github/callback`
4. Test OAuth flow in development
5. Deploy with production OAuth credentials

## Phase 2 Preview (Implementation Tasks)

*Note: Full task breakdown will be generated by `/speckit.tasks` command*

**High-Level Task Categories**:
1. **OAuth Infrastructure** (P0)
   - GitHub OAuth API routes
   - OAuth service implementation
   - Token encryption service

2. **Data Layer** (P0)
   - Prisma functions for source control entities
   - Token storage and retrieval
   - Repository metadata management

3. **UI Components** (P1)
   - OAuth dialog component
   - Repository selector
   - Connection status display

4. **Chat Integration** (P1)
   - "Private Repo" option in code icon dropdown
   - Repository selection flow
   - Change repository action

5. **Settings Pages** (P2)
   - Source Control Settings page
   - Workspace settings integration
   - Connection management UI

6. **Testing & Edge Cases** (P2)
   - Token expiration handling
   - Rate limit handling
   - Error states and recovery flows

## Success Metrics

From spec.md (mapped to implementation):

- **SC-001**: OAuth flow completes in <60 seconds → Optimized API routes, minimal redirects
- **SC-002**: Zero re-authentication after initial connection → Persistent token storage, workspace associations
- **SC-003**: Repository switching in <30 seconds → Fast repository list API, efficient UI updates
- **SC-004**: Token expiration handling → Automatic detection + re-auth prompt
- **SC-005**: Single settings page for all connections → Unified Source Control Settings page
- **SC-006**: Same diagram success rate as public repos → No changes to diagram generation flow
- **SC-007**: 95% OAuth completion rate → Clear UX, helpful error messages
- **SC-008**: 80% error recovery success → Actionable error messages, retry mechanisms
- **SC-009**: Reusable OAuth flow in 2+ interfaces → Shared components and actions
- **SC-010**: Multi-provider extensibility → Provider-agnostic data model and service interfaces

## Clarifications Applied

From `spec.md` Session 2025-11-07:

1. **Branch Selection Strategy**: Users select branch for each diagram generation run
   - Branch is NOT stored in WorkspaceSourceControlSettings
   - Default branch is preselected in UI but can be changed
   - No commit SHA support (branch names only)
   - Implementation: `listBranchesForRepositoryAction()` + `BranchSelector` component

2. **Architecture Decision**: Hybrid Server Actions + API Routes approach
   - Server Actions for all user-initiated operations (preferred)
   - API Route only for OAuth callback (external redirect requirement)
   - See `research.md` for detailed analysis and rationale

## Next Steps

1. ✅ Complete this plan.md
2. ✅ Phase 0: Generate research.md (Server Actions vs Routes analysis)
3. ✅ Phase 1: Generate data-model.md (with branch selection clarification)
4. ✅ Phase 1: Generate contracts/ (server-actions-api.yaml added)
5. ✅ Phase 1: Generate quickstart.md (updated with architecture decision)
6. ⏳ Phase 1: Update agent context via update-agent-context.sh
7. ⏳ Phase 2: Generate tasks.md via `/speckit.tasks` command

---

**Plan Status**: ✅ Complete  
**Gates Passed**: All constitution checks passed  
**Clarifications**: Branch selection strategy defined  
**Architecture**: Hybrid Server Actions + API Routes  
**Ready for**: Agent context update & Phase 2 task generation

