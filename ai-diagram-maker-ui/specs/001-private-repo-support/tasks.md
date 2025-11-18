# Implementation Tasks: Private Repository Support

**Feature**: Private Repository Support for Code-to-Diagram Generation  
**Branch**: `001-private-repo-support`  
**Generated**: November 7, 2025  
**Updated**: November 17, 2025 (GitHub App installation approach)  
**Status**: In Progress - Updating from OAuth to GitHub App

---

## Overview

This document provides a dependency-ordered, actionable task list for implementing private repository support using **GitHub App installation** (not OAuth). Tasks are organized by user story to enable independent implementation and testing of each feature increment.

**IMPORTANT UPDATE**: Changed from GitHub OAuth to GitHub App installation for better security, organization support, and webhook-driven synchronization.

**Key Principles**:
- Each user story is independently testable
- Tasks follow strict checklist format: `- [ ] [TaskID] [P?] [Story?] Description with file path`
- MVP = User Story 1 only
- Branch selection is per-request, not stored in workspace settings
- **GitHub App**: Installation ID stored, tokens generated on-demand (not stored)

---

## Task Summary

| Phase | User Story | Task Count | Can Parallelize | Status |
|-------|------------|------------|-----------------|--------|
| Phase 1 | Setup | 4 | No | ✅ Complete |
| Phase 2 | Foundational | 7 | 6 tasks | ✅ Complete |
| Phase 3 | US1 - First Connection & Diagram | 12 | 6 tasks | Needs Update |
| Phase 4 | US2 - Repository Reuse | 4 | 2 tasks | Needs Update |
| Phase 5 | US3 - Change Repository | 3 | 2 tasks | Needs Update |
| Phase 6 | US4 - Settings Management | 5 | 3 tasks | Needs Update |
| Phase 7 | US5 - Workspace Integration | 3 | 2 tasks | Needs Update |
| Phase 8 | Polish & Cross-Cutting | 5 | 3 tasks | Needs Update |
| **Total** | | **43** | **24** | |

**Note**: Task T005 (token encryption) removed - not needed for GitHub App. Total tasks reduced but added new tasks for webhooks (T012b, T012c, T010b).

---

## Phase 1: Setup (Project Initialization)

**Goal**: Configure development environment and verify prerequisites

**Prerequisites**: None

### Tasks

- [x] T001 **[NEEDS UPDATE]** Create GitHub App (not OAuth App) in GitHub Developer Settings and obtain APP_ID, download private key .pem file
- [x] T002 **[NEEDS UPDATE]** Convert private key to Base64 (cat private-key.pem | base64), generate webhook secret, add environment variables to .env.local (GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY, GITHUB_APP_WEBHOOK_SECRET)
- [x] T003 Run npx prisma generate to verify database schema has SourceControlConnection (with githubInstallationId field), SourceControlRepository, WorkspaceSourceControlSettings tables
- [x] T004 **[NEW]** Configure GitHub App permissions (repository contents: read, repository metadata: read) and webhook URL (use ngrok for local dev)

**Completion Criteria**:
- [x] GitHub App created with installation callback URL configured
- [x] Private key converted to Base64 and stored in environment variable
- [x] Webhook secret generated and stored
- [x] Database schema verified (no migrations needed)
- [x] ngrok or tunneling configured for local webhook testing

---

## Phase 2: Foundational Infrastructure (Blocking Prerequisites)

**Goal**: Build core services that all user stories depend on (GitHub App approach)

**Prerequisites**: Phase 1 complete

**Independent Test**: Unit tests for Prisma functions and GitHub App services can run independently

### Tasks

