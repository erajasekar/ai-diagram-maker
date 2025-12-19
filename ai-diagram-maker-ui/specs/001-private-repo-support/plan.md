# Implementation Plan: Private Repository Support

**Branch**: `001-private-repo-support` | **Date**: November 17, 2025 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-private-repo-support/spec.md`

**Update**: Changed from OAuth authentication to GitHub App installation authentication

## Summary

Enable users to generate diagrams from private GitHub repository code by implementing GitHub App installation flow. Users install the GitHub App on their account/organization, select repositories, associate them with workspaces, and the system fetches code using installation access tokens (generated on-demand from installation ID). This approach provides better security (short-lived tokens), easier permission management (org-level installs), and webhook-driven status synchronization compared to OAuth.

## Technical Context

**Language/Version**: TypeScript 5.x with Next.js 15 App Router  
**Primary Dependencies**: Next.js 15, Prisma (PostgreSQL), Supabase Auth, Vercel AI SDK, @octokit/rest (GitHub API), @octokit/app (GitHub App JWT)  
**Storage**: PostgreSQL via Supabase (connection pooler for queries, direct connection for migrations)  
**Testing**: Vitest for unit/integration tests, manual E2E testing  
**Target Platform**: Vercel serverless deployment (Node.js runtime)
**Project Type**: Web application (Next.js full-stack)  
**Performance Goals**: OAuth flow completion <60s, repository list fetch <3s, code fetch <5s for typical repos  
**Constraints**: GitHub API rate limits (5000 req/hour for authenticated), webhook reliability for installation status, JWT token generation overhead  
**Scale/Scope**: Support unlimited GitHub App installations per user, 100+ repositories per installation, multi-workspace associations

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Status**: ✅ **PASS** (7/7 principles compliant)

Detailed evaluation available in `constitution-check-final.md`. Key compliance highlights:

- ✅ **Principle I (Understand Before Modifying)**: Leverages existing schema, services, UI patterns
- ✅ **Principle II (Reuse Over Reinvent)**: Reuses existing code2prompt integration, Prisma patterns, shadcn/ui
- ✅ **Principle III (Service-Oriented Architecture)**: Clean layer separation maintained
- ✅ **Principle IV (Credit System Integrity)**: No changes to credit calculation or deduction
- ✅ **Principle V (Authentication & Authorization)**: Webhook signature validation, user-scoped queries
- ✅ **Principle VI (UI Consistency)**: Exclusive shadcn/ui usage
- ✅ **Principle VII (Documentation Organization)**: All docs in `specs/` directory

**Updated for GitHub App**: Authentication pattern changed from OAuth to GitHub App installation. Key differences:
- Installation ID stored (not OAuth tokens)
- Installation access tokens generated on-demand using GitHub App private key
- Webhook-driven installation status synchronization
- Organization/account-level installations (not just user)

## Project Structure

### Documentation (this feature)

```text
specs/001-private-repo-support/
├── plan.md                      # This file
├── research.md                  # Architecture decisions (needs update for GitHub App)
├── data-model.md                # Database schema (already updated for GitHub App)
├── quickstart.md                # Developer guide (needs update for GitHub App)
├── contracts/                   # API contracts (needs update for GitHub App)
│   ├── github-app-api.yaml      # NEW: GitHub App installation endpoints
│   ├── github-webhooks-api.yaml # NEW: GitHub webhook handlers
│   └── source-control-api.yaml  # Existing: Source control management
├── constitution-check-final.md  # Constitution compliance
├── tasks.md                     # Phase 2 tasks (generated separately)
└── checklists/
    └── requirements.md          # Requirements checklist
```

### Source Code (Next.js Web Application)

```text
src/
├── app/
│   ├── actions/
│   │   ├── code2prompt-actions.ts          # ✅ Existing - already supports accessToken
│   │   ├── github-app-actions.ts           # ⏳ NEW - GitHub App installation initiation
│   │   └── source-control-actions.ts       # ⏳ NEW - Repository operations (Server Actions)
│   │
│   ├── api/
│   │   ├── auth/
│   │   │   └── github/
│   │   │       ├── callback/
│   │   │       │   └── route.ts            # ⏳ NEW - GitHub App installation callback
│   │   │       └── setup/
│   │   │           └── route.ts            # ⏳ NEW - Post-installation redirect
│   │   │
│   │   └── webhook/
│   │       └── github/
│   │           └── route.ts                # ⏳ NEW - GitHub App webhooks (install/uninstall/suspend)
│   │
│   └── account/
│       └── source-control/
│           └── page.tsx                     # ⏳ NEW - Settings page
│
├── components/
│   └── github/
│       ├── github-app-install-dialog.tsx   # ⏳ NEW - Installation UI
│       ├── repository-selector.tsx          # ⏳ NEW - Repo selection
│       ├── branch-selector.tsx              # ⏳ NEW - Branch selection
│       └── connection-status.tsx            # ⏳ NEW - Status display
│
├── lib/
│   └── server/
│       ├── github-app-service.ts           # ⏳ NEW - GitHub App JWT and token generation
│       ├── github-api-service.ts           # ⏳ NEW - GitHub API interactions
│       ├── github-webhook-service.ts       # ⏳ NEW - Webhook processing
│       └── token-encryption.ts             # ⏳ NEW - Encryption (legacy OAuth for other providers)
│
└── prisma/
    └── sourceControlFunctions.ts            # ⏳ NEW - Database functions

