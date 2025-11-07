# Implementation Tasks: Private Repository Support

**Feature**: Private Repository Support for Code-to-Diagram Generation  
**Branch**: `001-private-repo-support`  
**Generated**: November 7, 2025  
**Status**: Ready for Implementation

---

## Overview

This document provides a dependency-ordered, actionable task list for implementing private repository support. Tasks are organized by user story to enable independent implementation and testing of each feature increment.

**Key Principles**:
- Each user story is independently testable
- Tasks follow strict checklist format: `- [ ] [TaskID] [P?] [Story?] Description with file path`
- MVP = User Story 1 only
- Branch selection is per-request, not stored in workspace settings

---

## Task Summary

| Phase | User Story | Task Count | Can Parallelize | Status |
|-------|------------|------------|-----------------|--------|
| Phase 1 | Setup | 4 | No | Pending |
| Phase 2 | Foundational | 7 | 5 tasks | Pending |
| Phase 3 | US1 - First Connection & Diagram | 11 | 6 tasks | Pending |
| Phase 4 | US2 - Repository Reuse | 4 | 2 tasks | Pending |
| Phase 5 | US3 - Change Repository | 3 | 2 tasks | Pending |
| Phase 6 | US4 - Settings Management | 5 | 3 tasks | Pending |
| Phase 7 | US5 - Workspace Integration | 3 | 2 tasks | Pending |
| Phase 8 | Polish & Cross-Cutting | 5 | 3 tasks | Pending |
| **Total** | | **42** | **23** | |

---

## Phase 1: Setup (Project Initialization)

**Goal**: Configure development environment and verify prerequisites

**Prerequisites**: None

### Tasks

- [ ] T001 Create GitHub OAuth App in GitHub Developer Settings and obtain CLIENT_ID and CLIENT_SECRET
- [ ] T002 Generate encryption key using openssl rand -hex 32 and add all environment variables to .env.local
- [ ] T003 Run npx prisma generate to verify database schema has SourceControlConnection, SourceControlRepository, WorkspaceSourceControlSettings tables
- [ ] T004 Run npm run validate-config (create script if needed) to verify GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, TOKEN_ENCRYPTION_KEY are present

**Completion Criteria**:
- [ ] OAuth app created with callback URL configured
- [ ] All environment variables present in .env.local
- [ ] Database schema verified (no migrations needed)
- [ ] Configuration validator passes

---

## Phase 2: Foundational Infrastructure (Blocking Prerequisites)

**Goal**: Build core services that all user stories depend on

**Prerequisites**: Phase 1 complete

**Independent Test**: Unit tests for encryption, Prisma functions, and GitHub services can run independently

### Tasks

- [ ] T005 [P] Implement encryptToken() and decryptToken() functions using AES-256-GCM in src/lib/server/token-encryption.ts
- [ ] T006 [P] Create Prisma functions for SourceControlConnection CRUD in src/prisma/sourceControlFunctions.ts
- [ ] T007 [P] Create Prisma functions for SourceControlRepository CRUD in src/prisma/sourceControlFunctions.ts
- [ ] T008 [P] Create Prisma functions for WorkspaceSourceControlSettings CRUD in src/prisma/sourceControlFunctions.ts
- [ ] T009 [P] Implement GitHubOAuthService with initiateOAuthFlow(), handleOAuthCallback(), validateAccessToken() in src/lib/server/github-oauth-service.ts
- [ ] T010 Implement GitHubAPIService with listUserRepositories(), getRepositoryMetadata(), listBranches() in src/lib/server/github-api-service.ts
- [ ] T011 Create TypeScript types for GitHub API responses and source control entities in src/types/source-control.ts

**Completion Criteria**:
- [ ] Token encryption/decryption roundtrip works
- [ ] All Prisma functions handle authorization (userId filters)
- [ ] GitHub OAuth service can exchange code for token
- [ ] GitHub API service can fetch repositories with valid token
- [ ] All functions have proper error handling

**Parallel Execution**: T005-T009 can run in parallel (different files, no dependencies)

---

## Phase 3: User Story 1 - First-Time Private Repository Connection and Diagram Generation (Priority: P1)