- [x] T006 [P] ~~**[NEEDS UPDATE]**~~ Create Prisma functions for SourceControlConnection CRUD with githubInstallationId support in src/prisma/sourceControlFunctions.ts
- [x] T007 [P] ~~**[NEEDS UPDATE]**~~ Create Prisma functions for SourceControlRepository CRUD in src/prisma/sourceControlFunctions.ts
- [x] T008 [P] ~~**[NEEDS UPDATE]**~~ Create Prisma functions for WorkspaceSourceControlSettings CRUD in src/prisma/sourceControlFunctions.ts
- [x] T009 [P] ~~**[NEW]**~~ Implement GitHubAppService with generateJWT(), generateInstallationToken(), getInstallation(), listInstallationRepositories(), validateWebhookSignature() in src/lib/server/github-app-service.ts
- [x] T010 ~~**[NEEDS UPDATE]**~~ Implement GitHubAPIService with listRepositories(installationToken), getRepositoryMetadata(), listBranches() using installation tokens in src/lib/server/github-api-service.ts
- [x] T010b ~~**[NEW]**~~ Implement InstallationTokenCache with get(), set(), clear() for 50-minute TTL caching in src/lib/server/installation-token-cache.ts
- [x] T011 ~~**[NEEDS UPDATE]**~~ Create TypeScript types for GitHub App API responses, webhook events, and source control entities in src/types/source-control.ts

**Completion Criteria**:
- [x] All Prisma functions handle authorization (userId filters) and support githubInstallationId
- [x] GitHub App service can generate JWTs from private key
- [x] GitHub App service can generate installation access tokens
- [x] Installation token caching works with 50-minute TTL
- [x] GitHub API service can fetch repositories using installation tokens
- [x] Webhook signature validation works
- [x] All functions have proper error handling

**Parallel Execution**: T006-T011 can run in parallel (different files, no dependencies)

**Note**: Token encryption service (T005) removed - not needed for GitHub App approach

---

## Phase 3: User Story 1 - First-Time Private Repository Connection and Diagram Generation (Priority: P1)

**Goal**: Enable users to install GitHub App, select repository, and generate their first diagram from private code

**Why Priority P1**: Core value proposition - without this, the feature delivers no value

**Independent Test**: 
1. Click code icon → select "Private Repo"
2. Complete GitHub App installation flow
3. Select repository and files with branch selection
4. Verify diagram generates successfully

**Delivers Value**: User can generate diagrams from private repositories

### Tasks

#### GitHub App Installation Flow Implementation

- [ ] T012 [P] [US1] **[REPLACE]** Implement installation callback API route at src/app/api/auth/github/callback/route.ts handling installation_id and state validation, redirect to setup
- [ ] T012b [P] [US1] **[NEW]** Implement setup API route at src/app/api/auth/github/setup/route.ts to generate installation token, fetch details, create connection, sync repositories
- [ ] T012c [P] [US1] **[NEW]** Implement webhook handler API route at src/app/api/webhook/github/route.ts for installation lifecycle events (created, deleted, suspend, repositories added/removed)
- [ ] T013 [P] [US1] **[REPLACE]** Implement initiateGitHubAppInstallAction() server action in src/app/actions/github-app-actions.ts (generates installation URL with state)
- [ ] T014 [US1] **[NEEDS UPDATE]** Add CSRF state management to GitHub App installation flow (database-stored state with 10-minute expiration)

#### Repository Selection

- [ ] T015 [P] [US1] **[NEEDS UPDATE]** Implement getSourceControlConnectionsAction() in src/app/actions/source-control-actions.ts (filters by githubInstallationId)
- [ ] T016 [P] [US1] **[NEEDS UPDATE]** Implement listRepositoriesForConnectionAction() with caching in src/app/actions/source-control-actions.ts (uses installation token)
- [ ] T017 [P] [US1] **[NEEDS UPDATE]** Implement listBranchesForRepositoryAction() in src/app/actions/source-control-actions.ts (uses installation token)
- [ ] T018 [US1] **[NEEDS UPDATE]** Implement associateRepositoryWithWorkspaceAction() (without branch storage) in src/app/actions/source-control-actions.ts

#### UI Components

- [ ] T019 [P] [US1] **[REPLACE]** Create GitHubAppInstallDialog component with shadcn Dialog in src/components/github/github-app-install-dialog.tsx (initiates installation, not OAuth)
- [ ] T020 [P] [US1] **[NEEDS UPDATE]** Create RepositorySelector component with shadcn Select in src/components/github/repository-selector.tsx (shows org/account grouping)
- [ ] T021 [US1] **[NEEDS UPDATE]** Create BranchSelector component with shadcn Select (preselects default branch) in src/components/github/branch-selector.tsx

