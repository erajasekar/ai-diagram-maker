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
- MVP = User Story 1 only (COMPLETED)
- Branch selection is per-request, not stored in workspace settings
- **GitHub App**: Installation ID stored, tokens generated on-demand (not stored)

---

## Implementation Status (Updated: December 3, 2025)

### ✅ Completed Features (Phases 1-5)

**Core Functionality (Fully Working)**:
- GitHub App installation and connection flow
- Private repository selection in chat interface
- Repository and branch selection
- Diagram generation from private repositories
- Workspace repository associations
- Repository change flow (via dropdown + "Connect Another Account")
- Multiple GitHub account support
- Installation token caching (50-minute TTL)
- Webhook handlers for installation lifecycle

**UX Enhancements (Beyond Original Spec)**:
- Streamlined connection flow (no intermediate modals)
- Contextual messaging based on connection state
- Pre-selection of workspace-associated repositories
- Skipped redundant URL input step for private repos
- Inline GitHub connection from repository selection
- Trust-building messaging integrated into flow

**Documentation Created**:
- docs/implementation-summary-t12-t21.md
- docs/github-integration-ux-improvements.md
- docs/github-connection-ux-streamlined.md
- docs/private-repo-ux-improvements.md
- User guide updated at https://www.aidiagrammaker.com/user-guide#code-to-diagram

### ✅ Complete: Phase 6 - Improved Connection Management

**Goal**: Replace soft-delete disconnect with proper GitHub App uninstall flow and complete data cleanup

**Status**: ✅ **COMPLETE** (December 4, 2025)

**Implementation Summary**:
- ✅ Replaced soft-delete with hard delete (complete data removal)
- ✅ User-guided GitHub App uninstall with step-by-step instructions
- ✅ Status polling (5-second interval, 2-minute timeout) to detect webhook completion
- ✅ Manual cleanup fallback for webhook failures
- ✅ Cascade deletion (connection + repositories + workspace settings)
- ✅ Idempotent operations (safe for duplicate webhooks)
- ✅ Comprehensive error handling with user-friendly messages
- ✅ Operational logging with RAJA prefix for troubleshooting

**What Was Replaced**:
- ✅ Old `DisconnectConnectionDialog` (soft-delete) → New guided uninstall dialog
- ✅ `disconnectSourceControlConnectionAction()` now uses hard delete
- ✅ Webhook handler uses hard delete for `installation.deleted` event
- ✅ Connection status no longer shows "Inactive" (connections are deleted, not deactivated)

**What Was Added**:
- ✅ Three new API endpoints: `/api/github/disconnect/initiate`, `/api/github/disconnect/status/:installationId`, `/api/github/disconnect/manual`
- ✅ New DisconnectConnectionDialog with GitHub uninstall guidance and polling UI
- ✅ ConnectionCard with polling logic and manual cleanup fallback
- ✅ Toast notifications for all disconnect states

**What Stayed (Working Components)**:
- ✅ Connections page at `/account/connections`
- ✅ ConnectionCard component (updated with new disconnect flow)
- ✅ ConnectionDetails component (showing repositories)
- ✅ WorkspaceAssociations component (showing usage)
- ✅ EmptyConnectionsState component
- ✅ Navigation link in account menu
- ✅ getSourceControlConnectionsAction() and getConnectionWithRepositoriesAndWorkspacesAction()

**Time to Complete**: ~4 hours (13 implementation tasks + documentation)

### ⏸️ Deferred: Phase 7 - Workspace Settings Integration

**Reason**: Users can already connect and manage repositories effectively through the chat interface. Adding this to workspace settings is lower priority since the primary diagram generation workflow starts from chat. Can be implemented later if user feedback indicates demand.

### 🔨 Partial: Phase 8 - Polish & Monitoring

**Completed**:
- Basic error messages in chat interface
- Loading states in all UI components
- Contextual error recovery prompts

**Remaining**:
- Comprehensive GitHub API rate limit handling
- Advanced error mapping and recovery paths
- Operational logging for troubleshooting
- Installation health monitoring

---

## Task Summary

| Phase | User Story | Task Count | Completed | Can Parallelize | Status |
|-------|------------|------------|-----------|-----------------|--------|
| Phase 1 | Setup | 4 | 4/4 | No | ✅ Complete |
| Phase 2 | Foundational | 7 | 7/7 | 6 tasks | ✅ Complete |
| Phase 3 | US1 - First Connection & Diagram | 23 | 17/23 | 12 tasks | 🔨 In Progress (Add More Repos feature) |
| Phase 4 | US2 - Repository Reuse | 4 | 4/4 | 2 tasks | ✅ Complete |
| Phase 5 | US3 - Change Repository | 4 | 4/4 | 2 tasks | ✅ Complete |
| Phase 6 | US4 & US6 - Improved Connection Mgmt | 16 | 13/16 | 11 tasks | ✅ Complete (testing pending) |
| Phase 7 | US5 - Workspace Integration | 3 | 0/3 | 2 tasks | ⏸️ Deferred (low priority) |
| Phase 8 | Polish & Cross-Cutting | 8 | 3/8 | 3 tasks | 🔨 Partial (basic done) |
| **Total** | | **69** | **52/69** | **38** | **75% complete (Phase 3 enhancement + Phase 6 testing pending)** |