**Goal**: Enable users to connect GitHub, select repository, and generate their first diagram from private code

**Why Priority P1**: Core value proposition - without this, the feature delivers no value

**Independent Test**: 
1. Click code icon → select "Private Repo"
2. Complete OAuth flow
3. Select repository and files
4. Verify diagram generates successfully

**Delivers Value**: User can generate diagrams from private repositories

### Tasks

#### OAuth Flow Implementation

- [ ] T012 [P] [US1] Implement OAuth callback API route at src/app/api/auth/github/callback/route.ts handling code exchange and redirect
- [ ] T013 [P] [US1] Implement initiateGitHubOAuthAction() server action in src/app/actions/github-oauth-actions.ts
- [ ] T014 [US1] Add CSRF state management to OAuth flow (store state in database with expiration)

#### Repository Selection

- [ ] T015 [P] [US1] Implement getSourceControlConnectionsAction() in src/app/actions/source-control-actions.ts
- [ ] T016 [P] [US1] Implement listRepositoriesForConnectionAction() with caching in src/app/actions/source-control-actions.ts
- [ ] T017 [P] [US1] Implement listBranchesForRepositoryAction() in src/app/actions/source-control-actions.ts
- [ ] T018 [US1] Implement associateRepositoryWithWorkspaceAction() (without branch storage) in src/app/actions/source-control-actions.ts

#### UI Components

- [ ] T019 [P] [US1] Create GitHubOAuthDialog component with shadcn Dialog in src/components/github/github-oauth-dialog.tsx
- [ ] T020 [P] [US1] Create RepositorySelector component with shadcn Select in src/components/github/repository-selector.tsx
- [ ] T021 [US1] Create BranchSelector component with shadcn Select (preselects default branch) in src/components/github/branch-selector.tsx

#### Chat Integration

- [ ] T022 [US1] Update chat interface to add "Private Repo" option in code dropdown and trigger OAuth flow if no workspace association exists in src/components/chat/message-input.tsx or equivalent

**Completion Criteria**:
- [ ] User can complete OAuth flow and see repository list
- [ ] User can select repository and associate with workspace
- [ ] User can select branch for code fetching
- [ ] Diagram generates successfully from private repository code
- [ ] Tokens are encrypted in database
- [ ] OAuth state prevents CSRF attacks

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

- [ ] T023 [US2] Implement getWorkspaceSourceControlSettingsAction() in src/app/actions/source-control-actions.ts
- [ ] T024 [P] [US2] Update chat interface to detect workspace repository association and skip OAuth if present in src/components/chat/code-selection-interface.tsx or equivalent
- [ ] T025 [P] [US2] Add "Change Repository" button in code selection interface in src/components/github/repository-info-display.tsx
- [ ] T026 [US2] Handle token expiration detection (401 from GitHub API) and prompt re-authentication in src/lib/server/github-api-service.ts

**Completion Criteria**:
- [ ] Workspace with repository skips OAuth flow
- [ ] Repository name displayed with change option
- [ ] Expired tokens trigger re-authentication prompt
- [ ] User can change repository mid-session

**Parallel Execution**: T024-T025 can run in parallel

---

## Phase 5: User Story 3 - Change Repository Association (Priority: P2)

**Goal**: Users can switch to different repositories or GitHub accounts

**Why Priority P2**: Important for multi-project workflows but not critical for initial value

**Independent Test**:
1. From chat with connected repository
2. Click "Change Repository"
3. Select different repository OR connect new account
4. Verify workspace association updates
5. Generate diagram with new repository

**Delivers Value**: Enables multi-project workflows

### Tasks

- [ ] T027 [P] [US3] Implement repository change flow in existing RepositorySelector component with "Connect Different Account" option in src/components/github/repository-selector.tsx
- [ ] T028 [P] [US3] Update associateRepositoryWithWorkspaceAction() to handle repository changes (upsert logic) in src/app/actions/source-control-actions.ts
- [ ] T029 [US3] Add revalidatePath() calls after repository association changes to invalidate Next.js cache in src/app/actions/source-control-actions.ts