#### Chat Integration

- [ ] T022 [US1] **[NEEDS UPDATE]** Update chat interface to add "Private Repo" option in code dropdown and trigger GitHub App installation flow if no workspace association exists in src/components/chat/message-input.tsx or equivalent

**Completion Criteria**:
- [ ] User can complete GitHub App installation flow and see repository list
- [ ] User can select repository and associate with workspace
- [ ] User can select branch for code fetching
- [ ] Diagram generates successfully from private repository code
- [ ] Installation ID stored in database (NOT tokens)
- [ ] Installation tokens generated on-demand (50-min cache)
- [ ] Webhook signature validation prevents spoofing
- [ ] State parameter prevents CSRF attacks

**Parallel Execution**: T012-T013, T015-T017, T019-T020 can run in parallel

---

## Phase 4: User Story 2 - Automatic Repository Reuse with Change Option (Priority: P1)

**Goal**: Users who connected a repository can reuse it automatically with option to change

**Why Priority P1**: Essential for daily use - users shouldn't reconnect every time

**Independent Test**:
1. After completing US1, return to chat
2. Click code icon → verify auto-uses previous repository
3. Verify "Change Repository" option is visible
4. Click change → verify can select different repository

**Delivers Value**: Streamlined workflow while maintaining flexibility

### Tasks

- [ ] T023 [US2] **[OK]** Implement getWorkspaceSourceControlSettingsAction() in src/app/actions/source-control-actions.ts
- [ ] T024 [P] [US2] **[NEEDS UPDATE]** Update chat interface to detect workspace repository association and skip GitHub App installation if present in src/components/chat/code-selection-interface.tsx or equivalent
- [ ] T025 [P] [US2] **[OK]** Add "Change Repository" button in code selection interface in src/components/github/repository-info-display.tsx
- [ ] T026 [US2] **[NEEDS UPDATE]** Handle installation token generation failures (401 from GitHub API) and prompt reinstallation in src/lib/server/github-app-service.ts

**Completion Criteria**:
- [ ] Workspace with repository skips GitHub App installation flow
- [ ] Repository name displayed with change option
- [ ] Failed installation token generation triggers reinstallation prompt
- [ ] User can change repository mid-session

**Parallel Execution**: T024-T025 can run in parallel

---

## Phase 5: User Story 3 - Change Repository Association (Priority: P2)

**Goal**: Users can switch to different repositories or GitHub App installations

**Why Priority P2**: Important for multi-project workflows but not critical for initial value

**Independent Test**:
1. From chat with connected repository
2. Click "Change Repository"
3. Select different repository OR install app on new account/organization
4. Verify workspace association updates
5. Generate diagram with new repository

**Delivers Value**: Enables multi-project workflows

### Tasks

- [ ] T027 [P] [US3] **[NEEDS UPDATE]** Implement repository change flow in existing RepositorySelector component with "Install on Different Account" option in src/components/github/repository-selector.tsx
- [ ] T028 [P] [US3] **[OK]** Update associateRepositoryWithWorkspaceAction() to handle repository changes (upsert logic) in src/app/actions/source-control-actions.ts
- [ ] T029 [US3] **[OK]** Add revalidatePath() calls after repository association changes to invalidate Next.js cache in src/app/actions/source-control-actions.ts

**Completion Criteria**:
- [ ] User can change repository from same installation
- [ ] User can install app on new GitHub account/organization and select from it
- [ ] Workspace association updates correctly
- [ ] Next.js cache invalidates after changes

**Parallel Execution**: T027-T028 can run in parallel

---

## Phase 6: User Story 4 - Source Control Settings Management (Priority: P2)

**Goal**: Users can view and manage all GitHub App installations and workspace associations

**Why Priority P2**: Important for account management but not required for core diagram generation

**Independent Test**:
1. Navigate to Profile → Source Control Settings
2. Verify all installations displayed with workspace associations
3. Uninstall an installation (affects all workspaces using it)
4. Reinstall GitHub App
5. Change repository for a workspace

**Delivers Value**: Visibility and control over installations

### Tasks

