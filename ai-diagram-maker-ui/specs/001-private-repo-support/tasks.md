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

## Implementation Status (Updated: November 22, 2025)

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

### ✅ Complete: Phase 6 - Connection Management

**Goal**: Build UI for users to view and manage their connected GitHub accounts

**What Exists**:
- ✅ Server action: `disconnectSourceControlConnectionAction()` (fully functional)
- ✅ Server action: `getSourceControlConnectionsAction()` (fully functional)
- ✅ Server action: `getConnectionWithRepositoriesAndWorkspacesAction()` (fully functional)
- ✅ Data model: Complete schema for connections, repositories, workspaces
- ✅ Connections page at `/account/connections`
- ✅ ConnectionCard component to display each GitHub account
- ✅ ConnectionDetails component to show repositories
- ✅ WorkspaceAssociations component to show usage
- ✅ DisconnectConnectionDialog for confirmation
- ✅ EmptyConnectionsState for no connections
- ✅ Error handling and loading states throughout
- ✅ Navigation link in account menu
- ✅ Toast notifications for all actions
- ✅ Responsive design (mobile, tablet, desktop)

**Status**: ✅ Complete (November 22, 2025)

**Implementation Summary**: Users can now view all their GitHub connections in a dedicated page at `/account/connections`, see which repositories and workspaces use each connection, disconnect connections with confirmation, and connect additional accounts. The UI includes proper loading states, error handling, and toast notifications for all actions.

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
| Phase 3 | US1 - First Connection & Diagram | 17 | 17/17 | 8 tasks | ✅ Complete + UX enhancements |
| Phase 4 | US2 - Repository Reuse | 4 | 4/4 | 2 tasks | ✅ Complete |
| Phase 5 | US3 - Change Repository | 4 | 4/4 | 2 tasks | ✅ Complete |
| Phase 6 | US4 - Connection Management | 16 | 16/16 | 8 tasks | ✅ Complete |
| Phase 7 | US5 - Workspace Integration | 3 | 0/3 | 2 tasks | ⏸️ Deferred (low priority) |
| Phase 8 | Polish & Cross-Cutting | 8 | 3/8 | 3 tasks | 🔨 Partial (basic done) |
| **Total** | | **63** | **55/63** | **33** | **87% complete** |

**Key Updates from Original Plan**:
- ✅ Phases 1-6 complete (55 tasks) - Core private repo feature fully functional with connection management
- ⏸️ Phase 7 deferred - Connection in chat works well, workspace settings can wait
- 🔨 Phase 8 partially done - Basic error handling done, advanced monitoring remains

**What's Working Now**:
- ✅ Users can install GitHub App and connect account
- ✅ Users can select private repositories and generate diagrams
- ✅ Repository selections persist per workspace
- ✅ Users can change repositories via dropdown
- ✅ Multiple GitHub accounts supported
- ✅ Streamlined UX with contextual messaging
- ✅ Connection management page at `/account/connections`
- ✅ View all connections with repositories and workspace associations
- ✅ Disconnect connections with confirmation dialog
- ✅ Connect additional GitHub accounts
- ✅ Comprehensive error handling and loading states

**Next Priority: Phase 8 - Polish & Monitoring (Optional)**
Focus on advanced error handling, rate limiting, and operational monitoring (remaining 5 tasks).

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

**Parallel Execution**: T012-T013, T015-T017, T019-T020 can run in parallel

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

## Phase 6: User Story 4 - Connection Management (Priority: P2)

**Goal**: Users can view and manage all GitHub connections and see which repositories/workspaces are associated

**Why Priority P2**: Important for account transparency and control but not required for core diagram generation

**Independent Test**:
1. Navigate to Profile → Connections (or Account → Connections)
2. Verify all GitHub connections displayed with repository count
3. View details of a connection including repositories
4. See which workspaces use repositories from each connection
5. Disconnect a connection with confirmation
6. Verify disconnection doesn't delete workspace associations (only marks connection inactive)
7. Connect another GitHub account via "Connect GitHub" button