prisma/
└── schema.prisma                            # ✅ Already includes required entities
```

**Legend**:
- ✅ Existing code (ready for integration)
- ⏳ New files to implement

**Structure Decision**: Next.js web application with App Router. Following existing patterns:
- Server Actions for user-initiated operations (follows `dashboard-actions.ts`, `diagram-actions.ts` patterns)
- API Routes for external callbacks and webhooks (follows `webhook/lemonsqueezy/route.ts` pattern)
- Service layer in `src/lib/server/` (follows `chat-service.ts`, `ai-model-service.ts` patterns)
- shadcn/ui components for all UI (follows existing component patterns)

## Complexity Tracking

**No violations detected**. Feature follows constitution principles without exceptions.

## Implementation Phases

### Phase 0: Research & Documentation (COMPLETE)
✅ Architecture decision: GitHub App vs OAuth  
✅ Data model design  
✅ API contracts definition  
✅ Developer guide (quickstart)  
✅ Constitution compliance check

**Status**: Complete - All artifacts generated

---

### Phase 1: GitHub App Infrastructure

**Deliverables**:
1. GitHub App registration and configuration
2. GitHub App service (`github-app-service.ts`):
   - JWT generation from private key
   - Installation access token generation
   - Token caching (ephemeral, 1-hour TTL)
3. GitHub API service (`github-api-service.ts`):
   - List repositories for installation
   - Get repository metadata
   - List branches for repository
   - Test repository access
4. GitHub webhook service (`github-webhook-service.ts`):
   - Webhook signature validation
   - Installation created/deleted/suspended event handlers
5. Encryption service (`token-encryption.ts`):
   - AES-256-GCM encryption for legacy OAuth (GitLab, Bitbucket future support)
6. Environment configuration:
   - `GITHUB_APP_ID`
   - `GITHUB_APP_PRIVATE_KEY` (Base64 encoded)
   - `GITHUB_APP_WEBHOOK_SECRET`
   - `TOKEN_ENCRYPTION_KEY` (for legacy OAuth providers)

**Dependencies**: None

**Estimated Effort**: 2-3 days

---

### Phase 2: Database Layer

**Deliverables**:
1. Prisma functions (`sourceControlFunctions.ts`):
   - `createSourceControlConnection()`
   - `getSourceControlConnections(userId, provider?)`
   - `getSourceControlConnectionByInstallationId()`
   - `updateConnectionStatus(connectionId, isActive)`
   - `createOrUpdateRepository()`
   - `listRepositoriesForConnection()`
   - `associateRepositoryWithWorkspace()`
   - `getWorkspaceSourceControlSettings()`
   - `changeWorkspaceRepository()`
2. Schema verification (no migrations needed)
3. Unit tests for Prisma functions

**Dependencies**: Phase 1 (encryption service)

**Estimated Effort**: 1-2 days

---

### Phase 3: API Routes & Webhooks

**Deliverables**:
1. Installation callback route (`/api/auth/github/callback/route.ts`):
   - Handle GitHub App installation redirect
   - Receive installation ID and code
   - Create connection record
   - Redirect to repository selection
2. Setup redirect route (`/api/auth/github/setup/route.ts`):
   - Post-installation redirect handler
   - Sync repositories
   - Show success message
3. Webhook handler (`/api/webhook/github/route.ts`):
   - `installation.created` - Activate connection
   - `installation.deleted` - Deactivate connection
   - `installation_repositories.added` - Sync new repos
   - `installation_repositories.removed` - Mark repos inactive
   - `installation.suspend` / `installation.unsuspend` - Update status
4. Integration tests for webhook events

**Dependencies**: Phase 1 (GitHub App service), Phase 2 (Prisma functions)

**Estimated Effort**: 2-3 days

---

### Phase 4: Server Actions

**Deliverables**:
1. GitHub App actions (`github-app-actions.ts`):
   - `initiateGitHubAppInstallAction(workspaceId?)` - Generate installation URL
   - `getInstallationStatusAction(installationId)` - Check installation validity
2. Source control actions (`source-control-actions.ts`):
   - `getSourceControlConnectionsAction()` - List user connections
   - `disconnectSourceControlConnectionAction(connectionId)` - Remove connection
   - `listRepositoriesForConnectionAction(connectionId, forceRefresh?)` - Get repos
   - `listBranchesForRepositoryAction(repositoryId)` - Get branches
   - `associateRepositoryWithWorkspaceAction(workspaceId, repositoryId)` - Link repo
   - `getWorkspaceSourceControlSettingsAction(workspaceId)` - Get current association
   - `changeWorkspaceRepositoryAction(workspaceId, repositoryId)` - Update association
3. Code2Prompt integration updates:
   - `fetchRepositoryCodeAction()` - Generate token and fetch code with branch selection
4. Unit tests for all actions

**Dependencies**: Phase 2 (Prisma functions), Phase 3 (webhook handlers)

**Estimated Effort**: 2-3 days

---

### Phase 5: UI Components

**Deliverables**:
1. GitHub App installation dialog (`github-app-install-dialog.tsx`):
   - Installation flow initiation
   - Repository selection after installation
   - Error handling and retry
2. Repository selector (`repository-selector.tsx`):
   - Dropdown with repo search
   - Grouped by account/organization
   - Shows private/public badge
   - **"Add More Repositories" link** - Opens GitHub installation settings
   - **"Refresh" button** - Syncs latest repos from GitHub API
3. Branch selector (`branch-selector.tsx`):
   - Branch dropdown with default preselected
   - Refresh branches button
4. Connection status (`connection-status.tsx`):
   - Shows active installations
   - Installation health status
   - Disconnect option
5. Code selection interface updates:
   - Add branch selector
   - Integrate repository selector
   - Update chat interface code icon dropdown
   - **Add "Add More Repositories" action** in RepoSelectionStep
6. Source Control Settings page (`account/source-control/page.tsx`):
   - List all connections
   - Workspace associations view
   - Add/remove connections

**Key Feature: Add More Repositories from Existing Connection**:
- User clicks "Add More Repositories" link in repository selector
- System opens `https://github.com/settings/installations/{installationId}` in new window
- User selects additional repositories on GitHub and clicks "Save"
- User returns to app and clicks "Refresh" button
- System fetches latest repositories from GitHub API via `listRepositoriesForConnectionAction(connectionId, true)`
- New repositories sync to database and appear in dropdown immediately