- [ ] T030 [P] [US4] **[NEEDS UPDATE]** Create Source Control Settings page at src/app/account/source-control/page.tsx with list of GitHub App installations
- [ ] T031 [P] [US4] **[NEEDS UPDATE]** Create ConnectionCard component showing provider, account/organization name, installation status in src/components/github/connection-card.tsx
- [ ] T032 [P] [US4] **[NEEDS UPDATE]** Implement disconnectSourceControlConnectionAction() with confirmation (marks installation inactive) in src/app/actions/source-control-actions.ts
- [ ] T033 [US4] **[OK]** Add workspace association view showing which workspaces use each installation in src/components/github/workspace-associations-list.tsx
- [ ] T034 [US4] **[OK]** Add navigation link to Source Control Settings in user profile menu in src/components/layout/user-menu.tsx or equivalent

**Completion Criteria**:
- [ ] All GitHub App installations displayed with status
- [ ] Workspace associations visible per installation
- [ ] User can mark installation inactive with confirmation
- [ ] User can reinstall via GitHub App installation flow
- [ ] Page accessible from profile menu

**Parallel Execution**: T030-T032 can run in parallel

---

## Phase 7: User Story 5 - Repository Connection from Workspace Settings (Priority: P3)

**Goal**: Users can proactively connect repository during workspace setup

**Why Priority P3**: Nice-to-have - users can connect during first diagram generation

**Independent Test**:
1. Create/edit workspace
2. Open "Source Control" section
3. Install GitHub App and select repository
4. Save workspace settings
5. Verify association persists

**Delivers Value**: Enables proactive workspace setup

### Tasks

- [ ] T035 [P] [US5] **[NEEDS UPDATE]** Create WorkspaceSourceControlSection component for workspace settings with embedded GitHub App installation flow in src/components/workspace/workspace-source-control-section.tsx
- [ ] T036 [P] [US5] **[NEEDS UPDATE]** Reuse GitHubAppInstallDialog and RepositorySelector components in workspace settings context
- [ ] T037 [US5] **[OK]** Update workspace settings page to include source control section in src/app/workspace/[id]/settings/page.tsx or equivalent

**Completion Criteria**:
- [ ] Source control section appears in workspace settings
- [ ] GitHub App installation flow works from workspace settings
- [ ] Repository association saves with workspace
- [ ] Chat automatically uses workspace repository

**Parallel Execution**: T035-T036 can run in parallel

---

## Phase 8: Polish & Cross-Cutting Concerns (Final Phase)

**Goal**: Error handling, edge cases, and user experience improvements

**Prerequisites**: All user stories complete

### Tasks

- [ ] T038 [P] **[OK]** Implement rate limit handling for GitHub API with X-RateLimit-Reset header parsing in src/lib/server/github-api-service.ts
- [ ] T039 [P] **[NEEDS UPDATE]** Add installation status indicator (active/suspended/revoked) in all UI components showing repositories in src/components/github/connection-status.tsx
- [ ] T040 [P] **[OK]** Implement repository access validation (404 handling for deleted repos) with clear error messages in src/app/actions/source-control-actions.ts
- [ ] T041 **[NEEDS UPDATE]** Add user-friendly error messages for all GitHub App installation and API failures with actionable next steps throughout error handlers
- [ ] T042 **[NEEDS UPDATE]** Add logging for GitHub App installation flows, webhook events, and API calls (exclude JWT/tokens) using RAJA debug prefix in all service files

**Completion Criteria**:
- [ ] Rate limits handled gracefully
- [ ] Installation status (active/suspended/revoked) clearly indicated
- [ ] Deleted repository errors handled
- [ ] All error messages are actionable
- [ ] Logs help troubleshooting without exposing secrets (no JWT/tokens logged)
- [ ] Webhook delivery failures logged

**Parallel Execution**: T038-T040 can run in parallel

---

## Dependency Graph (User Story Completion Order)

```
Phase 1 (Setup)
    ↓
Phase 2 (Foundational)
    ↓
Phase 3 (US1) ──────────────┐
    ↓                        │
Phase 4 (US2)               │ (All user stories independent after US1)
    ↓                        │
Phase 5 (US3) ←─────────────┘
    ↓
Phase 6 (US4)
    ↓
Phase 7 (US5)
    ↓
Phase 8 (Polish)
```