**Delivers Value**: Complete visibility and control over GitHub integrations

**Status**: 🔨 **IN PROGRESS** - Server actions exist, UI needs implementation

### Tasks

#### Core Page and Layout

- [x] T030 [P] [US4] Create Source Control Connections page at src/app/account/connections/page.tsx with layout using shadcn Card components for each connection
- [x] T031 [US4] Add navigation link to Connections in account page sidebar or user profile dropdown in src/app/account/AccountContent.tsx or src/components/layout/navigation

#### Connection Display Components

- [x] T032 [P] [US4] Create ConnectionCard component to display individual GitHub connection with the following:
  - GitHub provider icon and connection display name (GitHub account/org)
  - Connection status indicator (active/inactive) with color coding
  - Repository count badge showing number of repos
  - Last connected/updated timestamp
  - Expand/collapse for details view
  - "Disconnect" button (danger variant)
  - Component path: src/components/github/connection-card.tsx

- [x] T033 [P] [US4] Create ConnectionDetails component (expanded view of ConnectionCard) showing:
  - List of repositories accessible via this connection
  - Repository privacy indicators (private/public icons)
  - Repository URLs as clickable links
  - Option to refresh repositories from GitHub API
  - Component path: src/components/github/connection-details.tsx

- [x] T034 [US4] Create WorkspaceAssociations component to show:
  - Which workspaces use repositories from this connection
  - Workspace name with link to workspace
  - Associated repository name for each workspace
  - "Change Repository" option per workspace
  - Component path: src/components/github/workspace-associations.tsx

#### Actions and Functionality

- [x] T035 [US4] Verify disconnectSourceControlConnectionAction() is complete in src/app/actions/source-control-actions.ts with:
  - User authorization check (userId validation)
  - Mark connection as inactive (isActive = false)
  - Return count of affected workspaces
  - Proper revalidatePath() calls
  - Error handling for failed disconnection
  - Note: Action already exists, verify completeness

- [x] T036 [P] [US4] Create getConnectionWithRepositoriesAndWorkspacesAction() in src/app/actions/source-control-actions.ts to:
  - Fetch connection details by connectionId
  - Include all repositories for the connection
  - Include workspace associations for each repository
  - Return rich connection data for UI display
  - Enforce userId authorization

- [x] T037 [US4] Implement connection disconnection confirmation dialog using shadcn AlertDialog:
  - Show warning about affected workspaces
  - Display count of workspaces that will lose repository access
  - Require explicit confirmation before disconnecting
  - Show loading state during disconnection
  - Display success/error toast after action
  - Component path: src/components/github/disconnect-connection-dialog.tsx

#### Empty States and Actions

- [x] T038 [US4] Create EmptyConnectionsState component for users with no connections:
  - Friendly message explaining what connections are
  - Benefits of connecting GitHub (access private repos, automatic sync)
  - Large "Connect GitHub" button triggering GitHubAppInstallDialog
  - Visual illustration or icon
  - Component path: src/components/github/empty-connections-state.tsx

- [x] T039 [US4] Add "Connect Another GitHub Account" button at top of connections page:
  - Uses primary button styling
  - Triggers GitHubAppInstallDialog component
  - Shows proper loading state during installation flow
  - Positioned prominently above connection list

#### Error Handling and Edge Cases

- [x] T040 [US4] Handle connection status indicators properly:
  - Active: Green indicator with "Connected" status
  - Inactive: Gray indicator with "Disconnected" status
  - Installation revoked: Yellow warning with "Reinstall Required"
  - Add status explanations in tooltips

- [x] T041 [US4] Handle failed repository fetch scenarios:
  - Show error message if GitHub API returns 401/403/404
  - Provide "Reconnect Account" option for expired installations
  - Display actionable error messages (not technical jargon)
  - Gracefully handle rate limits with retry information

