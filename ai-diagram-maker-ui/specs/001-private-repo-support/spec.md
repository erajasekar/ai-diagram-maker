# Feature Specification: Private Repository Support for Code-to-Diagram Generation

**Feature Branch**: `001-private-repo-support`  
**Created**: November 6, 2025  
**Status**: Draft  
**Input**: User description: "I want to add private git repo support for code to diagram generation."

## Clarifications

### Session 2025-11-07

- Q: How should branch selection work when generating diagrams from private repositories? → A: Allow users to pick any branch per diagram run

## User Scenarios & Testing *(mandatory)*

### User Story 1 - First-Time Private Repository Connection and Diagram Generation (Priority: P1)

A user wants to generate a diagram from their private GitHub repository code. They currently have no GitHub connections set up. The system guides them through OAuth authentication, repository selection, and workspace association, then generates the diagram.

**Why this priority**: This is the core value proposition - enabling users to generate diagrams from private repositories. Without this, the feature delivers no value.

**Independent Test**: Can be fully tested by clicking the code icon in chat, selecting "Private Repo", completing OAuth flow, selecting a repository, providing code context (files/folders), and verifying diagram generation. Delivers immediate value by generating a diagram from private code.

**Acceptance Scenarios**:

1. **Given** user is in chat interface with no GitHub connection, **When** user clicks code icon and selects "Private Repo" option, **Then** system initiates GitHub OAuth flow
2. **Given** user is in OAuth flow, **When** user authorizes application with repository list and read permissions, **Then** system receives access token and displays user's available repositories
3. **Given** user sees repository list, **When** user selects a repository, **Then** system associates repository with current workspace and proceeds to code selection interface
4. **Given** repository is connected, **When** user specifies files/folders and submits for diagram generation, **Then** system fetches code from private repository and generates diagram using existing code-to-diagram flow
5. **Given** OAuth authorization fails, **When** user cancels or denies permissions, **Then** system returns to code option selection with clear error message

---

### User Story 2 - Automatic Repository Reuse with Change Option (Priority: P1)

A user who previously connected a GitHub repository to their workspace clicks the code icon again. The system automatically uses the previously connected repository without requiring re-authentication, but also provides a clear option to change to a different repository if needed.

**Why this priority**: Essential for user experience - users should not need to reconnect on every use, but must have easy access to change repositories when working on different projects. This makes the feature practical for daily use while maintaining flexibility.

**Independent Test**: After completing Story 1, return to chat and click code icon again. System should automatically show code selection interface for the previously connected repository with a visible "Change Repository" option. User can proceed with current repo or switch to different one. Delivers value by streamlining the workflow while providing flexibility.

**Acceptance Scenarios**:

1. **Given** workspace has associated repository, **When** user clicks code icon and selects "Private Repo", **Then** system proceeds directly to code selection interface using saved repository AND displays repository name with "Change Repository" option
2. **Given** user is in code selection interface, **When** user clicks "Change Repository", **Then** system shows repository selection interface allowing user to choose different repository or connect new account
3. **Given** user is in code selection interface, **When** user specifies different files/folders from same repository, **Then** system generates new diagram using updated code selection
4. **Given** access token has expired, **When** system attempts to use saved repository, **Then** system prompts user to re-authenticate via OAuth

---

### User Story 3 - Change Repository Association (Priority: P2)

A user wants to switch to a different private repository for their workspace, either from the same GitHub account or a different one. The system provides clear options to change or reassociate repositories.

**Why this priority**: Important for flexibility but not critical for initial value delivery. Users may work on multiple projects and need to switch repositories.

**Independent Test**: Can be tested independently by accessing repository change option from chat interface, selecting a different repository (or adding new connection), and verifying the workspace association updates. Delivers value by enabling multi-project workflows.

**Acceptance Scenarios**:

1. **Given** workspace has associated repository, **When** user clicks code icon and views repository info, **Then** system displays "Change Repository" option
2. **Given** user selects "Change Repository", **When** user chooses different repository from same GitHub connection, **Then** system updates workspace association to new repository
3. **Given** user selects "Change Repository", **When** user chooses "Connect Different Account", **Then** system initiates new OAuth flow and displays repositories from new account
4. **Given** repository association is changed, **When** user proceeds with diagram generation, **Then** system uses newly associated repository for code fetching

---

### User Story 4 - Source Control Settings Management (Priority: P2)