**Key Dependencies**:
- US2, US3, US4, US5 all depend on US1 (core OAuth + repository connection)
- US2-US5 are independent of each other
- Phase 8 (Polish) should be done after all user stories

---

## Parallel Execution Examples

### Phase 2 (Foundational)
Run in parallel: T005, T006, T007, T008, T009
Sequential: T010-T011 (depend on T009 types)

### Phase 3 (US1)
**Batch 1**: T012, T013, T015, T016, T017, T019, T020
**Batch 2**: T014, T018, T021, T022 (depend on Batch 1)

### Phase 4 (US2)
**Batch 1**: T024, T025
**Batch 2**: T023, T026

### Phase 5-7
Each user story can progress in parallel after US1 completes

### Phase 8 (Polish)
Run in parallel: T038, T039, T040
Sequential: T041, T042 (refinement tasks)

---

## Implementation Strategy

### MVP Scope (Minimum Viable Product)

**Deliver**: User Story 1 only (Phase 1-3)

**Includes**:
- GitHub OAuth connection
- Repository selection
- Branch selection per request
- Diagram generation from private repositories

**Excludes**:
- Automatic repository reuse (US2)
- Repository change flow (US3)
- Settings management page (US4)
- Workspace proactive connection (US5)

**Rationale**: US1 delivers core value proposition and validates technical approach

### Incremental Delivery

**Iteration 1 (MVP)**: Phase 1-3 (US1) - ~5-7 days
- Core OAuth flow
- First diagram from private repo
- Validates architecture

**Iteration 2**: Phase 4 (US2) - ~2-3 days
- Repository reuse
- Token expiration handling
- Improves daily use experience

**Iteration 3**: Phases 5-7 (US3, US4, US5) - ~5-7 days
- Repository management
- Settings page
- Workspace integration
- Completes feature set

**Iteration 4**: Phase 8 (Polish) - ~2-3 days
- Error handling
- Edge cases
- Production readiness

**Total Estimated Time**: 14-20 days for full feature

---

## Testing Approach

### Unit Tests (Required)

**Token Encryption** (src/lib/server/__tests__/token-encryption.test.ts):
- Encrypt/decrypt roundtrip
- Different IVs produce different ciphertext
- Invalid auth tag throws error

**Prisma Functions** (src/prisma/__tests__/sourceControlFunctions.test.ts):
- Create connection with encrypted tokens
- Authorization checks (userId filtering)
- Cascade deletions

**GitHub Services** (src/lib/server/__tests__/github-services.test.ts):
- OAuth token exchange
- Repository listing
- Branch listing
- Rate limit handling

### Integration Tests (Recommended)

**OAuth Flow**:
1. Initiate OAuth → verify state stored
2. Mock callback → verify token encrypted
3. Verify repositories synced

**Repository Operations**:
1. List repositories → verify GitHub API called
2. Associate repository → verify database updated
3. Fetch code → verify correct branch used

### E2E Tests (Optional but Valuable)

**Full Flow**:
1. Click "Private Repo"
2. Complete OAuth (mock GitHub)
3. Select repository + branch
4. Generate diagram
5. Verify code fetched correctly

---

## File Checklist (Files to Create/Modify)

### New Files to Create (21 files)

**Server Actions** (2 files):
- [ ] src/app/actions/github-app-actions.ts **[REPLACE github-oauth-actions.ts]**
- [ ] src/app/actions/source-control-actions.ts **[UPDATE existing for GitHub App]**
- [ ] src/types/source-control.ts **[UPDATE existing for GitHub App types]**

**API Routes** (3 files):
- [ ] src/app/api/auth/github/callback/route.ts **[UPDATE existing for installation callback]**
- [ ] src/app/api/auth/github/setup/route.ts **[NEW]**
- [ ] src/app/api/webhook/github/route.ts **[NEW]**