- [x] T042 [US4] Add loading states throughout:
  - Skeleton loaders while fetching connections
  - Spinner during disconnection action
  - Loading indicator while refreshing repositories
  - Prevent duplicate actions during loading

#### User Experience Polish

- [x] T043 [US4] Add toast notifications for all actions:
  - Success: "GitHub account connected successfully"
  - Success: "Connection disconnected. X workspaces affected."
  - Error: "Failed to disconnect: [reason]"
  - Use shadcn Toast/Sonner component

- [x] T044 [US4] Add helpful documentation/info:
  - Info banner explaining what connections are
  - Link to user guide for managing connections
  - Tooltip explaining what happens when disconnecting
  - Help text about workspace associations

- [x] T045 [US4] Implement responsive design:
  - Mobile: Stack connection cards vertically
  - Tablet: 2-column grid
  - Desktop: 2-3 column grid
  - Ensure all actions accessible on mobile

**Completion Criteria**:
- [x] All GitHub connections displayed in dedicated Connections page
- [x] Connection cards show provider, account name, repo count, and status
- [x] Users can expand connection to see repository list
- [x] Users can see which workspaces use each connection's repositories
- [x] Users can disconnect a connection with confirmation dialog
- [x] Warning shows count of affected workspaces before disconnect
- [x] Empty state guides users to connect their first account
- [x] "Connect Another Account" allows adding multiple GitHub accounts
- [x] All actions have proper loading and error states
- [x] Toast notifications provide feedback for all actions
- [x] Page is accessible from account navigation
- [x] Responsive design works on mobile, tablet, and desktop

**Parallel Execution**: T030, T032-T034, T036-T038 can run in parallel (different components)

**Dependencies**:
- disconnectSourceControlConnectionAction() already exists (T035 verification only)
- getSourceControlConnectionsAction() already exists
- GitHubAppInstallDialog component already exists (reuse for connecting additional accounts)
- shadcn components: Card, AlertDialog, Badge, Button, Skeleton, Toast

**Design Considerations**:
- Follow existing account page patterns (see src/app/account/page.tsx)
- Use theme colors consistently (text-primary, bg-muted, border-border)
- Match styling of existing settings pages
- Keep information hierarchy clear (connection → repositories → workspaces)
- Make dangerous actions (disconnect) require explicit confirmation
- Provide clear feedback for all state changes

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

## Quick Start: Implementing Phase 6 (Connection Management)

**For developers starting Phase 6, follow this order:**

### 1. Start with the Page (T030-T031)
```bash
# Create the page structure first
touch src/app/account/connections/page.tsx
# Add navigation link
# Edit src/app/account/AccountContent.tsx
```

**What to build**: Basic page layout with header, "Connect GitHub" button, and connection list container.

### 2. Build Core Components (T032-T034) - Can parallelize
```bash
# Create these components in parallel
touch src/components/github/connection-card.tsx
touch src/components/github/connection-details.tsx
touch src/components/github/workspace-associations.tsx
```

**What to build**: 
- ConnectionCard: Display individual connection with expand/collapse
- ConnectionDetails: Show repositories when expanded
- WorkspaceAssociations: Show which workspaces use repos from this connection

### 3. Add Server Actions (T035-T036)
```bash
# Verify existing action works, create new one
# Edit src/app/actions/source-control-actions.ts
```

**What to build**: 
- Verify `disconnectSourceControlConnectionAction()` (T035)
- Create `getConnectionWithRepositoriesAndWorkspacesAction()` (T036)

### 4. Build Dialogs and States (T037-T039)
```bash
# Create disconnect dialog and empty state
touch src/components/github/disconnect-connection-dialog.tsx
touch src/components/github/empty-connections-state.tsx
```

**What to build**: 
- Confirmation dialog for disconnection
- Friendly empty state for first-time users