**Completion Criteria**:
- [ ] User can change repository from same connection
- [ ] User can connect new GitHub account and select from it
- [ ] Workspace association updates correctly
- [ ] Next.js cache invalidates after changes

**Parallel Execution**: T027-T028 can run in parallel

---

## Phase 6: User Story 4 - Source Control Settings Management (Priority: P2)

**Goal**: Users can view and manage all GitHub connections and workspace associations

**Why Priority P2**: Important for account management but not required for core diagram generation

**Independent Test**:
1. Navigate to Profile → Source Control Settings
2. Verify all connections displayed with workspace associations
3. Disconnect a connection
4. Reconnect GitHub
5. Change repository for a workspace

**Delivers Value**: Visibility and control over connections

### Tasks

- [ ] T030 [P] [US4] Create Source Control Settings page at src/app/account/source-control/page.tsx with list of connections
- [ ] T031 [P] [US4] Create ConnectionCard component showing provider, username, status in src/components/github/connection-card.tsx
- [ ] T032 [P] [US4] Implement disconnectSourceControlConnectionAction() with confirmation in src/app/actions/source-control-actions.ts
- [ ] T033 [US4] Add workspace association view showing which workspaces use each connection in src/components/github/workspace-associations-list.tsx
- [ ] T034 [US4] Add navigation link to Source Control Settings in user profile menu in src/components/layout/user-menu.tsx or equivalent

**Completion Criteria**:
- [ ] All connections displayed with status
- [ ] Workspace associations visible per connection
- [ ] User can disconnect with confirmation
- [ ] User can reconnect via OAuth
- [ ] Page accessible from profile menu

**Parallel Execution**: T030-T032 can run in parallel

---

## Phase 7: User Story 5 - Repository Connection from Workspace Settings (Priority: P3)

**Goal**: Users can proactively connect repository during workspace setup

**Why Priority P3**: Nice-to-have - users can connect during first diagram generation

**Independent Test**:
1. Create/edit workspace
2. Open "Source Control" section
3. Connect GitHub and select repository
4. Save workspace settings
5. Verify association persists

**Delivers Value**: Enables proactive workspace setup

### Tasks

- [ ] T035 [P] [US5] Create WorkspaceSourceControlSection component for workspace settings with embedded OAuth flow in src/components/workspace/workspace-source-control-section.tsx
- [ ] T036 [P] [US5] Reuse GitHubOAuthDialog and RepositorySelector components in workspace settings context
- [ ] T037 [US5] Update workspace settings page to include source control section in src/app/workspace/[id]/settings/page.tsx or equivalent

**Completion Criteria**:
- [ ] Source control section appears in workspace settings
- [ ] OAuth flow works from workspace settings
- [ ] Repository association saves with workspace
- [ ] Chat automatically uses workspace repository

**Parallel Execution**: T035-T036 can run in parallel

---

## Phase 8: Polish & Cross-Cutting Concerns (Final Phase)

**Goal**: Error handling, edge cases, and user experience improvements

**Prerequisites**: All user stories complete

### Tasks

- [ ] T038 [P] Implement rate limit handling for GitHub API with X-RateLimit-Reset header parsing in src/lib/server/github-api-service.ts
- [ ] T039 [P] Add connection status indicator (active/expired) in all UI components showing repositories in src/components/github/connection-status.tsx
- [ ] T040 [P] Implement repository access validation (404 handling for deleted repos) with clear error messages in src/app/actions/source-control-actions.ts
- [ ] T041 Add user-friendly error messages for all OAuth and API failures with actionable next steps throughout error handlers
- [ ] T042 Add logging for OAuth flows and GitHub API calls (exclude sensitive tokens) using RAJA debug prefix in all service files

**Completion Criteria**:
- [ ] Rate limits handled gracefully
- [ ] Expired connections clearly indicated
- [ ] Deleted repository errors handled
- [ ] All error messages are actionable
- [ ] Logs help troubleshooting without exposing secrets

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

### New Files to Create (20 files)

**Server Actions** (3 files):
- [ ] src/app/actions/github-oauth-actions.ts
- [ ] src/app/actions/source-control-actions.ts
- [ ] src/types/source-control.ts