**Services** (4 files):
- [ ] src/lib/server/github-app-service.ts **[NEW - replaces github-oauth-service.ts]**
- [ ] src/lib/server/github-api-service.ts **[UPDATE existing for installation tokens]**
- [ ] src/lib/server/github-webhook-service.ts **[NEW]**
- [ ] src/lib/server/installation-token-cache.ts **[NEW]**

**Prisma Functions** (1 file):
- [ ] src/prisma/sourceControlFunctions.ts **[UPDATE existing for githubInstallationId]**

**UI Components** (7 files):
- [ ] src/components/github/github-app-install-dialog.tsx **[NEW - replaces github-oauth-dialog.tsx]**
- [ ] src/components/github/repository-selector.tsx **[UPDATE existing for org grouping]**
- [ ] src/components/github/branch-selector.tsx **[VERIFY existing - likely OK]**
- [ ] src/components/github/connection-status.tsx **[NEW OR UPDATE for installation status]**
- [ ] src/components/github/connection-card.tsx **[NEW OR UPDATE for installation display]**
- [ ] src/components/github/workspace-associations-list.tsx **[NEW]**
- [ ] src/components/github/repository-info-display.tsx **[NEW]**

**Pages** (2 files):
- [ ] src/app/account/source-control/page.tsx **[NEW]**
- [ ] src/components/workspace/workspace-source-control-section.tsx **[NEW]**

**Tests** (2 files):
- [ ] src/prisma/__tests__/sourceControlFunctions.test.ts **[NEW OR UPDATE for installation ID]**
- [ ] src/lib/server/__tests__/github-app-services.test.ts **[NEW]**

### Files to Modify (3 files)

**Existing Files**:
- [ ] src/components/chat/message-input.tsx (add "Private Repo" option, trigger GitHub App installation)
- [ ] src/components/layout/user-menu.tsx (add Source Control Settings link)
- [ ] src/app/workspace/[id]/settings/page.tsx (add source control section)

### Files to DELETE (OAuth-related, no longer needed)

**Remove these files**:
- [ ] src/lib/server/github-oauth-service.ts **[DELETE - replaced by github-app-service.ts]**
- [ ] src/app/actions/github-oauth-actions.ts **[DELETE - replaced by github-app-actions.ts]**
- [ ] src/components/github/github-oauth-dialog.tsx **[DELETE - replaced by github-app-install-dialog.tsx]**
- [ ] src/lib/server/token-encryption.ts **[DELETE - not needed for GitHub App]**
- [ ] src/lib/server/__tests__/token-encryption.test.ts **[DELETE if exists - not needed]**

**Note**: Check for any imports of these files and update them to use the new GitHub App equivalents.

---

## Security Checklist

- [ ] Installation state parameter prevents CSRF attacks
- [ ] GitHub App private key stored in environment variable (Base64 encoded)
- [ ] Private key never committed to version control
- [ ] JWT tokens and installation tokens never logged
- [ ] Installation tokens never sent to client/browser
- [ ] Installation tokens cached in memory only (50-min TTL)
- [ ] Webhook signature validation (HMAC SHA-256) prevents spoofing
- [ ] All actions verify userId authorization
- [ ] GitHub App callback URI configured correctly
- [ ] Separate GitHub Apps for dev/prod environments
- [ ] HTTPS enforced (automatic on Vercel)

---

## Deployment Checklist

### Pre-Deployment