### 5. Add Polish (T040-T045)
**What to build**: Error handling, loading states, toasts, responsive design

**Testing Checklist for Phase 6**:
- [ ] Page loads and shows all connections
- [ ] Can expand/collapse connection details
- [ ] Repositories display correctly
- [ ] Workspace associations are accurate
- [ ] Disconnect shows confirmation dialog
- [ ] Disconnect works and shows success message
- [ ] "Connect GitHub" button works
- [ ] Empty state shows for no connections
- [ ] Mobile responsive design works
- [ ] All error states handled gracefully

**Reusable Components** (Already exist, use them):
- `GitHubAppInstallDialog` - For "Connect GitHub" button
- `RepositorySelector` - Reference for styling repositories
- Shadcn: Card, AlertDialog, Badge, Button, Skeleton, Toast

**Server Actions to Use** (Already exist):
- `getSourceControlConnectionsAction()` - Get user's connections
- `disconnectSourceControlConnectionAction()` - Disconnect a connection
- `initiateGitHubAppInstallAction()` - Connect new account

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

---

## Phase 9: Improved GitHub Disconnect Flow *(December 3, 2025)*

**Goal**: Replace soft-delete disconnect flow with user-guided GitHub App uninstall and complete data cleanup

**Status**: 🆕 Ready for Implementation  
**Priority**: P2 (Important for data hygiene and proper lifecycle management)  
**Estimated Effort**: 4-6 hours

### Backend: Disconnect API Endpoints (3 new endpoints)

- [ ] **T200** [P2] Create disconnect initiate endpoint (`src/app/api/github/disconnect/initiate/route.ts`):
  - POST handler with connectionId parameter
  - Verify user authentication via `getUser()`
  - Verify user owns connection via `getSourceControlConnection()`
  - Generate GitHub settings URL: `https://github.com/settings/installations/${installationId}`
  - Count affected workspaces (repositories → workspace settings)
  - Return: `{ githubSettingsUrl, installationId, displayName, affectedWorkspaces }`
  - Error handling: 401 (not authenticated), 404 (connection not found), 400 (not GitHub App)
  - **Dependencies**: Existing `getSourceControlConnection()`
  - **Testing**: Create connection → call endpoint → verify URL format

- [ ] **T201** [P2] Create status polling endpoint (`src/app/api/github/disconnect/status/[installationId]/route.ts`):
  - GET handler with installationId path parameter
  - Verify user authentication via `getUser()`
  - Look up connection via `findSourceControlConnectionByInstallationId()`
  - Return 404 if not found (success indicator)
  - Return 200 with `{ exists: true, isActive, displayName }` if found
  - Verify user ownership (403 if mismatch)
  - **Dependencies**: Existing `findSourceControlConnectionByInstallationId()`
  - **Testing**: Poll existing connection → 200, poll after deletion → 404

- [ ] **T202** [P2] Create manual cleanup endpoint (`src/app/api/github/disconnect/manual/route.ts`):
  - POST handler with connectionId parameter
  - Verify user authentication via `getUser()`
  - Verify user owns connection via `getSourceControlConnection()`
  - Count repositories and workspace settings (for logging/feedback)
  - Call `deleteSourceControlConnection(connectionId, userId)`
  - Return: `{ success: true, message, deletedRecords: { repositories, workspaceSettings } }`
  - Error handling: 401 (not authenticated), 404 (connection not found)
  - **Dependencies**: Existing `deleteSourceControlConnection()`
  - **Testing**: Create connection → call endpoint → verify deletion cascade

### Backend: Webhook Handler Modification (1 file change)