**API Routes** (1 file):
- [ ] src/app/api/auth/github/callback/route.ts

**Services** (3 files):
- [ ] src/lib/server/token-encryption.ts
- [ ] src/lib/server/github-oauth-service.ts
- [ ] src/lib/server/github-api-service.ts

**Prisma Functions** (1 file):
- [ ] src/prisma/sourceControlFunctions.ts

**UI Components** (7 files):
- [ ] src/components/github/github-oauth-dialog.tsx
- [ ] src/components/github/repository-selector.tsx
- [ ] src/components/github/branch-selector.tsx
- [ ] src/components/github/connection-status.tsx
- [ ] src/components/github/connection-card.tsx
- [ ] src/components/github/workspace-associations-list.tsx
- [ ] src/components/github/repository-info-display.tsx

**Pages** (2 files):
- [ ] src/app/account/source-control/page.tsx
- [ ] src/components/workspace/workspace-source-control-section.tsx

**Tests** (3 files):
- [ ] src/lib/server/__tests__/token-encryption.test.ts
- [ ] src/prisma/__tests__/sourceControlFunctions.test.ts
- [ ] src/lib/server/__tests__/github-services.test.ts

### Files to Modify (3 files)

**Existing Files**:
- [ ] src/components/chat/message-input.tsx (add "Private Repo" option)
- [ ] src/components/layout/user-menu.tsx (add Source Control Settings link)
- [ ] src/app/workspace/[id]/settings/page.tsx (add source control section)

---

## Security Checklist

- [ ] OAuth state parameter prevents CSRF attacks
- [ ] Tokens encrypted with AES-256-GCM before storage
- [ ] Encryption key stored in environment variables only
- [ ] Tokens never logged in plaintext
- [ ] Tokens never sent to client/browser
- [ ] All actions verify userId authorization
- [ ] GitHub OAuth redirect URI whitelisted
- [ ] Separate OAuth apps for dev/prod
- [ ] HTTPS enforced (automatic on Vercel)

---

## Deployment Checklist

### Pre-Deployment

- [ ] Create production GitHub OAuth App
- [ ] Generate production encryption key
- [ ] Add environment variables to production
- [ ] Run all tests: `npm test`
- [ ] Run linter: `npm run lint`
- [ ] Build successfully: `npm run build`
- [ ] Verify database schema (no migrations needed)

### Post-Deployment

- [ ] Test OAuth flow in production
- [ ] Verify tokens encrypted in database
- [ ] Test repository listing
- [ ] Test workspace association
- [ ] Test diagram generation with private repo
- [ ] Monitor logs for errors
- [ ] Check GitHub API rate limits

---

## Success Metrics (from spec.md)

- [ ] **SC-001**: OAuth flow completes in <60 seconds
- [ ] **SC-002**: Zero re-authentication after initial connection
- [ ] **SC-003**: Repository switching in <30 seconds
- [ ] **SC-004**: Token expiration handled automatically
- [ ] **SC-005**: Single settings page for all connections
- [ ] **SC-006**: Same diagram success rate as public repos (>95%)
- [ ] **SC-007**: 95% OAuth completion rate
- [ ] **SC-008**: 80% error recovery success rate
- [ ] **SC-009**: Reusable OAuth flow in 2+ interfaces
- [ ] **SC-010**: Multi-provider extensibility maintained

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

**Server Actions vs API Routes**:
- Server Actions: All user operations (preferred)
- API Routes: OAuth callback only (required for redirects)
- Pattern matches existing codebase

**Token Security**:
- Encrypt at application level (not database level)
- AES-256-GCM with authenticated encryption
- Key rotation support (future)

---

**Tasks Status**: ✅ Complete and Ready  
**Format Validation**: ✅ All tasks follow checklist format  
**Dependency Analysis**: ✅ Story completion order defined  
**Parallel Opportunities**: ✅ 23 tasks can run in parallel  
**MVP Defined**: ✅ User Story 1 (Phase 1-3)  
**Estimated Timeline**: 14-20 days for full feature

**Next Step**: Begin Phase 1 (Setup) → T001-T004