A user wants to view and manage all their GitHub connections and see which repositories are associated with which workspaces. They access this through their user profile settings.

**Why this priority**: Important for account management and transparency but not required for core diagram generation functionality.

**Independent Test**: Can be tested by navigating to Profile → Source Control Settings, viewing connections and workspace associations, and performing connection management actions (disconnect, reconnect). Delivers value by providing visibility and control.

**Acceptance Scenarios**:

1. **Given** user is logged in, **When** user navigates to Profile → Source Control Settings, **Then** system displays list of all GitHub connections with provider name, display name (GitHub username), and connection status
2. **Given** user views connection list, **When** user expands a connection, **Then** system shows all workspaces associated with repositories from that connection
3. **Given** user views connection details, **When** user clicks "Disconnect" on a connection, **Then** system confirms action and removes connection (affecting all associated workspaces)
4. **Given** user disconnected a connection, **When** user clicks "Reconnect GitHub", **Then** system initiates OAuth flow to establish new connection
5. **Given** user views workspace associations, **When** user clicks "Change Repository" for a workspace, **Then** system allows repository reassociation from any connected account

---

### User Story 5 - Repository Connection from Workspace Settings (Priority: P3)

A user creating or editing a workspace wants to proactively connect a GitHub repository as part of workspace configuration, before initiating any diagram generation. The connection flow is reusable from workspace management interface.

**Why this priority**: Nice-to-have for workspace setup workflows, but users can connect during first diagram generation. Improves setup experience but not critical.

**Independent Test**: Can be tested by creating/editing a workspace, using the embedded connection flow to connect GitHub and select repository, and verifying the association is saved. Delivers value by enabling proactive workspace setup.

**Acceptance Scenarios**:

1. **Given** user is creating/editing workspace, **When** user opens "Source Control" section in workspace settings, **Then** system displays repository connection interface
2. **Given** user views connection interface, **When** user clicks "Connect GitHub Repository", **Then** system launches same OAuth flow as used in chat interface (reusable component)
3. **Given** OAuth completes successfully, **When** user selects repository from list, **Then** system associates repository with workspace and saves settings
4. **Given** workspace has connected repository, **When** user later clicks code icon in chat, **Then** system automatically uses workspace-associated repository

---

### Edge Cases

- **What happens when access token expires?** System detects expired/invalid token during API call, prompts user to re-authenticate via OAuth, and maintains workspace association after successful re-authentication
- **What happens when user revokes OAuth permissions externally?** System treats this as expired token - next API call fails, triggers re-authentication flow
- **What happens when user deletes connected repository on GitHub?** System receives 404 error during fetch, displays clear error message, and prompts user to select different repository
- **What happens when user has no private repositories?** System displays message indicating no private repositories found and suggests checking permissions or using public repository option
- **What happens when multiple workspaces use the same GitHub connection?** Each workspace maintains its own repository association; disconnecting the GitHub account affects all associated workspaces
- **What happens when user switches workspaces during a session?** System automatically uses the repository associated with the active workspace
- **What happens when network fails during OAuth flow?** System displays connectivity error and provides retry option
- **What happens when user has repositories from multiple GitHub accounts?** System displays repositories grouped by GitHub connection, clearly showing which account each repository belongs to

## Requirements *(mandatory)*

### Functional Requirements

#### Authentication & Authorization

- **FR-001**: System MUST support GitHub OAuth 2.0 authentication flow for connecting user GitHub accounts
- **FR-002**: System MUST request OAuth scopes for reading repository metadata (list repositories) and reading repository contents
- **FR-003**: System MUST securely store access tokens and refresh tokens encrypted at application level using the SourceControlConnection table
- **FR-004**: System MUST detect expired or invalid access tokens and prompt users to re-authenticate
- **FR-005**: System MUST support multiple GitHub connections per user (for users with multiple GitHub accounts)

#### Repository Management

- **FR-006**: System MUST fetch and display user's accessible repositories (both public and private) after successful OAuth authentication
- **FR-007**: System MUST store repository metadata in SourceControlRepository table including external ID, full name, default branch, privacy status, and URL
- **FR-008**: System MUST associate one repository per workspace using WorkspaceSourceControlSettings table
- **FR-009**: System MUST persist workspace-repository associations across sessions
- **FR-010**: System MUST allow users to change repository association for a workspace
- **FR-011**: System MUST support repository selection from any connected GitHub account when changing associations

#### Chat Interface Integration

