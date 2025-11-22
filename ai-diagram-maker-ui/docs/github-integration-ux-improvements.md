# GitHub Integration UX Improvements

## Overview

This document describes the UX improvements made to the GitHub repository selection flow in the Code Upload Dialog to provide a more streamlined, intuitive experience.

## Problems Addressed

### 1. Confusing Multi-Modal Experience
**Problem:** The repository selection used nested modals (GitHub App Install Dialog on top of Repository Selector Dialog on top of Code Upload Dialog), creating visual confusion and poor UX.

**Solution:** Integrated repository selection as a dedicated step in the main Code Upload Dialog flow, eliminating nested modals.

### 2. Auto-Selection Without User Choice
**Problem:** When a workspace had a previously associated repository, it was automatically selected with no way for users to change it.

**Solution:** Added a repository selection step that pre-selects the previously used repository but allows users to easily change it via a dropdown.

### 3. Theme Inconsistency
**Problem:** The GitHub App Install Dialog used hardcoded colors (e.g., `text-green-600`) and styling that didn't align with the application's design system.

**Solution:** Redesigned the dialog to use theme variables (`text-primary`, `bg-muted`, etc.) and simplified the content for better alignment with the app's aesthetic.

## Implementation Details

### New Step: Repository Selection

Added a new `repo-selection` step to the Code Upload Dialog flow:

**Flow (Private Repositories):**
```
repo-type → repo-selection → repo-url → file-selection → diagram-config
```

**Flow (Public Repositories):**
```
repo-type → repo-url → file-selection → diagram-config
```

### Components

#### RepoSelectionStep Component
**Location:** `src/components/chat/code-upload/RepoSelectionStep.tsx`

**Features:**
- Inline repository selector with pre-selection support
- Clear visual hierarchy using theme colors
- Option to connect additional GitHub accounts
- Error handling with consistent alert styling
- Automatic workspace association on selection

**Props:**
```typescript
interface RepoSelectionStepProps {
  selectedRepositoryId: string | undefined;
  onRepositorySelect: (repoId: string, repository: Repository) => void;
  workspaceId?: string;
  error?: string;
}
```

#### Updated CodeUploadDialog
**Location:** `src/components/chat/CodeUploadDialog.tsx`

**Key Changes:**
1. Added `repo-selection` to the step flow
2. Removed nested modal dialogs
3. Pre-loads workspace repository association
4. Allows users to change repository selection
5. Simplified state management

#### Improved GitHubAppInstallDialog
**Location:** `src/components/github/github-app-install-dialog.tsx`

**Design Improvements:**
- Compact layout (480px max width vs 500px)
- Uses theme colors consistently (`text-primary` instead of `text-green-600`)
- Simplified feature list with better visual hierarchy
- Cleaner info cards using `bg-card` and `bg-muted/50`
- Improved button text ("Connect Account" instead of "Install GitHub App")
- Streamlined copy for clarity

### User Experience Flow

#### For Users with Previous Repository Selection

1. Select "Private" repository type
2. See repository selection step with previously used repo pre-selected
3. Options:
   - Click "Next" to continue with the same repository
   - Select a different repository from the dropdown
   - Click "Connect Another Account" to add a new GitHub connection

#### For Users Without Previous Selection

1. Select "Private" repository type
2. See repository selection step with empty dropdown
3. Options:
   - Select a repository from connected accounts (if any)
   - Click "Connect Another Account" to install GitHub App

#### For Public Repositories

1. Select "Public" repository type
2. Proceed directly to URL input (unchanged behavior)

## Benefits

### 1. Single Modal Experience
- All steps contained within one dialog
- Clear visual progress through the flow
- No confusing modal stacking

### 2. User Control
- Previously used repositories are suggested, not enforced
- Easy to switch between repositories
- Clear path to connect additional accounts

### 3. Consistent Design
- All colors use theme variables
- Consistent spacing and typography
- Aligned with Shadcn UI components
- Professional, polished appearance

### 4. Better Accessibility
- Clearer step progression
- Better error messaging
- Consistent interactive elements
- Proper ARIA relationships (single modal)

## Technical Implementation

### State Management

```typescript
// Repository selection state
const [selectedRepositoryId, setSelectedRepositoryId] = useState<string | undefined>(undefined);
const [repositoryUrl, setRepositoryUrl] = useState("");
const [isCheckingAssociation, setIsCheckingAssociation] = useState(false);
```

### Pre-Selection Logic

When "private" repository type is selected:
```typescript
// Check workspace association
const result = await getWorkspaceSourceControlSettingsAction(workspaceId);

// Pre-select if association exists
if (result.data?.repository) {
  setSelectedRepositoryId(result.data.repository.id);
  setRepositoryUrl(`https://github.com/${result.data.repository.fullName}`);
}

// Always show selection step (user can change)
setStep("repo-selection");
```

### Repository Selection Handler

```typescript
const handleRepositorySelect = async (repoId: string, repository: Repository) => {
  // Update local state
  setSelectedRepositoryId(repoId);
  setRepositoryUrl(`https://github.com/${repository.fullName}`);

  // Associate with workspace (persistent)
  if (workspaceId) {
    await associateRepositoryWithWorkspaceAction(workspaceId, repoId);
  }
};
```

## Testing Checklist

- [ ] Private repo flow with no previous selection
- [ ] Private repo flow with previous selection
- [ ] Changing repository selection
- [ ] Connecting additional GitHub accounts
- [ ] Public repo flow (unchanged)
- [ ] Error handling for failed associations
- [ ] Error handling for GitHub App installation failures
- [ ] Back button navigation through all steps
- [ ] Theme consistency in light/dark modes

## Future Enhancements

1. **Quick Repository Switcher:** Add a quick switcher in the file selection step to change repositories without going back
2. **Recent Repositories:** Show a list of recently used repositories for quick access
3. **Repository Favorites:** Allow users to favorite frequently used repositories
4. **Branch Selection Memory:** Remember the last selected branch per repository

## Related Files

- `src/components/chat/CodeUploadDialog.tsx` - Main dialog component
- `src/components/chat/code-upload/RepoSelectionStep.tsx` - New step component
- `src/components/github/github-app-install-dialog.tsx` - Improved install dialog
- `src/components/github/repository-selector.tsx` - Repository dropdown (unchanged)
- `src/app/actions/source-control-actions.ts` - Server actions for associations

## Migration Notes

No breaking changes. The API surface remains the same:
- `CodeUploadDialog` props unchanged
- Existing workspace associations are honored
- Previous repository selections are automatically loaded