**Dependencies**: Phase 4 (Server Actions)

**Estimated Effort**: 3-4 days

---

### Phase 6: Integration & Testing

**Deliverables**:
1. Integration tests:
   - Full GitHub App installation flow
   - Repository selection and workspace association
   - Code fetching with installation token
   - Diagram generation with private repo
   - Webhook event processing
2. Manual testing:
   - Install app on personal account
   - Install app on organization
   - Test repository access
   - Test branch selection
   - Test workspace switching
   - Test connection removal
3. Error scenario testing:
   - Installation revoked externally
   - Repository deleted
   - Network failures
   - Rate limiting
4. Performance testing:
   - Token generation latency
   - Repository list caching
   - Concurrent installations

**Dependencies**: Phase 5 (UI Components)

**Estimated Effort**: 2-3 days

---

### Phase 7: Documentation & Deployment

**Deliverables**:
1. Update developer documentation:
   - GitHub App setup instructions
   - Local development guide
   - Environment variable reference
2. Update user documentation:
   - How to connect GitHub
   - How to select repositories
   - Troubleshooting guide
3. Deployment checklist:
   - Register production GitHub App
   - Configure webhook URLs
   - Set environment variables
   - Test in staging
4. Monitoring setup:
   - Webhook delivery logs
   - Token generation metrics
   - API rate limit tracking
5. Production deployment:
   - Deploy to staging
   - User acceptance testing
   - Deploy to production
   - Monitor for issues

**Dependencies**: Phase 6 (Testing complete)

**Estimated Effort**: 2-3 days

---

### Phase 8: Improved GitHub Disconnect Flow

**Deliverables**:
1. User-guided uninstall flow:
   - Instructions dialog with step-by-step guidance
   - "Open GitHub Settings" button with installation-specific URL
   - Status polling UI (every 5 seconds)
   - Success detection via 404 response
