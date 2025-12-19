# Add More Repositories Feature - Implementation Guide

**Date**: December 12, 2025  
**Feature**: Allow users to add more repositories from existing GitHub connections  
**Related Tasks**: T022f - T022k in Phase 3  
**Status**: Ready for Implementation

---

## Problem Statement

Currently, users can:
- ✅ Connect a new GitHub account via "Connect Another Account" button
- ✅ Refresh repositories from GitHub API via "Refresh" button
- ❌ **CANNOT** add more repositories from an existing GitHub connection

**Gap**: There's no way to add additional repositories from an already-connected GitHub account without disconnecting and reconnecting.

---

## Solution Overview

Add an "Add More Repositories" link in the repository selector that:
1. Opens GitHub installation settings page in a new window
2. User selects additional repositories on GitHub and clicks "Save"
3. User returns to the app and clicks "Refresh" button
4. New repositories sync from GitHub API and appear in dropdown immediately

---

## User Flow

```
User in RepoSelectionStep
    ↓
Clicks "Add More Repositories" link
    ↓
New window opens: https://github.com/settings/installations/{installationId}
    ↓
User selects additional repos on GitHub
    ↓
User clicks "Save" on GitHub
    ↓
User returns to app
    ↓
User clicks "Refresh" button in repository dropdown
    ↓
System calls listRepositoriesForConnectionAction(connectionId, forceRefresh=true)
    ↓
New repos fetched from GitHub API, synced to DB
    ↓
Dropdown updates with new repositories
```

---

## Implementation Tasks

### Task T022f: Add "Add More Repositories" Link in RepositorySelector

**File**: `src/components/github/repository-selector.tsx`

**Changes**:
1. Add "Add More Repositories" link next to the repository dropdown label
2. Position it near the "Refresh" button for consistency
3. Use `ExternalLink` icon from lucide-react
4. Style as a subtle link (text-xs, text-muted-foreground)

**Example UI**:
```tsx
<div className="flex items-center justify-between">
  <Label htmlFor="repository-select">{label}</Label>
  <div className="flex items-center gap-2">
    {selectedConnection && (
      <>
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={handleAddMoreRepos}
          className="h-auto py-1 px-2 text-xs text-muted-foreground"
        >
          <ExternalLink className="size-3 mr-1" />
          Add More Repositories
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleRefresh}
          disabled={disabled || isPending || isRefreshing}
          className="h-auto py-1 px-2 text-xs"
        >
          <RefreshCw className={`size-3 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </>
    )}
  </div>
</div>
```

**Acceptance Criteria**:
- [x] Link appears next to "Refresh" button
- [x] Only visible when a connection is selected
- [x] Uses ExternalLink icon for clarity
- [x] Consistent styling with other UI elements

---

### Task T022g: Implement Handler to Open GitHub Installation Settings

**File**: `src/components/github/repository-selector.tsx`

**Changes**:
1. Get the `githubInstallationId` for the selected connection
2. Generate the GitHub settings URL: `https://github.com/settings/installations/${installationId}`
3. Open in new window with appropriate window features

