# Feature Specification: Private Repository Support for Code-to-Diagram Generation

**Feature Branch**: `001-private-repo-support`  
**Created**: November 6, 2025  
**Updated**: November 17, 2025  
**Status**: Draft  
**Input**: User description: "I want to add private git repo support for code to diagram generation."  
**Update**: Changed from OAuth authentication to GitHub App authentication.

## Clarifications

### Session 2025-11-07

- Q: How should branch selection work when generating diagrams from private repositories? → A: Allow users to pick any branch per diagram run

## User Scenarios & Testing *(mandatory)*

### User Story 1 - First-Time Private Repository Connection and Diagram Generation (Priority: P1)

A user wants to generate a diagram from their private GitHub repository code. They currently have no GitHub connections set up. The system guides them through GitHub App installation, repository selection, and workspace association, then generates the diagram.

**Why this priority**: This is the core value proposition - enabling users to generate diagrams from private repositories. Without this, the feature delivers no value.

**Independent Test**: Can be fully tested by clicking the code icon in chat, selecting "Private Repo", completing GitHub App installation flow, selecting a repository, providing code context (files/folders), and verifying diagram generation. Delivers immediate value by generating a diagram from private code.

**Acceptance Scenarios**:

1. **Given** user is in chat interface with no GitHub connection, **When** user clicks code icon and selects "Private Repo" option, **Then** system initiates GitHub App installation flow
2. **Given** user is in GitHub App installation flow, **When** user installs the application on their GitHub account/organization with repository access permissions, **Then** system receives installation ID via webhook and displays user's available repositories
3. **Given** user sees repository list, **When** user selects a repository, **Then** system associates repository with current workspace and proceeds to code selection interface
4. **Given** repository is connected, **When** user specifies files/folders and submits for diagram generation, **Then** system fetches code from private repository and generates diagram using existing code-to-diagram flow
5. **Given** GitHub App installation fails, **When** user cancels or denies installation, **Then** system returns to code option selection with clear error message
6. **Given** user has existing GitHub connection, **When** user wants to use a repository not yet accessible, **Then** user can click "Add More Repositories" link next to the repository dropdown
7. **Given** user clicks "Add More Repositories", **When** GitHub installation settings page opens in new window (https://github.com/settings/installations/{installationId}), **Then** user can select additional repositories and click "Save"
8. **Given** user saves repository changes on GitHub, **When** user returns to the application and clicks "Refresh" button, **Then** system syncs the new repositories from GitHub API and makes them immediately available in the dropdown for selection

---

### User Story 2 - Automatic Repository Reuse with Change Option (Priority: P1)

A user who previously connected a GitHub repository to their workspace clicks the code icon again. The system automatically uses the previously connected repository without requiring re-authentication, but also provides a clear option to change to a different repository if needed.

**Why this priority**: Essential for user experience - users should not need to reconnect on every use, but must have easy access to change repositories when working on different projects. This makes the feature practical for daily use while maintaining flexibility.

**Independent Test**: After completing Story 1, return to chat and click code icon again. System should automatically show code selection interface for the previously connected repository with a visible "Change Repository" option. User can proceed with current repo or switch to different one. Delivers value by streamlining the workflow while providing flexibility.

**Acceptance Scenarios**:

1. **Given** workspace has associated repository, **When** user clicks code icon and selects "Private Repo", **Then** system proceeds directly to code selection interface using saved repository AND displays repository name with "Change Repository" option
2. **Given** user is in code selection interface, **When** user clicks "Change Repository", **Then** system shows repository selection interface allowing user to choose different repository or install app on new account
3. **Given** user is in code selection interface, **When** user specifies different files/folders from same repository, **Then** system generates new diagram using updated code selection
4. **Given** GitHub App installation is revoked or invalid, **When** system attempts to use saved repository, **Then** system prompts user to reinstall the GitHub App

---

### User Story 3 - Change Repository Association (Priority: P2)

A user wants to switch to a different private repository for their workspace, either from the same GitHub account or a different one. The system provides clear options to change or reassociate repositories.

**Why this priority**: Important for flexibility but not critical for initial value delivery. Users may work on multiple projects and need to switch repositories.

**Independent Test**: Can be tested independently by accessing repository change option from chat interface, selecting a different repository (or adding new connection), and verifying the workspace association updates. Delivers value by enabling multi-project workflows.

**Acceptance Scenarios**:

1. **Given** workspace has associated repository, **When** user clicks code icon and views repository info, **Then** system displays "Change Repository" option
2. **Given** user selects "Change Repository", **When** user chooses different repository from same GitHub installation, **Then** system updates workspace association to new repository
3. **Given** user selects "Change Repository", **When** user chooses "Install on Different Account", **Then** system initiates new GitHub App installation flow and displays repositories from new account/organization
4. **Given** repository association is changed, **When** user proceeds with diagram generation, **Then** system uses newly associated repository for code fetching

---

### User Story 4 - Source Control Settings Management (Priority: P2)

A user wants to view and manage all their GitHub connections and see which repositories are associated with which workspaces. They access this through their user profile settings.

**Why this priority**: Important for account management and transparency but not required for core diagram generation functionality.

**Independent Test**: Can be tested by navigating to Profile → Source Control Settings, viewing connections and workspace associations, and performing connection management actions (disconnect, reconnect). Delivers value by providing visibility and control.

**Acceptance Scenarios**:

1. **Given** user is logged in, **When** user navigates to Profile → Source Control Settings, **Then** system displays list of all GitHub App installations with provider name, display name (GitHub account/organization), and installation status
2. **Given** user views installation list, **When** user expands an installation, **Then** system shows all workspaces associated with repositories from that installation
3. **Given** user views installation details, **When** user clicks "Disconnect" on an installation, **Then** system guides user through proper GitHub App uninstallation and removes all data
4. **Given** user uninstalled an installation, **When** user clicks "Install GitHub App", **Then** system initiates GitHub App installation flow to establish new connection
5. **Given** user views workspace associations, **When** user clicks "Change Repository" for a workspace, **Then** system allows repository reassociation from any installed account/organization

---

### User Story 6 - Improved GitHub Disconnect Flow (Priority: P2)

A user wants to properly disconnect their GitHub account by uninstalling the GitHub App and ensuring all data is cleaned up. The system guides them through the GitHub App uninstall process and automatically cleans up database entries when the uninstall is detected.

**Why this priority**: Important for data hygiene and proper app lifecycle management. Prevents orphaned database entries and ensures users actually disconnect at the GitHub level, not just the application level.

**Independent Test**: Can be tested by clicking disconnect on a GitHub connection, following the guided uninstall flow on GitHub, and verifying complete data removal. Delivers value by ensuring clean disconnection.

**Acceptance Scenarios**:

1. **Given** user has a GitHub connection, **When** user clicks "Disconnect" on the connection, **Then** system displays instructions to uninstall the app from GitHub's settings page
2. **Given** user sees disconnect instructions, **When** user clicks "Open GitHub Settings", **Then** system opens GitHub App installation settings in a new window
3. **Given** GitHub settings are open, **When** user uninstalls the app from GitHub, **Then** GitHub sends webhook to application
4. **Given** webhook is received, **When** system processes installation.deleted event, **Then** system completely deletes the connection and all related data (repositories, workspace associations)
5. **Given** user is waiting for disconnect, **When** webhook completes data deletion, **Then** system detects completion via status polling and shows success message
6. **Given** webhook delivery fails or times out (>2 minutes), **When** user is still waiting, **Then** system displays manual cleanup option
7. **Given** manual cleanup option is shown, **When** user clicks "Clean Up Now", **Then** system deletes connection immediately after user confirmation
8. **Given** connection is deleted, **When** user views connections page, **Then** deleted connection no longer appears in the list

---

### User Story 5 - Repository Connection from Workspace Settings (Priority: P3)

A user creating or editing a workspace wants to proactively connect a GitHub repository as part of workspace configuration, before initiating any diagram generation. The connection flow is reusable from workspace management interface.

**Why this priority**: Nice-to-have for workspace setup workflows, but users can connect during first diagram generation. Improves setup experience but not critical.

**Independent Test**: Can be tested by creating/editing a workspace, using the embedded connection flow to connect GitHub and select repository, and verifying the association is saved. Delivers value by enabling proactive workspace setup.

**Acceptance Scenarios**:

1. **Given** user is creating/editing workspace, **When** user opens "Source Control" section in workspace settings, **Then** system displays repository connection interface
2. **Given** user views connection interface, **When** user clicks "Connect GitHub Repository", **Then** system launches same GitHub App installation flow as used in chat interface (reusable component)
3. **Given** GitHub App installation completes successfully, **When** user selects repository from list, **Then** system associates repository with workspace and saves settings
4. **Given** workspace has connected repository, **When** user later clicks code icon in chat, **Then** system automatically uses workspace-associated repository

---

### Edge Cases

- **What happens when GitHub App installation is revoked?** System detects invalid installation during API call via webhook or failed API request, prompts user to reinstall the GitHub App, and maintains workspace association after successful reinstallation
- **What happens when user uninstalls the GitHub App externally?** System receives uninstallation webhook from GitHub, marks installation as inactive, and triggers reinstallation flow on next access attempt
- **What happens when user deletes connected repository on GitHub?** System receives 404 error during fetch, displays clear error message, and prompts user to select different repository
- **What happens when user has no private repositories?** System displays message indicating no private repositories found and suggests checking permissions or using public repository option
- **What happens when multiple workspaces use the same GitHub App installation?** Each workspace maintains its own repository association; uninstalling the GitHub App affects all associated workspaces
- **What happens when user switches workspaces during a session?** System automatically uses the repository associated with the active workspace
- **What happens when network fails during GitHub App installation flow?** System displays connectivity error and provides retry option
- **What happens when user has repositories from multiple GitHub accounts/organizations?** System displays repositories grouped by GitHub App installation, clearly showing which account/organization each repository belongs to

## Requirements *(mandatory)*

### Functional Requirements

#### Authentication & Authorization

- **FR-001**: System MUST support GitHub App installation flow for connecting user GitHub accounts and organizations
- **FR-002**: System MUST request GitHub App permissions for reading repository metadata (list repositories) and reading repository contents
- **FR-003**: System MUST securely store GitHub App installation ID in the SourceControlConnection table (installation access tokens are generated on-demand from installation ID)
- **FR-004**: System MUST detect revoked or invalid installations via webhooks and failed API calls, and prompt users to reinstall the GitHub App
- **FR-005**: System MUST support multiple GitHub App installations per user (for users with multiple GitHub accounts/organizations)

#### Repository Management

- **FR-006**: System MUST fetch and display user's accessible repositories (both public and private) after successful GitHub App installation
- **FR-007**: System MUST store repository metadata in SourceControlRepository table including external ID, full name, default branch, privacy status, and URL
- **FR-008**: System MUST associate one repository per workspace using WorkspaceSourceControlSettings table
- **FR-009**: System MUST persist workspace-repository associations across sessions
- **FR-010**: System MUST allow users to change repository association for a workspace
- **FR-011**: System MUST support repository selection from any installed GitHub account/organization when changing associations
- **FR-012**: System MUST provide "Add More Repositories" link in repository selection interface for existing GitHub connections
- **FR-012a**: When user clicks "Add More Repositories", system MUST open GitHub App installation settings page (https://github.com/settings/installations/{installationId}) in a new window
- **FR-012b**: System MUST provide manual "Refresh" button in repository selector to sync newly added repositories from GitHub after user modifies installation permissions
- **FR-012c**: When user clicks "Refresh", system MUST fetch latest repositories from GitHub API, sync to database, and update the dropdown immediately
- **FR-012d**: System MUST make newly synced repositories immediately available in the repository dropdown after refresh completes

#### Chat Interface Integration

- **FR-013**: System MUST enable "Private Repo" option in code icon dropdown in chat interface
- **FR-014**: System MUST detect if user has repository associated with current workspace when "Private Repo" is selected
- **FR-015**: System MUST automatically use associated repository if available, skipping GitHub App installation flow
- **FR-016**: System MUST initiate GitHub App installation flow if no repository is associated with workspace
- **FR-017**: System MUST display repository information (name, connection account) when showing code selection interface
- **FR-018**: System MUST provide "Change Repository" action when repository is already associated

#### Code Fetching & Diagram Generation

- **FR-020**: System MUST fetch code contents from private repository using installation access token (generated from stored installation ID) and GitHub API
- **FR-021**: System MUST use the same code-to-diagram generation flow as public repositories once code is fetched
- **FR-022**: System MUST handle API rate limits gracefully with appropriate error messages
- **FR-023**: System MUST validate file paths and repository structure before fetching code
- **FR-024**: System MUST let users choose the branch for each diagram run (default branch preselected) and fetch code from that branch without supporting commit SHA input

#### Source Control Settings Page

- **FR-025**: System MUST provide Source Control Settings page accessible from user profile menu
- **FR-026**: System MUST display all GitHub connections with provider name, display name (username), and connection status
- **FR-027**: System MUST show workspace-repository associations for each connection
- **FR-028**: System MUST allow users to disconnect GitHub accounts with proper uninstall guidance
- **FR-029**: System MUST allow users to initiate new GitHub connection from settings page
- **FR-030**: System MUST allow users to change repository associations from settings page

#### GitHub Disconnect Flow

- **FR-031**: System MUST guide users to GitHub App settings page when disconnect is initiated
- **FR-032**: System MUST open GitHub App installation settings in new window with correct installation ID
- **FR-033**: System MUST provide clear step-by-step instructions for uninstalling the app on GitHub
- **FR-034**: System MUST receive and process installation.deleted webhook events from GitHub
- **FR-035**: System MUST completely delete SourceControlConnection records when app is uninstalled (not mark as inactive)
- **FR-036**: System MUST cascade delete all related records (SourceControlRepository, WorkspaceSourceControlSettings) when connection is deleted
- **FR-037**: System MUST provide status polling endpoint that returns 404 when connection is successfully deleted
- **FR-038**: System MUST display success message when disconnect completion is detected
- **FR-039**: System MUST provide manual cleanup option if webhook delivery times out (>2 minutes)
- **FR-040**: System MUST verify user ownership before allowing manual cleanup
- **FR-041**: System MUST handle idempotent deletion (multiple webhook deliveries or manual cleanup after webhook)

#### Reusable Connection Flow

- **FR-042**: System MUST provide reusable GitHub connection component that can be embedded in multiple interfaces
- **FR-043**: System MUST support GitHub connection flow in workspace creation/edit interface
- **FR-044**: System MUST maintain consistent GitHub App installation flow and repository selection UX across all entry points (chat, workspace settings, source control settings)

#### Multi-Provider Extensibility

- **FR-045**: System MUST use provider-agnostic data model to support future source control providers (GitLab, Bitbucket, etc.)
- **FR-046**: System MUST display provider type (currently only "GitHub") in all connection interfaces
- **FR-047**: System MUST structure code to allow easy addition of new source control providers (GitLab, Bitbucket) with minimal changes to core connection logic

#### Error Handling

- **FR-048**: System MUST display clear error messages for GitHub App installation failures (denied installation, canceled flow, network errors)
- **FR-049**: System MUST display clear error messages for repository access failures (deleted repo, revoked installation, network errors)
- **FR-050**: System MUST provide actionable next steps in error messages (retry, change repository, reinstall app)
- **FR-051**: System MUST log all GitHub App installation and API errors for troubleshooting while excluding sensitive token data
- **FR-052**: System MUST handle GitHub App webhook events (installation created, installation deleted, installation suspended) to keep installation status synchronized

### Key Entities

The following entities (already defined in database schema) are used to support this feature:

- **SourceControlConnection**: Represents a user's connection to a source control provider (GitHub). Stores GitHub App installation ID, provider type, user metadata, and connection status. Installation access tokens are generated on-demand from the installation ID. One user can have multiple installations.

- **SourceControlRepository**: Represents a specific repository accessible through a source control connection. Stores repository metadata (external ID, full name, default branch, privacy status, URL) and links to parent connection.

- **WorkspaceSourceControlSettings**: Represents the association between a workspace and a repository. Stores workspace preferences for source control integration including selected repository, branch, storage preferences, and auto-commit settings. One-to-one relationship with workspace.

- **GitHubAppInstallationState**: Temporary state records for CSRF protection during GitHub App installation flow. Each state is unique, tied to a user, and expires after 10 minutes. States are consumed (deleted) after successful validation to prevent replay attacks. Managed via `installationFunctions.ts` in the Prisma layer.

- **Workspace**: Represents a user's workspace context. Each workspace can have one associated repository configuration.

- **Users**: Represents application users who can create multiple source control connections.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can install the GitHub App and select a private repository within 60 seconds of clicking the code icon
- **SC-002**: After initial installation, users can generate diagrams from private repository code with zero additional authentication steps
- **SC-003**: Users can switch between different private repositories for a workspace in under 30 seconds
- **SC-004**: System successfully handles installation revocation and reinstallation without losing workspace associations
- **SC-005**: Users can view all their GitHub App installations and associated workspaces on a single settings page
- **SC-006**: System supports the same diagram generation success rate for private repositories as public repositories (>95%)
- **SC-007**: GitHub App installation flow completes successfully for 95% of users who reach the GitHub installation page
- **SC-008**: Error messages result in successful user recovery actions (retry, reinstall) in 80% of error scenarios
- **SC-009**: Repository connection flow can be reused in at least 2 different interfaces (chat and workspace settings) without code duplication
- **SC-010**: System architecture supports adding new source control providers (GitLab, Bitbucket) without modifying core connection or diagram generation logic
- **SC-011**: Users can complete GitHub disconnect flow in under 60 seconds from clicking disconnect to completion
- **SC-012**: GitHub App uninstall webhook delivery success rate exceeds 99%
- **SC-013**: Zero orphaned database records after disconnect (no SourceControlConnection, SourceControlRepository, or WorkspaceSourceControlSettings remain)
- **SC-014**: Manual cleanup fallback is used in less than 5% of disconnect attempts
- **SC-015**: Disconnect flow provides clear user feedback at each step with no confusion about status