- [ ] Create production GitHub App (not OAuth App)
- [ ] Download and Base64-encode private key
- [ ] Generate webhook secret
- [ ] Add environment variables to production (GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY, GITHUB_APP_WEBHOOK_SECRET)
- [ ] Configure GitHub App permissions (repo contents: read, metadata: read)
- [ ] Configure webhook URL (https://your-domain.com/api/webhook/github)
- [ ] Run all tests: `npm test`
- [ ] Run linter: `npm run lint`
- [ ] Build successfully: `npm run build`
- [ ] Verify database schema (no migrations needed)

### Post-Deployment

- [ ] Test GitHub App installation flow in production
- [ ] Verify installation ID stored in database (no tokens stored)
- [ ] Test webhook delivery (installation events)
- [ ] Verify webhook signature validation works
- [ ] Test repository listing with installation token
- [ ] Test workspace association
- [ ] Test diagram generation with private repo
- [ ] Monitor logs for errors (ensure no JWT/tokens logged)
- [ ] Check GitHub API rate limits
- [ ] Verify installation token caching works (50-min TTL)

---

## Success Metrics (from spec.md)

- [ ] **SC-001**: GitHub App installation flow completes in <60 seconds
- [ ] **SC-002**: Zero re-installation after initial connection
- [ ] **SC-003**: Repository switching in <30 seconds
- [ ] **SC-004**: Installation revocation handled gracefully via webhooks
- [ ] **SC-005**: Single settings page for all GitHub App installations
- [ ] **SC-006**: Same diagram success rate as public repos (>95%)
- [ ] **SC-007**: 95% installation completion rate
- [ ] **SC-008**: 80% error recovery success rate
- [ ] **SC-009**: Reusable installation flow in 2+ interfaces
- [ ] **SC-010**: Architecture supports adding new providers if needed in future (GitLab, Bitbucket could use similar patterns)

---

## Notes

### Branch Selection Strategy

**Important**: Branch is NOT stored in WorkspaceSourceControlSettings
- Users select branch for each diagram generation
- Default branch preselected in UI
- Branch passed to `fetchRepositoryCodeAction()`
- No commit SHA support (branch names only)

### Code Fetching Strategy

**Phase 1**: Direct GitHub API calls
- Simpler implementation
- No external service changes
- Use GitHub API to fetch file contents

**Future**: Extend Code2Prompt API
- More consistent with public repo flow
- Code2Prompt handles cloning and analysis
- Requires Code2Prompt service updates

### Architecture Notes

**GitHub App Approach**:
- GitHub App installation provides better security (ephemeral tokens)
- Organization-level installations (easier for teams)
- Webhook-driven synchronization (automatic status updates)
- Installation ID stored in database, tokens generated on-demand
- No token storage = simpler data model
- No token encryption needed

**Server Actions vs API Routes**:
- Server Actions: All user operations (preferred)
- API Routes: Installation callback, setup route, webhook handler (required for external requests)
- Pattern matches existing codebase

**Token Security**:
- Installation tokens generated on-demand from installation ID
- Tokens cached in memory only (50-min TTL)
- Private key stored in environment variable (Base64 encoded)
- Webhook signature validation (HMAC SHA-256) prevents spoofing
- No long-lived credentials stored in database

---

**Tasks Status**: ✅ Updated for GitHub App installation approach (OAuth removed)  
**Format Validation**: ✅ All tasks follow checklist format  
**Dependency Analysis**: ✅ Story completion order defined  
**Parallel Opportunities**: ✅ 24+ tasks can run in parallel  
**MVP Defined**: ✅ User Story 1 (Phase 1-3)  
**Estimated Timeline**: 14-20 days for full feature  
**Update**: November 17, 2025 - Changed from OAuth to GitHub App, removed OAuth-related tasks

**Changes Made**:
1. ❌ **Removed T005** (token-encryption.ts) - not needed for GitHub App
2. ✅ **Added T010b** (installation-token-cache.ts) - memory cache for tokens
3. ✅ **Added T012b** (setup route) - complete installation setup
4. ✅ **Added T012c** (webhook handler) - handle installation events
5. ✅ **Updated all tasks** to use GitHub App terminology (installation, not OAuth)
6. 📝 **Added DELETE section** - 5 OAuth files to remove
7. 🔒 **Updated security checklist** - removed OAuth token encryption references
8. 📦 **Updated deployment checklist** - GitHub App setup instead of OAuth App

**Files to DELETE** (OAuth no longer needed):
- src/lib/server/github-oauth-service.ts
- src/lib/server/token-encryption.ts
- src/app/actions/github-oauth-actions.ts
- src/components/github/github-oauth-dialog.tsx
- src/lib/server/__tests__/token-encryption.test.ts (if exists)

**Next Step**: 
1. Delete OAuth files listed above
2. Begin Phase 1 (Setup) → T001-T004 (GitHub App registration, private key setup, webhook configuration)
3. Implement Phase 2 (Core Services) focusing on GitHub App services