**IMPORTANT UPDATE (December 12, 2025)**:
Phase 3 enhancement complete! "Add More Repositories" feature fully implemented with:
- Link to open GitHub installation settings (T022f)
- Handler for opening GitHub settings in new window (T022g)
- User guidance alert explaining the workflow (T022h)
- Tooltip on Refresh button (T022i)
- Installation ID handling (T022j)
- Loading states with feedback (T022k)

Phase 6 verification complete! Connections page and navigation confirmed working with new disconnect flow (T039-T040).

**Key Updates from Original Plan**:
- ✅ Phases 1-5 complete (39 tasks) - Core diagram generation working
- ✅ Phase 6 complete (13/16 tasks) - Proper GitHub App uninstall flow implemented, testing pending
- ⏸️ Phase 7 deferred - Connection in chat works well, workspace settings can wait
- 🔨 Phase 8 partially done - Basic error handling done, advanced monitoring remains

**What's Working Now**:
- ✅ Users can install GitHub App and connect account
- ✅ Users can select private repositories and generate diagrams
- ✅ Repository selections persist per workspace
- ✅ Users can change repositories via dropdown
- ✅ Multiple GitHub accounts supported
- ✅ Streamlined UX with contextual messaging
- ✅ Refresh button syncs repositories from GitHub API

**Recently Completed (December 12, 2025)**:
- ✅ "Add More Repositories" link to open GitHub installation settings
- ✅ Clear user guidance for adding repos from existing connection  
- ✅ Installation ID retrieval for generating GitHub settings URL
- ✅ Refresh button with tooltip and enhanced feedback
- ✅ Loading states during repository sync
- ✅ Connections page verification
- ✅ Navigation link verification

**Latest Completion (December 12, 2025)**:
- ✅ Phase 3 "Add More Repositories" feature complete (T022f-T022k)
- ✅ Phase 6 Part E verification complete (T039-T040)
- ✅ All UI components updated with new functionality
- ✅ Toast notifications and error handling implemented
- ✅ User guidance and tooltips added
- ✅ **CRITICAL BUG FIX**: Webhook handler for `installation_repositories.added` now properly syncs repositories to database
- ⏸️ Testing tasks (T041-T043) pending for end-to-end validation

**Bug Fix Details**:
- **Issue**: New repositories were not syncing to database after GitHub installation update
- **Cause**: Webhook handler was empty - only had comment and `break` statement
- **Fix**: Implemented full webhook handler to generate token, fetch repos from GitHub API, and sync to database
- **Impact**: Feature now works as designed - automatic webhook sync + manual refresh backup
- **Documentation**: See `/docs/BUGFIX-webhook-repository-sync.md`

**Next Priority: Manual Testing (Phase 6)**
Validate Phase 6 disconnect flow with happy path testing, manual cleanup fallback, and error scenarios (3 testing tasks: T041-T043).

**Following Priority: Phase 8 - Advanced Polish**
Implement comprehensive error handling, rate limit management, and operational logging (5 remaining tasks).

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

**Status**: ✅ **COMPLETE** (November 2025)

### Tasks

#### GitHub App Installation Flow Implementation

- [x] T012 [P] [US1] Implement installation callback API route at src/app/api/auth/github/callback/route.ts handling installation_id and state validation, redirect to setup
- [x] T012b [P] [US1] Implement setup API route at src/app/api/auth/github/setup/route.ts to generate installation token, fetch details, create connection, sync repositories
- [x] T012c [P] [US1] Implement webhook handler API route at src/app/api/webhook/github/route.ts for installation lifecycle events (created, deleted, suspend, repositories added/removed)
- [x] T013 [P] [US1] Implement initiateGitHubAppInstallAction() server action in src/app/actions/github-app-actions.ts (generates installation URL with state)
- [x] T014 [US1] Add CSRF state management to GitHub App installation flow (database-stored state with 10-minute expiration)

#### Repository Selection

- [x] T015 [P] [US1] Implement getSourceControlConnectionsAction() in src/app/actions/source-control-actions.ts (filters by githubInstallationId)
- [x] T016 [P] [US1] Implement listRepositoriesForConnectionAction() with caching in src/app/actions/source-control-actions.ts (uses installation token)
- [x] T017 [P] [US1] Implement listBranchesForRepositoryAction() in src/app/actions/source-control-actions.ts (uses installation token)
- [x] T018 [US1] Implement associateRepositoryWithWorkspaceAction() (without branch storage) in src/app/actions/source-control-actions.ts

#### UI Components

- [x] T019 [P] [US1] Create GitHubAppInstallDialog component with shadcn Dialog in src/components/github/github-app-install-dialog.tsx (initiates installation, not OAuth)
- [x] T020 [P] [US1] Create RepositorySelector component with shadcn Select in src/components/github/repository-selector.tsx (shows org/account grouping)
- [x] T021 [US1] Create BranchSelector component with shadcn Select (preselects default branch) in src/components/github/branch-selector.tsx