**Implementation**:
```tsx
const handleAddMoreRepos = () => {
  if (!selectedConnection) return;
  
  // Get the installation ID from the selected connection
  const connection = connections.find(c => c.id === selectedConnection);
  if (!connection?.githubInstallationId) {
    console.error('No GitHub installation ID found for connection');
    return;
  }
  
  // Generate GitHub installation settings URL
  const githubSettingsUrl = `https://github.com/settings/installations/${connection.githubInstallationId}`;
  
  // Open in new window
  const newWindow = window.open(
    githubSettingsUrl,
    '_blank',
    'width=900,height=700,scrollbars=yes'
  );
  
  if (!newWindow) {
    // Popup blocked - fallback to same window
    window.location.href = githubSettingsUrl;
  }
};
```

**Required Data Changes**:
- Update `Connection` type to include `githubInstallationId` if not already present
- Ensure `getSourceControlConnectionsAction()` returns `githubInstallationId` in connection data

**Acceptance Criteria**:
- [x] Opens correct GitHub installation settings page
- [x] Uses installation ID from selected connection
- [x] Opens in new window (with popup blocked fallback)
- [x] Handles missing installation ID gracefully

---

### Task T022h: Add Visual Guidance in RepoSelectionStep

**File**: `src/components/chat/code-upload/RepoSelectionStep.tsx`

**Changes**:
1. Add an info alert explaining the "Add More Repositories" workflow
2. Show it conditionally when user has connections but may need more repos
3. Use a subtle, non-intrusive design

**Implementation**:
```tsx
{hasConnections && (
  <Alert className="border-primary/20 bg-primary/5 text-xs">
    <Info className="size-3 text-primary" />
    <div className="ml-2">
      <p className="text-xs font-medium">Need a repository that's not listed?</p>
      <p className="text-xs text-muted-foreground mt-0.5">
        Click "Add More Repositories" → Select repos on GitHub → Save → Click "Refresh"
      </p>
    </div>
  </Alert>
)}
```

**Placement**: Between the repository selector and the "Connect Another Account" section

**Acceptance Criteria**:
- [x] Clear, concise guidance (max 2 lines)
- [x] Only shows when user has connections
- [x] Uses Info icon for clarity
- [x] Doesn't clutter the UI

---

### Task T022i: Enhance "Refresh" Button with Tooltip

**File**: `src/components/github/repository-selector.tsx`

**Changes**:
1. Add tooltip to "Refresh" button explaining its purpose
2. Use shadcn Tooltip component
3. Make it clear this syncs from GitHub

**Implementation**:
```tsx
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// In JSX:
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger asChild>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleRefresh}
        disabled={disabled || isPending || isRefreshing}
        className="h-auto py-1 px-2 text-xs"
      >
        <RefreshCw className={`size-3 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
        Refresh
      </Button>
    </TooltipTrigger>
    <TooltipContent>
      <p className="text-xs">Sync newly added repositories from GitHub</p>
    </TooltipContent>
  </Tooltip>
</TooltipProvider>
```

**Acceptance Criteria**:
- [x] Tooltip appears on hover
- [x] Clear explanation of refresh purpose
- [x] Doesn't interfere with button functionality

---

### Task T022j: Store InstallationId in RepositorySelector

**File**: `src/components/github/repository-selector.tsx`

**Changes**:
1. Ensure `githubInstallationId` is included in connection data
2. Update server action to return installation ID
3. Update TypeScript types

**Type Updates** (`src/types/source-control.ts`):
```typescript
export interface Connection {
  id: string;
  userId: string;
  provider: string; // 'github'
  displayName: string; // GitHub username/org
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  githubInstallationId?: string; // GitHub App installation ID (should always be present for GitHub)
  repositoryCount?: number; // Optional: number of repos
}
```

**Server Action Update** (`src/app/actions/source-control-actions.ts`):
```typescript
// In getSourceControlConnectionsAction()
const connectionsWithCount = await Promise.all(
  connections.map(async (conn) => {
    const repos = await getRepositoriesForConnection(conn.id);
    return {
      ...conn,
      repositoryCount: repos.length,
      githubInstallationId: conn.githubInstallationId, // Ensure this is included
    };
  })
);
```

**Acceptance Criteria**:
- [x] Connection data includes `githubInstallationId`
- [x] Type definitions updated
- [x] Server action returns installation ID
- [x] No TypeScript errors

---

### Task T022k: Add Loading State for Refresh Operation

**File**: `src/components/github/repository-selector.tsx`

**Changes**:
1. Update loading message during refresh to be more descriptive
2. Add visual feedback for sync operation
3. Show success/error toast after refresh

**Implementation**:
```tsx
const handleRefresh = async () => {
  if (selectedConnection) {
    setIsRefreshing(true);
    try {
      await loadRepositories(selectedConnection, true);
      
      // Success toast
      toast.success('Repositories synced', {
        description: 'Latest repositories from GitHub are now available',
      });
    } catch (error) {
      // Error toast
      toast.error('Failed to sync repositories', {
        description: error instanceof Error ? error.message : 'Please try again',
      });
    } finally {
      setIsRefreshing(false);
    }
  }
};
```

**Loading State UI**:
```tsx
{isRefreshing && (
  <p className="text-xs text-muted-foreground flex items-center gap-1">
    <Loader2 className="size-3 animate-spin" />
    Syncing repositories from GitHub...
  </p>
)}
```

**Acceptance Criteria**:
- [x] Clear loading message during refresh
- [x] Success toast after successful sync
- [x] Error toast with actionable message on failure
- [x] Loading spinner visible

---

## Testing Checklist

### Happy Path
- [ ] User connects GitHub account
- [ ] User sees initial list of repositories
- [ ] User clicks "Add More Repositories"
- [ ] GitHub settings page opens in new window
- [ ] User selects additional repositories on GitHub
- [ ] User clicks "Save" on GitHub
- [ ] User returns to app
- [ ] User clicks "Refresh" button
- [ ] New repositories appear in dropdown
- [ ] User can select and use new repository

### Edge Cases
- [ ] Popup blocked by browser → fallback to same window works
- [ ] No installation ID found → graceful error handling
- [ ] Refresh while no new repos added → shows existing repos
- [ ] Network error during refresh → clear error message with retry option
- [ ] User has multiple connections → correct installation settings opened for selected connection

### UI/UX
- [ ] "Add More Repositories" link is visible and clickable
- [ ] Tooltip on "Refresh" button is helpful
- [ ] Loading states are clear and non-blocking
- [ ] Success/error toasts provide actionable feedback
- [ ] Visual guidance helps users understand the workflow

---

## Success Metrics

After implementation, users should be able to:
1. ✅ Add repositories from existing GitHub connections without reconnecting
2. ✅ Understand the workflow with minimal confusion
3. ✅ See new repositories in dropdown within 5 seconds of clicking "Refresh"
4. ✅ Use the feature without leaving the main application window open

**Target**: 90%+ of users successfully add repositories from existing connections on first attempt

---

## Related Documentation

- **Spec**: `specs/001-private-repo-support/spec.md` (FR-012 through FR-012d)
- **Plan**: `specs/001-private-repo-support/plan.md` (Phase 5 UI Components)
- **Tasks**: `specs/001-private-repo-support/tasks.md` (Phase 3, Tasks T022f-T022k)
- **GitHub API**: GitHub App Installation Settings URL format

---

## Questions & Answers

**Q: Why not auto-refresh after user returns from GitHub?**  
A: We can't reliably detect when the user has finished modifying settings on GitHub. Manual refresh gives users control and ensures they understand the sync operation.

**Q: Should we add a webhook to auto-sync when repos are added?**  
A: GitHub sends `installation_repositories.added` webhook events. We already handle this in Phase 3 (T012c). The manual refresh is a secondary mechanism for immediate user control.

**Q: What if the user never clicks "Refresh"?**  
A: Webhook events will eventually sync the repositories (usually within seconds). Manual refresh is for immediate feedback and user control.

**Q: Should we show the installation ID in the UI?**  
A: No, it's an implementation detail. Users just need to know they're opening their GitHub installation settings.

---

## Implementation Timeline

**Estimated Effort**: 4-6 hours

- T022f (Add link): 30 minutes
- T022g (Handler): 1 hour (including type updates)
- T022h (Guidance): 30 minutes
- T022i (Tooltip): 30 minutes
- T022j (InstallationId): 1 hour
- T022k (Loading state): 1 hour
- Testing: 1-2 hours

**Dependencies**: None - all tasks use existing infrastructure

**Parallelization**: T022f, T022g, T022i can be done in parallel. T022j is a prerequisite for T022g.

---

## Deployment Notes

1. **No database migrations needed** - installation ID already exists in schema
2. **No environment variable changes** - uses existing GitHub App configuration
3. **Backward compatible** - all changes are additive
4. **No API changes** - uses existing `listRepositoriesForConnectionAction()`

**Ready for production deployment immediately after testing.**