- [ ] **T203** [P2] Modify webhook `installation.deleted` case (`src/app/api/webhook/github/route.ts`):
  - Change from soft-delete to hard-delete
  - **Before**: `await prisma.sourceControlConnection.update({ where: { id }, data: { isActive: false } })`
  - **After**: `await deleteSourceControlConnection(connection.id, connection.userId)`
  - Add try-catch for idempotency (Prisma P2025 error = already deleted, continue silently)
  - Add logging: `console.log('RAJA: GitHub App uninstalled, connection deleted', { installationId, connectionId, userId })`
  - Import `deleteSourceControlConnection` from `@/prisma/sourceControlFunctions`
  - **Dependencies**: Existing webhook handler, `deleteSourceControlConnection()`
  - **Testing**: Send test webhook → verify connection deleted in database

### Backend: Server Action Update (1 file change)

- [ ] **T204** [P2] Update disconnect server action (`src/app/actions/source-control-actions.ts`):
  - Change `disconnectSourceControlConnectionAction()` to use hard delete
  - Replace `await deactivateSourceControlConnection(connectionId, userId)` with `await deleteSourceControlConnection(connectionId, userId)`
  - Update import: remove `deactivateSourceControlConnection`, add `deleteSourceControlConnection`
  - Keep existing ownership verification and workspace counting logic
  - Update return message to reflect deletion (not deactivation)
  - **Dependencies**: Existing `deleteSourceControlConnection()`
  - **Testing**: Call action → verify deletion cascade in database

### Frontend: UI Components (2 file changes)

- [ ] **T205** [P2] Update DisconnectConnectionDialog (`src/components/github/disconnect-connection-dialog.tsx`):
  - Add props: `githubSettingsUrl?: string`, `onManualCleanup?: () => void`
  - Update dialog content with GitHub uninstall instructions:
    - "To properly disconnect, uninstall the app from GitHub"
    - Step-by-step instructions (3 steps)
    - Visual callout with border and background
  - Update button text to "Open GitHub Settings"
  - Add ExternalLink icon to button
  - Show affected workspaces warning (yellow callout)
  - Add manual cleanup section (conditionally shown)
  - **Dependencies**: shadcn AlertDialog, AlertCircle, ExternalLink icons
  - **Testing**: Open dialog → verify instructions clear, button opens GitHub

- [ ] **T206** [P2] Add disconnect polling logic to ConnectionCard (`src/components/github/connection-card.tsx`):
  - Add state: `isPolling`, `pollingTimeout`, `githubSettingsUrl`, `installationId`
  - Update `handleDisconnect` function:
    - Call `POST /api/github/disconnect/initiate`
    - Open GitHub settings in new window via `window.open()`
    - Start status polling with `startStatusPolling()`
  - Implement `startStatusPolling()`:
    - Poll `GET /api/github/disconnect/status/:installationId` every 5 seconds
    - Max 24 attempts (2 minutes)
    - On 404: Show success toast, close dialog, refresh parent
    - On timeout: Set `pollingTimeout = true`, show manual cleanup option
  - Implement `handleManualCleanup()`:
    - Call `POST /api/github/disconnect/manual`
    - Show success/error toast
    - Close dialog, refresh parent
  - Update dialog usage to pass new props
  - **Dependencies**: T205 (updated dialog component), fetch API
  - **Testing**: Initiate disconnect → verify polling, verify manual fallback

### Testing & Validation

- [ ] **T207** [P2] Test happy path (webhook success):
  - Create test GitHub App installation
  - Initiate disconnect via UI
  - Uninstall app from GitHub settings
  - Verify webhook received and processed
  - Verify connection deleted from database
  - Verify repositories cascade deleted
  - Verify workspace settings cascade deleted
  - Verify UI polling detects 404 and shows success
  - **Expected**: Complete disconnect in <30 seconds

- [ ] **T208** [P2] Test manual cleanup fallback:
  - Initiate disconnect via UI
  - Do NOT uninstall app (simulate webhook failure)
  - Wait for polling timeout (2 minutes)
  - Verify manual cleanup button appears
  - Click manual cleanup
  - Verify connection deleted
  - Verify success message shown
  - **Expected**: Manual cleanup completes successfully