2. Disconnect initiate endpoint (`/api/github/disconnect/initiate`):
   - Verify user ownership of connection
   - Generate GitHub settings URL
   - Return metadata for polling (installationId, displayName)
3. Status polling endpoint (`/api/github/disconnect/status/:installationId`):
   - Check if connection still exists
   - Return 404 when deleted (success indicator)
   - Verify user authorization
4. Manual cleanup endpoint (`/api/github/disconnect/manual`):
   - Fallback for webhook timeout (>2 minutes)
   - User-confirmed deletion
   - Same deletion logic as webhook
5. Webhook handler modification:
   - Change `installation.deleted` case from soft-delete to hard-delete
   - Call `deleteSourceControlConnection()` instead of update
   - Idempotent handling (P2025 error = already deleted)
6. UI component updates:
   - Update `DisconnectConnectionDialog` with GitHub guidance
   - Add polling logic to `ConnectionCard`
   - Show manual cleanup button on timeout
   - Toast notifications for status updates
7. Testing:
   - Real GitHub App uninstall testing
   - Webhook processing verification
   - Status polling validation
   - Cascade deletion verification (repositories + workspace settings)
   - Manual cleanup fallback testing
   - Idempotency testing (duplicate webhooks)

**Key Benefits**:
- Clean data removal (hard delete vs soft delete)
- Proper GitHub App uninstall (not just database update)
- Zero orphaned records (cascade deletes)
- Clear user guidance (step-by-step instructions)
- Robust error handling (manual fallback)
- Idempotent operations (safe for retries)

**Implementation Details**:
- Reuse existing `deleteSourceControlConnection()` from Prisma functions
- No schema migration needed (cascade deletes already configured)
- 3 new API endpoints, 4 modified files
- Status polling with 5-second interval, 2-minute timeout
- GitHub webhook signature validation already implemented

**Dependencies**: Phase 3 (Webhook handler), Phase 4 (Server Actions), Phase 6 (Connection Management UI)

**Estimated Effort**: 1 day (4-6 hours)

**Testing Checklist**:
- [ ] User initiates disconnect → Instructions shown
- [ ] GitHub settings open in new window with correct installation ID
- [ ] User uninstalls app → Webhook received and processed
- [ ] Connection deleted completely (verified in database)
- [ ] Repositories cascade deleted (verified in database)
- [ ] Workspace settings cascade deleted (verified in database)
- [ ] UI polling detects 404 → Success message shown
- [ ] Webhook timeout → Manual cleanup button appears
- [ ] Manual cleanup → Connection deleted immediately
- [ ] Duplicate webhook deliveries → Handled gracefully (idempotent)
- [ ] Invalid signature → Webhook rejected
- [ ] User ownership verified before deletion

---

## Timeline Summary

**Total Estimated Effort**: 15-22 days (3-4.5 weeks)

**Critical Path**:
1. Phase 1 (Infrastructure) → Phase 2 (Database) → Phase 3 (API) → Phase 4 (Actions) → Phase 5 (UI) → Phase 6 (Testing) → Phase 7 (Deploy)

**Parallel Work Opportunities**:
- Documentation (Phase 7) can start alongside testing (Phase 6)
- UI component design can start while actions are being implemented

**Risk Mitigation**:
- Start with GitHub App registration early (approval can take time)
- Test webhook delivery in development before production
- Have rollback plan for production deployment
- Monitor rate limits closely during initial rollout

---

## Success Criteria

**From spec.md Success Criteria section**:

- [ ] SC-001: Users can install GitHub App and select repository within 60 seconds
- [ ] SC-002: After installation, zero additional auth steps for diagram generation
- [ ] SC-003: Repository switching completes in under 30 seconds
- [ ] SC-004: Installation revocation handled gracefully without losing workspace associations
- [ ] SC-005: All installations visible on single settings page
- [ ] SC-006: Same diagram generation success rate (>95%) for private repos as public
- [ ] SC-007: Installation flow completes successfully for 95% of users
- [ ] SC-008: Error messages result in successful recovery 80% of the time
- [ ] SC-009: Connection flow reusable in 2+ interfaces (chat, workspace settings)
- [ ] SC-010: Architecture supports adding new providers (GitLab, Bitbucket) without core changes

---

**Plan Status**: ✅ Updated for GitHub App installation approach  
**Ready for**: Implementation (Phase 1)  
**Next Steps**: 
1. Register GitHub App in GitHub Developer Settings
2. Configure webhook URL and permissions
3. Begin Phase 1 implementation