- **FR-012**: System MUST enable "Private Repo" option in code icon dropdown in chat interface
- **FR-013**: System MUST detect if user has repository associated with current workspace when "Private Repo" is selected
- **FR-014**: System MUST automatically use associated repository if available, skipping OAuth flow
- **FR-015**: System MUST initiate OAuth flow if no repository is associated with workspace
- **FR-016**: System MUST display repository information (name, connection account) when showing code selection interface
- **FR-017**: System MUST provide "Change Repository" action when repository is already associated

#### Code Fetching & Diagram Generation

- **FR-018**: System MUST fetch code contents from private repository using stored access token and GitHub API
- **FR-019**: System MUST use the same code-to-diagram generation flow as public repositories once code is fetched
- **FR-020**: System MUST handle API rate limits gracefully with appropriate error messages
- **FR-021**: System MUST validate file paths and repository structure before fetching code
- **FR-022**: System MUST let users choose the branch for each diagram run (default branch preselected) and fetch code from that branch without supporting commit SHA input

#### Source Control Settings Page

- **FR-023**: System MUST provide Source Control Settings page accessible from user profile menu
- **FR-024**: System MUST display all GitHub connections with provider name, display name (username), and connection status
- **FR-025**: System MUST show workspace-repository associations for each connection
- **FR-026**: System MUST allow users to disconnect GitHub accounts with confirmation dialog
- **FR-027**: System MUST allow users to initiate new GitHub connection from settings page
- **FR-028**: System MUST allow users to change repository associations from settings page

#### Reusable Connection Flow

- **FR-029**: System MUST provide reusable GitHub connection component that can be embedded in multiple interfaces
- **FR-030**: System MUST support GitHub connection flow in workspace creation/edit interface
- **FR-031**: System MUST maintain consistent OAuth flow and repository selection UX across all entry points (chat, workspace settings, source control settings)

#### Multi-Provider Extensibility

- **FR-032**: System MUST use provider-agnostic data model to support future source control providers (GitLab, Bitbucket, etc.)
- **FR-033**: System MUST display provider type (currently only "GitHub") in all connection interfaces
- **FR-034**: System MUST structure code to allow easy addition of new OAuth providers with minimal changes to core connection logic

#### Error Handling

- **FR-035**: System MUST display clear error messages for OAuth failures (denied permissions, canceled flow, network errors)
- **FR-036**: System MUST display clear error messages for repository access failures (deleted repo, revoked permissions, network errors)
- **FR-037**: System MUST provide actionable next steps in error messages (retry, change repository, reconnect)
- **FR-038**: System MUST log all OAuth and API errors for troubleshooting while excluding sensitive token data

### Key Entities

The following entities (already defined in database schema) are used to support this feature:

- **SourceControlConnection**: Represents a user's connection to a source control provider (GitHub). Stores OAuth tokens (encrypted), provider type, user metadata, and connection status. One user can have multiple connections.

- **SourceControlRepository**: Represents a specific repository accessible through a source control connection. Stores repository metadata (external ID, full name, default branch, privacy status, URL) and links to parent connection.

- **WorkspaceSourceControlSettings**: Represents the association between a workspace and a repository. Stores workspace preferences for source control integration including selected repository, branch, storage preferences, and auto-commit settings. One-to-one relationship with workspace.

- **Workspace**: Represents a user's workspace context. Each workspace can have one associated repository configuration.

- **Users**: Represents application users who can create multiple source control connections.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can connect their GitHub account and select a private repository within 60 seconds of clicking the code icon
- **SC-002**: After initial connection, users can generate diagrams from private repository code with zero additional authentication steps
- **SC-003**: Users can switch between different private repositories for a workspace in under 30 seconds
- **SC-004**: System successfully handles token expiration and re-authentication without losing workspace associations
- **SC-005**: Users can view all their GitHub connections and associated workspaces on a single settings page
- **SC-006**: System supports the same diagram generation success rate for private repositories as public repositories (>95%)
- **SC-007**: OAuth flow completes successfully for 95% of users who reach the GitHub authorization page
- **SC-008**: Error messages result in successful user recovery actions (retry, reconnect) in 80% of error scenarios
- **SC-009**: Repository connection flow can be reused in at least 2 different interfaces (chat and workspace settings) without code duplication
- **SC-010**: System architecture supports adding new source control providers (GitLab, Bitbucket) without modifying core connection or diagram generation logic