- [ ] **T209** [P2] Test idempotency:
  - Trigger webhook multiple times for same installation
  - Verify no errors on subsequent deliveries
  - Verify Prisma P2025 error handled gracefully
  - Test manual cleanup after webhook already processed
  - **Expected**: No errors, graceful handling

- [ ] **T210** [P2] Test error scenarios:
  - Invalid webhook signature → 401 error
  - User doesn't own connection → 403 error
  - Connection already deleted → 404 (success)
  - Network error during polling → Continue polling
  - **Expected**: All errors handled with clear messages

### Documentation Updates

- [ ] **T211** [P2] Update quickstart.md with disconnect flow section:
  - Add "Phase 9: Improved Disconnect Flow" section
  - Document new endpoints and webhook changes
  - Include testing instructions
  - Add database verification queries
  - **Dependencies**: Implementation complete

- [ ] **T212** [P2] Update API documentation:
  - Add disconnect endpoints to API contracts
  - Document webhook behavior change
  - Include sequence diagrams
  - **Dependencies**: Implementation complete

---

## Task Summary (Including Phase 9)

**Total Tasks**: 212 (202 original + 10 new for disconnect flow)

**New Phase 9 Tasks**:
- Backend API: 3 tasks (T200-T202)
- Webhook: 1 task (T203)
- Server Action: 1 task (T204)
- Frontend: 2 tasks (T205-T206)
- Testing: 4 tasks (T207-T210)
- Documentation: 2 tasks (T211-T212)

**Estimated Effort for Phase 9**: 4-6 hours
- Backend (T200-T204): 2 hours
- Frontend (T205-T206): 2 hours
- Testing (T207-T210): 1-2 hours
- Documentation (T211-T212): 30 minutes

**Priority**: P2 (Important but not blocking core functionality)

**Dependencies**:
- Requires Phase 3 (webhook handler) complete
- Requires Phase 4 (server actions) complete
- Requires Phase 6 (connection management UI) complete
- Reuses existing `deleteSourceControlConnection()` from Prisma layer
- No schema migrations needed (cascade deletes already configured)

---

## Final Summary

**Format Validation**: ✅ All tasks follow checklist format  
**Dependency Analysis**: ✅ Story completion order defined  
**Parallel Opportunities**: ✅ 24+ tasks can run in parallel  
**MVP Defined**: ✅ User Story 1 (Phase 1-3)  
**Estimated Timeline**: 15-21 days for full feature (including disconnect flow)  
**Update**: December 3, 2025 - Added Phase 9 for improved GitHub disconnect flow

**Changes Made**:
1. ❌ **Removed T005** (token-encryption.ts) - not needed for GitHub App
2. ✅ **Added T010b** (installation-token-cache.ts) - memory cache for tokens
3. ✅ **Added T012b** (setup route) - complete installation setup
4. ✅ **Added T012c** (webhook handler) - handle installation events
5. ✅ **Updated all tasks** to use GitHub App terminology (installation, not OAuth)
6. 📝 **Added DELETE section** - 5 OAuth files to remove
7. 🔒 **Updated security checklist** - removed OAuth token encryption references
8. 📦 **Updated deployment checklist** - GitHub App setup instead of OAuth App
9. 🆕 **Added Phase 9** - Improved GitHub disconnect flow (T200-T212)

**Files to DELETE** (OAuth no longer needed):
- src/lib/server/github-oauth-service.ts
- src/lib/server/token-encryption.ts
- src/app/actions/github-oauth-actions.ts
- src/components/github/github-oauth-dialog.tsx
- src/lib/server/__tests__/token-encryption.test.ts (if exists)

**Next Step**: 
1. Delete OAuth files listed above
2. Implement Phase 9 (Disconnect Flow) → T200-T212 (3 new endpoints, webhook modification, UI updates)
3. Or continue with remaining phases if not yet complete