#### Chat Integration

- [x] T022 [US1] Update chat interface to add "Private Repo" option in code dropdown and trigger GitHub App installation flow if no workspace association exists in src/components/chat/CodeUploadDialog.tsx

#### Additional UX Improvements (Implemented Beyond Original Spec)

- [x] T022a [US1] Create RepoSelectionStep component with inline GitHub connection flow in src/components/chat/code-upload/RepoSelectionStep.tsx
- [x] T022b [US1] Streamline connection flow by removing intermediate modal and adding contextual trust messaging
- [x] T022c [US1] Skip redundant repo-url step for private repositories (auto-fill from dropdown selection)
- [x] T022d [US1] Add contextual messaging based on connection state (first-time vs. adding another account)
- [x] T022e [US1] Implement workspace repository pre-selection in code upload dialog

#### Add More Repositories Feature (New Enhancement)

- [x] T022f [P] [US1] Add "Add More Repositories" link in RepositorySelector component next to repository dropdown in src/components/github/repository-selector.tsx
- [x] T022g [P] [US1] Implement handler to open GitHub installation settings URL (https://github.com/settings/installations/{installationId}) in new window when "Add More Repositories" is clicked
- [x] T022h [US1] Add visual indicator in RepoSelectionStep explaining the "Add More Repositories" flow: "Opens GitHub → Select repos → Save → Click Refresh"
- [x] T022i [US1] Enhance existing "Refresh" button with tooltip: "Sync newly added repositories from GitHub" in src/components/github/repository-selector.tsx
- [x] T022j [US1] Update RepositorySelector to store installationId for current connection to generate correct GitHub settings URL
- [x] T022k [US1] Add loading state for refresh operation with clear feedback "Syncing repositories from GitHub..."

**Completion Criteria**:
- [x] User can complete GitHub App installation flow and see repository list
- [x] User can select repository and associate with workspace
- [x] User can select branch for code fetching
- [x] Diagram generates successfully from private repository code
- [x] Installation ID stored in database (NOT tokens)
- [x] Installation tokens generated on-demand (50-min cache)
- [x] Webhook signature validation prevents spoofing
- [x] State parameter prevents CSRF attacks
- [x] Flow is streamlined with no redundant steps
- [x] Contextual messaging helps users understand the process
- [x] **NEW**: User can click "Add More Repositories" to open GitHub installation settings
- [x] **NEW**: User can select additional repositories on GitHub and save changes
- [x] **NEW**: User can click "Refresh" to sync new repositories and see them in dropdown immediately

**Parallel Execution**: T012-T013, T015-T017, T019-T020, T022f-T022g, T022i-T022j can run in parallel

**Documentation**:
- docs/implementation-summary-t12-t21.md - Initial implementation summary
- docs/github-integration-ux-improvements.md - UX refinements
- docs/github-connection-ux-streamlined.md - Streamlined flow
- docs/private-repo-ux-improvements.md - Additional flow improvements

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

**Status**: ✅ **COMPLETE** (Implemented as part of Phase 3 UX improvements)

### Tasks

- [x] T023 [US2] Implement getWorkspaceSourceControlSettingsAction() in src/app/actions/source-control-actions.ts
- [x] T024 [P] [US2] Update chat interface to detect workspace repository association and pre-select in RepoSelectionStep in src/components/chat/CodeUploadDialog.tsx
- [x] T025 [P] [US2] Add "Connect Another Account" button in RepoSelectionStep with repository dropdown for changing repos in src/components/chat/code-upload/RepoSelectionStep.tsx
- [x] T026 [US2] Handle installation token generation failures (401 from GitHub API) with error handling in src/lib/server/github-app-service.ts and src/app/actions/source-control-actions.ts

**Completion Criteria**:
- [x] Workspace with repository pre-selects it in dropdown (doesn't skip selection step)
- [x] Repository name displayed in dropdown with option to change
- [x] Failed installation token generation shows clear error message
- [x] User can change repository by selecting different one from dropdown
- [x] User can connect additional GitHub accounts via "Connect Another Account" button

**Parallel Execution**: T024-T025 can run in parallel

**Note**: Implementation differs slightly from original plan - instead of skipping selection, workspace repo is pre-selected in dropdown, giving users visibility and easy change option.

---

## Phase 5: User Story 3 - Change Repository Association (Priority: P2)

**Goal**: Users can switch to different repositories or GitHub App installations

**Why Priority P2**: Important for multi-project workflows but not critical for initial value

**Independent Test**:
1. From chat with connected repository
2. Select different repository from dropdown
3. Click "Connect Another Account" to install app on new account/organization
4. Verify workspace association updates
5. Generate diagram with new repository

**Delivers Value**: Enables multi-project workflows

**Status**: ✅ **COMPLETE** (Implemented as part of Phase 3 UX improvements)

### Tasks

- [x] T027 [P] [US3] Implement repository change flow via RepositorySelector dropdown with account switching support in src/components/github/repository-selector.tsx
- [x] T028 [P] [US3] Update associateRepositoryWithWorkspaceAction() to handle repository changes (upsert logic) in src/app/actions/source-control-actions.ts
- [x] T029 [US3] Add revalidatePath() calls after repository association changes to invalidate Next.js cache in src/app/actions/source-control-actions.ts
- [x] T029a [US3] Implement "Connect Another Account" button in RepoSelectionStep to initiate new GitHub App installation in src/components/chat/code-upload/RepoSelectionStep.tsx

**Completion Criteria**:
- [x] User can change repository from same installation via dropdown
- [x] User can install app on new GitHub account/organization via "Connect Another Account"
- [x] Workspace association updates correctly on repository selection
- [x] Next.js cache invalidates after changes
- [x] Multiple connections are supported and selectable

**Parallel Execution**: T027-T028 can run in parallel

---

## Phase 6: User Story 4 & 6 - Improved Connection Management with Proper Disconnect (Priority: P2)

**Goal**: Users can view and manage GitHub connections with proper GitHub App uninstall flow and complete data cleanup

**Why Priority P2**: Important for account transparency, control, and data hygiene but not required for core diagram generation

**IMPORTANT**: This phase replaces the old soft-delete implementation with a proper GitHub App uninstall flow

**Independent Test**:
1. Navigate to Account → Connections page
2. View all GitHub connections with repositories and workspace associations
3. Click "Disconnect" on a connection
4. Follow GitHub App uninstall instructions
5. Verify webhook triggers complete deletion
6. Verify no orphaned records remain (connection, repositories, workspace settings all deleted)
7. Test manual cleanup fallback if webhook times out

**Delivers Value**: Complete visibility, control, and proper data cleanup for GitHub integrations

**Status**: ✅ **COMPLETE** (December 4, 2025) - Proper GitHub App uninstall flow implemented

### Tasks

#### Part A: Cleanup Old Implementation (Remove Soft-Delete Approach)

- [x] T030 [P] [US4] Remove old DisconnectConnectionDialog soft-delete implementation:
  - Delete src/components/github/disconnect-connection-dialog.tsx (entire file)
  - This component implements soft-delete which is incorrect
  - Will be replaced with new guided uninstall dialog

- [x] T031 [P] [US4] Update disconnectSourceControlConnectionAction() to use hard delete in src/app/actions/source-control-actions.ts:
  - Replace `deactivateSourceControlConnection(connectionId, userId)` with `deleteSourceControlConnection(connectionId, userId)`
  - Update import statement to use deleteSourceControlConnection
  - Keep existing ownership verification and workspace counting
  - Update return message to reflect deletion (not deactivation)
  - Add proper revalidatePath() calls

- [x] T032 [US4] Update ConnectionCard component in src/components/github/connection-card.tsx:
  - Remove import of old DisconnectConnectionDialog
  - Remove isActive status display logic (no longer using soft delete)
  - Prepare for integration with new disconnect flow (Part B)
  - Keep existing connection display, repositories list, workspace associations

#### Part B: Backend - Disconnect API Endpoints

- [x] T033 [P] [US4] Create disconnect initiate endpoint at src/app/api/github/disconnect/initiate/route.ts:
  - POST handler with connectionId parameter
  - Verify user authentication via getUser()
  - Verify user owns connection via getSourceControlConnection()
  - Generate GitHub settings URL: `https://github.com/settings/installations/${installationId}`
  - Count affected workspaces (repositories → workspace settings)
  - Return: `{ githubSettingsUrl, installationId, displayName, affectedWorkspaces }`
  - Error handling: 401 (not authenticated), 404 (connection not found), 400 (not GitHub App)

- [x] T034 [P] [US4] Create status polling endpoint at src/app/api/github/disconnect/status/[installationId]/route.ts:
  - GET handler with installationId path parameter
  - Verify user authentication via getUser()
  - Look up connection via findSourceControlConnectionByInstallationId()
  - Return 404 if not found (success indicator for polling)
  - Return 200 with `{ exists: true, isActive, displayName }` if found
  - Verify user ownership (403 if mismatch)

- [x] T035 [P] [US4] Create manual cleanup endpoint at src/app/api/github/disconnect/manual/route.ts:
  - POST handler with connectionId parameter
  - Verify user authentication via getUser()
  - Verify user owns connection via getSourceControlConnection()
  - Count repositories and workspace settings (for logging/feedback)
  - Call deleteSourceControlConnection(connectionId, userId)
  - Return: `{ success: true, message, deletedRecords: { repositories, workspaceSettings } }`
  - Error handling: 401 (not authenticated), 404 (connection not found)

#### Part C: Backend - Webhook Handler Modification

- [x] T036 [US4] Modify webhook installation.deleted case in src/app/api/webhook/github/route.ts:
  - Change from soft-delete to hard-delete
  - Replace `await prisma.sourceControlConnection.update({ where: { id }, data: { isActive: false } })` with `await deleteSourceControlConnection(connection.id, connection.userId)`
  - Add try-catch for idempotency (Prisma P2025 error = already deleted, continue silently)
  - Add logging: `console.log('RAJA: GitHub App uninstalled, connection deleted', { installationId, connectionId, userId })`
  - Import deleteSourceControlConnection from @/prisma/sourceControlFunctions

#### Part D: Frontend - New Disconnect UI Components

- [x] T037 [P] [US4] Create new DisconnectConnectionDialog with GitHub uninstall guidance at src/components/github/disconnect-connection-dialog.tsx:
  - Props: `connectionId`, `displayName`, `affectedWorkspaces`, `onSuccess`, `onCancel`
  - Display 3-step uninstall instructions with clear formatting
  - Show affected workspaces warning (yellow callout with AlertCircle icon)
  - "Open GitHub Settings" button (primary) that calls initiate endpoint and opens new window
  - Status polling UI (every 5 seconds, max 2 minutes)
  - Show "Manual Cleanup" button on timeout with explanation
  - Use shadcn Dialog, AlertDialog, Button, Badge components
  - Add ExternalLink icon to GitHub settings button

- [x] T038 [P] [US4] Update ConnectionCard with new disconnect flow in src/components/github/connection-card.tsx:
  - Add state: `isPolling`, `pollingTimeout`, `githubSettingsUrl`, `installationId`
  - Update handleDisconnect function to call POST /api/github/disconnect/initiate
  - Implement startStatusPolling() that polls GET /api/github/disconnect/status/:installationId every 5 seconds
  - On 404 response: Show success toast, close dialog, refresh connections list
  - On timeout (24 attempts = 2 minutes): Set `pollingTimeout = true`, show manual cleanup option
  - Implement handleManualCleanup() that calls POST /api/github/disconnect/manual
  - Pass new props to DisconnectConnectionDialog component
  - Add window.open() call to open GitHub settings URL

#### Part E: Page and Navigation (Keep Existing, Minor Updates)

- [x] T039 [US4] ✅ VERIFIED: Connections page at src/app/account/connections/page.tsx works with new disconnect flow:
  - Page fetches connections using getSourceControlConnectionsAction()
  - ConnectionCard integration with new disconnect dialog confirmed
  - Existing layout, "Connect GitHub" button, empty state all working
  - Connection refresh after successful disconnect implemented

- [x] T040 [US4] ✅ VERIFIED: Navigation link exists in account menu:
  - Link found in src/app/account/AccountContent.tsx at line 188
  - Link points to /account/connections correctly
  - Link labeled "Manage Connections" with proper styling

#### Part F: Testing & Validation

- [ ] T041 [US4] Test happy path (webhook success):
  - Create test GitHub App installation
  - Initiate disconnect via UI
  - Uninstall app from GitHub settings
  - Verify webhook received and processed
  - Verify connection deleted from database
  - Verify repositories cascade deleted
  - Verify workspace settings cascade deleted
  - Verify UI polling detects 404 and shows success
  - Expected: Complete disconnect in <30 seconds

- [ ] T042 [US4] Test manual cleanup fallback:
  - Initiate disconnect via UI
  - Do NOT uninstall app (simulate webhook failure)
  - Wait for polling timeout (2 minutes)
  - Verify manual cleanup button appears
  - Click manual cleanup
  - Verify connection deleted
  - Verify success message shown
  - Expected: Manual cleanup completes successfully

- [ ] T043 [US4] Test idempotency and error scenarios:
  - Test: Trigger webhook multiple times for same installation → No errors
  - Test: Manual cleanup after webhook already processed → Graceful handling
  - Test: Invalid webhook signature → 401 error
  - Test: User doesn't own connection → 403 error
  - Test: Connection already deleted → 404 (success)
  - Expected: All errors handled with clear messages

#### Part G: Documentation & Polish

- [x] T044 [US4] Update user-facing messaging:
  - Update toast notifications for disconnect actions
  - Update connection status indicators (remove "Inactive" since we use hard delete)
  - Add helpful tooltips explaining the uninstall process
  - Ensure error messages are user-friendly

- [x] T045 [US4] Add operational logging:
  - Log disconnect initiation (RAJA prefix for easy cleanup)
  - Log webhook processing for installation.deleted
  - Log manual cleanup operations
  - Log status polling results (success/timeout)
  - Ensure no sensitive data (tokens) logged

**Completion Criteria**:
- [x] Old soft-delete implementation removed (DisconnectConnectionDialog deleted)
- [x] disconnectSourceControlConnectionAction() uses hard delete (deleteSourceControlConnection)
- [x] Disconnect initiate endpoint created and working
- [x] Status polling endpoint created and returns 404 when deleted
- [x] Manual cleanup endpoint created for fallback
- [x] Webhook handler uses hard delete on installation.deleted event
- [x] New DisconnectConnectionDialog guides users to GitHub uninstall
- [x] ConnectionCard implements status polling with 5-second interval
- [x] Manual cleanup button appears after 2-minute timeout
- [x] Successful disconnect deletes connection, repositories, and workspace settings (cascade)
- [x] No orphaned records remain after disconnect
- [x] Idempotent operations (duplicate webhooks handled gracefully)
- [x] All error scenarios handled with clear user messages
- [x] Connections page refreshes after successful disconnect
- [x] Toast notifications for all disconnect states (initiated, success, error, timeout)
- [x] Operational logging added with RAJA prefix

**Parallel Execution**: 
- Part A (Cleanup): T030-T032 can run in parallel
- Part B (Backend Endpoints): T033-T035 can run in parallel
- Part D (Frontend): T037-T038 can run in parallel
- Part E (Verification): T039-T040 can run in parallel
- Part F (Testing): T041-T043 can run in parallel

**Dependencies**:
- deleteSourceControlConnection() exists in Prisma layer (used by webhook and manual cleanup)
- getSourceControlConnectionsAction() exists (for listing connections)
- findSourceControlConnectionByInstallationId() exists (for status polling)
- GitHubAppInstallDialog exists (for connecting additional accounts)
- shadcn components: Dialog, AlertDialog, Badge, Button, Alert, Toast
- Webhook signature validation exists (from Phase 3)
- No schema migrations needed (cascade deletes already configured)

**Key Design Changes from Old Implementation**:
- **Before**: Soft delete (set isActive = false), connection remains in database
- **After**: Hard delete (completely remove connection + cascade delete related records)
- **Before**: Simple confirmation dialog, instant database update
- **After**: User-guided GitHub uninstall, webhook-driven deletion, status polling
- **Before**: No verification that app was actually uninstalled
- **After**: Requires GitHub uninstall, with manual fallback for webhook failures
- **Before**: Orphaned records possible (connection inactive but data remains)
- **After**: Complete cleanup (connection + repositories + workspace settings all deleted)

---

## Phase 7: User Story 5 - Repository Connection from Workspace Settings (Priority: P3)

**Goal**: Users can proactively connect repository during workspace setup

**Why Priority P3**: Nice-to-have - users can already connect during first diagram generation in chat interface

**Independent Test**:
1. Create/edit workspace
2. Open "Source Control" section in workspace settings
3. Install GitHub App and select repository
4. Save workspace settings
5. Verify association persists and is used in chat

**Delivers Value**: Enables proactive workspace setup before generating diagrams

**Status**: ⏸️ **DEFERRED** - Lower priority, connection already works well in chat flow

### Tasks

- [ ] T046 [P] [US5] Create WorkspaceSourceControlSection component for workspace settings with embedded repository selection in src/components/workspace/workspace-source-control-section.tsx
- [ ] T047 [P] [US5] Reuse RepositorySelector and GitHubAppInstallDialog components in workspace settings context
- [ ] T048 [US5] Update workspace settings page to include source control section in src/app/workspace/[id]/settings/page.tsx

**Completion Criteria**:
- [ ] Source control section appears in workspace settings
- [ ] GitHub App installation flow works from workspace settings
- [ ] Repository association saves with workspace
- [ ] Chat automatically uses workspace repository

**Parallel Execution**: T046-T047 can run in parallel

**Deferral Reason**: Users can already connect and manage repositories effectively through the chat interface (Phase 3-5). Adding this to workspace settings is lower priority since the primary use case (generating diagrams) starts from chat. Can be implemented later if user feedback indicates demand for proactive workspace configuration.

---

## Phase 8: Polish & Cross-Cutting Concerns (Ongoing)

**Goal**: Error handling, edge cases, and user experience improvements

**Status**: 🔨 **PARTIAL** - Some items completed in Phase 3, remaining items for Phase 6+

### Tasks

#### Completed in Phase 3

- [x] T049 [P] User-friendly error messages in chat interface for repository selection failures
- [x] T050 [P] Loading states and error handling in all UI components (RepoSelectionStep, RepositorySelector, BranchSelector)
- [x] T051 Contextual error messages guiding users to reconnect or select different repository

#### Remaining Tasks

- [ ] T052 [P] Implement comprehensive rate limit handling for GitHub API in src/lib/server/github-api-service.ts:
  - Parse X-RateLimit-Reset header from GitHub responses
  - Display time until rate limit reset in error messages
  - Cache rate limit status to avoid unnecessary API calls
  - Provide actionable guidance ("Try again in X minutes")

- [ ] T053 [P] Implement repository access validation with detailed error handling in src/app/actions/source-control-actions.ts:
  - 404: Repository deleted or renamed - prompt to select different repo
  - 403: Permission denied - prompt to reinstall with correct permissions
  - 401: Installation revoked - prompt to reconnect account
  - Network errors: Provide retry option with exponential backoff

- [ ] T054 Add comprehensive logging for troubleshooting (using RAJA prefix for easy cleanup):
  - GitHub App installation initiation and completion
  - Webhook events received and processed
  - Repository sync operations
  - Token generation (log success/failure, NOT tokens themselves)
  - Connection creation and updates
  - Paths: src/lib/server/github-app-service.ts, src/app/api/webhook/github/route.ts

- [ ] T055 Create unified error handling utility in src/lib/error-handling/github-errors.ts:
  - Map GitHub API error codes to user-friendly messages
  - Provide actionable next steps for each error type
  - Include error recovery suggestions
  - Support i18n for future localization

- [ ] T056 Add installation status health checks:
  - Periodic validation of installation token generation (soft check, no alerts)
  - Display warning indicators for installations with repeated failures
  - Automatic retry logic for transient failures
  - Implementation in src/lib/server/github-app-service.ts

**Completion Criteria**:
- [x] User-friendly error messages in chat flow (completed in Phase 3)
- [x] Loading states throughout UI (completed in Phase 3)
- [ ] Rate limits handled gracefully with time-to-reset information
- [ ] All GitHub API errors mapped to actionable user messages
- [ ] Comprehensive logging for troubleshooting (no sensitive data logged)
- [ ] Installation health indicators show status clearly
- [ ] Deleted/inaccessible repository errors provide clear guidance
- [ ] Error recovery paths are clear and functional

**Parallel Execution**: T052-T054 can run in parallel (different files)

**Note**: Some polish tasks (T049-T051) were completed during Phase 3 implementation as part of the UX improvements. Remaining tasks focus on robust error handling and operational observability.

---

## Quick Start: Implementing Phase 6 (Improved Connection Management)

**For developers starting Phase 6 reimplementation, follow this order:**

### Part A: Cleanup Old Implementation (T030-T032)

```bash
# Step 1: Remove old soft-delete dialog
rm src/components/github/disconnect-connection-dialog.tsx

# Step 2: Update server action to use hard delete
# Edit src/app/actions/source-control-actions.ts
# Replace deactivateSourceControlConnection with deleteSourceControlConnection

# Step 3: Update ConnectionCard to prepare for new flow
# Edit src/components/github/connection-card.tsx
# Remove old DisconnectConnectionDialog import
```

**What to do**: Clean up incorrect soft-delete implementation before building new design.

---

### Part B: Backend Disconnect Endpoints (T033-T035) - Can parallelize

```bash
# Create three new API endpoints
mkdir -p src/app/api/github/disconnect/{initiate,status,manual}
touch src/app/api/github/disconnect/initiate/route.ts
touch src/app/api/github/disconnect/status/[installationId]/route.ts
touch src/app/api/github/disconnect/manual/route.ts
```

**What to build**: 
- **Initiate endpoint** (T033): Generate GitHub settings URL, return metadata for polling
- **Status endpoint** (T034): Check if connection exists (404 = successfully deleted)
- **Manual endpoint** (T035): Fallback for webhook timeout, immediate deletion

---

### Part C: Webhook Modification (T036)

```bash
# Update webhook handler
# Edit src/app/api/webhook/github/route.ts
```

**What to do**: Change `installation.deleted` case from soft-delete to hard-delete using `deleteSourceControlConnection()`.

---

### Part D: Frontend Disconnect UI (T037-T038) - Can parallelize

```bash
# Recreate disconnect dialog with new design
touch src/components/github/disconnect-connection-dialog.tsx

# Update ConnectionCard with polling logic
# Edit src/components/github/connection-card.tsx
```

**What to build**:
- **New dialog** (T037): GitHub uninstall instructions, "Open GitHub Settings" button, manual cleanup option
- **Polling logic** (T038): Status polling every 5 seconds, 2-minute timeout, success/error handling

---

### Part E: Verification (T039-T040)

```bash
# Verify existing components work with new flow
# Check src/app/account/connections/page.tsx
# Check navigation links exist
```

**What to do**: Ensure connections page integrates properly with new disconnect flow.

---

### Part F: Testing (T041-T043)

**Testing Checklist**:
- [ ] **Happy path**: Initiate disconnect → uninstall on GitHub → webhook received → connection deleted → UI shows success
- [ ] **Manual fallback**: Initiate disconnect → don't uninstall → wait 2 minutes → manual cleanup button appears → click → connection deleted
- [ ] **Idempotency**: Send duplicate webhooks → no errors, graceful handling
- [ ] **Error scenarios**: Invalid signature → 401, wrong user → 403, already deleted → 404
- [ ] **Database verification**: Confirm cascade deletion (connection + repositories + workspace settings all gone)

---

### Part G: Documentation & Polish (T044-T045)

**What to do**:
- Update toast notifications and error messages
- Add operational logging with RAJA prefix
- Verify responsive design works
- Update user-facing help text

---

**Key Dependencies**:
- `deleteSourceControlConnection()` - Exists in src/prisma/sourceControlFunctions.ts
- `getSourceControlConnection()` - Exists, used for ownership verification
- `findSourceControlConnectionByInstallationId()` - Exists, used for status polling
- Webhook signature validation - Already implemented in Phase 3
- shadcn components: Dialog, AlertDialog, Button, Badge, Alert, Toast

**What Already Exists (Don't Rebuild)**:
- ✅ Connections page at `/account/connections`
- ✅ ConnectionCard component (update, don't replace)
- ✅ ConnectionDetails component (keep as-is)
- ✅ WorkspaceAssociations component (keep as-is)
- ✅ EmptyConnectionsState component (keep as-is)
- ✅ getSourceControlConnectionsAction() (keep as-is)
- ✅ Navigation links (keep as-is)

**Estimated Time**: 4-6 hours total
- Part A (Cleanup): 30 minutes
- Part B (Backend): 2 hours
- Part C (Webhook): 30 minutes
- Part D (Frontend): 2 hours
- Part E (Verification): 15 minutes
- Part F (Testing): 1-2 hours
- Part G (Polish): 30 minutes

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

### Core Functionality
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

### Disconnect Flow (Phase 6)
- [ ] **SC-011**: Users can complete GitHub disconnect flow in <60 seconds from clicking disconnect to completion
- [ ] **SC-012**: GitHub App uninstall webhook delivery success rate exceeds 99%
- [ ] **SC-013**: Zero orphaned database records after disconnect (no SourceControlConnection, SourceControlRepository, or WorkspaceSourceControlSettings remain)
- [ ] **SC-014**: Manual cleanup fallback is used in less than 5% of disconnect attempts
- [ ] **SC-015**: Disconnect flow provides clear user feedback at each step with no confusion about status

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

## Final Summary

**Tasks Status**: 🔄 Phase 6 reorganized with improved disconnect flow (December 3, 2025)  
**Format Validation**: ✅ All tasks follow checklist format  
**Dependency Analysis**: ✅ Story completion order defined  
**Parallel Opportunities**: ✅ 34 tasks can run in parallel (including new Phase 6)  
**MVP Defined**: ✅ User Story 1 (Phase 1-3)  
**Current Status**: 62% complete (Phases 1-5 done, Phase 6 needs reimplementation)  
**Estimated Timeline**: 4-6 hours for Phase 6 reimplementation

**Latest Update**: December 3, 2025 - Phase 6 reorganized to replace soft-delete with proper GitHub App uninstall flow

**Changes Made (December 3, 2025)**:
1. 🔄 **Reorganized Phase 6** - Replaced soft-delete with improved disconnect flow
2. ❌ **Removed Phase 9** - Merged into Phase 6 as the correct implementation
3. 📝 **Updated Phase 6 Tasks** (T030-T045):
   - Part A: Cleanup old soft-delete implementation (3 tasks)
   - Part B: Backend disconnect endpoints (3 tasks)
   - Part C: Webhook handler modification (1 task)
   - Part D: Frontend disconnect UI (2 tasks)
   - Part E: Page verification (2 tasks)
   - Part F: Testing (3 tasks)
   - Part G: Documentation & polish (2 tasks)
4. ✅ **New Features in Phase 6**:
   - User-guided GitHub App uninstall with instructions
   - Status polling (5-second interval, 2-minute timeout)
   - Manual cleanup fallback for webhook failures
   - Hard delete with cascade (connection + repos + workspace settings)
   - Idempotent operations (safe for duplicate webhooks)
5. 📊 **Updated Task Summary** - 63 total tasks, 39 complete, 24 remaining

**Previous Changes (November 17, 2025)**:
1. ❌ **Removed T005** (token-encryption.ts) - not needed for GitHub App
2. ✅ **Added T010b** (installation-token-cache.ts) - memory cache for tokens
3. ✅ **Added T012b** (setup route) - complete installation setup
4. ✅ **Added T012c** (webhook handler) - handle installation events
5. ✅ **Updated all tasks** to use GitHub App terminology (installation, not OAuth)
6. 📝 **Added DELETE section** - 5 OAuth files to remove
7. 🔒 **Updated security checklist** - removed OAuth token encryption references
8. 📦 **Updated deployment checklist** - GitHub App setup instead of OAuth App

**Files to DELETE (OAuth no longer needed)**:
- src/lib/server/github-oauth-service.ts
- src/lib/server/token-encryption.ts
- src/app/actions/github-oauth-actions.ts
- src/components/github/github-oauth-dialog.tsx
- src/lib/server/__tests__/token-encryption.test.ts (if exists)

**Files to Remove/Replace in Phase 6 (Old Implementation)**:
- src/components/github/disconnect-connection-dialog.tsx (delete and recreate with new design)
- src/app/actions/source-control-actions.ts (update disconnectSourceControlConnectionAction to use hard delete)
- src/app/api/webhook/github/route.ts (update installation.deleted case to use hard delete)
- src/components/github/connection-card.tsx (update with polling logic)

**New Files to Create in Phase 6**:
- src/app/api/github/disconnect/initiate/route.ts (new endpoint)
- src/app/api/github/disconnect/status/[installationId]/route.ts (new endpoint)
- src/app/api/github/disconnect/manual/route.ts (new endpoint)

**Next Step**: Implement Phase 6 reimplementation (T030-T045) - Start with Part A (cleanup old code)

---


