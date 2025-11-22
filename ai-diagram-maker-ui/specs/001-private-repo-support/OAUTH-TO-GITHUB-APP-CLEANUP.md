# OAuth to GitHub App Cleanup Summary

**Date**: November 17, 2025  
**Branch**: `001-private-repo-support`  
**Status**: ✅ Cleanup Complete

## Overview

Successfully updated the implementation plan from GitHub OAuth to GitHub App installation approach, removing all OAuth-related tasks and files that are no longer needed.

## Key Decision

**No OAuth Support**: Since the project will NOT support OAuth for other providers (GitLab, Bitbucket) in the future, all OAuth-related infrastructure has been removed to simplify the implementation.

## Changes Made

### 1. ✅ Updated tasks.md

**Removed Tasks:**
- ❌ **T005**: Token encryption service (`token-encryption.ts`) - Not needed for GitHub App

**Added Tasks:**
- ✅ **T010b**: Installation token cache (`installation-token-cache.ts`) - Memory cache with 50-min TTL
- ✅ **T012b**: Setup route (`/api/auth/github/setup/route.ts`) - Complete installation setup
- ✅ **T012c**: Webhook handler (`/api/webhook/github/route.ts`) - Handle installation events

**Updated Tasks:**
- All Phase 1-8 tasks updated to use GitHub App terminology (installation, not OAuth)
- All completion criteria updated to reference installation tokens, not OAuth tokens
- All file paths updated to reference `github-app-*` instead of `github-oauth-*`

**Updated Sections:**
- Task summary: 43 total tasks (was 42), 24 can parallelize
- Phase 2: Removed T005, updated all remaining tasks for GitHub App
- Phase 3: Added T012b, T012c for setup and webhooks
- File checklist: Updated to show 21 files (down from 23)
- Security checklist: Removed OAuth token encryption references
- Deployment checklist: Updated for GitHub App setup
- Success metrics: Removed OAuth provider references
- Architecture notes: Simplified to GitHub App only

### 2. ✅ Deleted OAuth Files

**Files Removed:**
- ❌ `src/lib/server/github-oauth-service.ts` - Replaced by `github-app-service.ts`
- ❌ `src/lib/server/token-encryption.ts` - Not needed (no token storage)
- ❌ `src/app/actions/github-oauth-actions.ts` - Replaced by `github-app-actions.ts`
- ❌ `src/components/github/github-oauth-dialog.tsx` - Replaced by `github-app-install-dialog.tsx`

**Note**: Test file `src/lib/server/__tests__/token-encryption.test.ts` was not found (likely never created).

## GitHub App vs OAuth Benefits

### Why GitHub App is Better

1. **Security**: Installation tokens are ephemeral (1-hour TTL), generated on-demand
2. **Simplicity**: No token storage in database, no encryption/decryption logic
3. **Organizations**: Organization admins can install once for entire org
4. **Webhooks**: Automatic synchronization of installation status
5. **Permissions**: Fine-grained repository-level permissions

### What Changed

| Aspect | OAuth (Old) | GitHub App (New) |
|--------|-------------|------------------|
| Authentication | OAuth flow with code exchange | App installation flow |
| Token Storage | Long-lived tokens stored in DB (encrypted) | Installation ID stored, tokens generated on-demand |
| Token Lifespan | Indefinite (with refresh) | 1 hour (ephemeral) |
| Encryption | Required (AES-256-GCM) | Not needed |
| Sync Mechanism | Polling or manual | Webhook-driven |
| Organization Support | Per-user authorization | Organization-level installation |

## Implementation Status

### ✅ Completed
- Updated `tasks.md` with GitHub App approach
- Removed T005 (token encryption)
- Added T010b, T012b, T012c (cache, setup, webhooks)
- Deleted 4 OAuth files
- Updated all task descriptions for GitHub App
- Updated security and deployment checklists
- Updated architecture notes

### ⏳ Still To Do (Implementation)

**Phase 1: Setup (4 tasks)**
- T001: Create GitHub App (not OAuth App)
- T002: Setup private key, webhook secret, environment variables
- T003: Verify database schema (already complete)
- T004: Configure GitHub App permissions and webhook URL

**Phase 2: Core Services (7 tasks)**
- T006-T008: Update Prisma functions for `githubInstallationId`
- T009: Implement `GitHubAppService` (JWT + token generation)
- T010: Update `GitHubAPIService` for installation tokens
- T010b: Implement `InstallationTokenCache` (50-min TTL)
- T011: Update types for GitHub App

**Phase 3+: User Stories (31 tasks)**
- Update all remaining files for GitHub App approach
- Implement installation callback, setup route, webhooks
- Build UI components for installation flow
- Integrate with chat interface
- Settings management
- Testing and polish

## Files Requiring Updates

### Need Replacement (Create New)
- ✅ `github-app-service.ts` (replaces `github-oauth-service.ts`)
- ✅ `github-app-actions.ts` (replaces `github-oauth-actions.ts`)
- ✅ `github-app-install-dialog.tsx` (replaces `github-oauth-dialog.tsx`)
- ⏳ `installation-token-cache.ts` (new)
- ⏳ `github-webhook-service.ts` (new)
- ⏳ `/api/auth/github/setup/route.ts` (new)
- ⏳ `/api/webhook/github/route.ts` (new)

### Need Updates (Existing Files)
- ⏳ `source-control-actions.ts` - Update for installation tokens
- ⏳ `sourceControlFunctions.ts` - Update for `githubInstallationId`
- ⏳ `source-control.ts` (types) - Update for GitHub App types
- ⏳ `repository-selector.tsx` - Update for org/account grouping
- ⏳ `branch-selector.tsx` - Verify (likely OK as-is)
- ⏳ `/api/auth/github/callback/route.ts` - Update for installation callback

## Environment Variables

### Old (OAuth)
```bash
GITHUB_CLIENT_ID=xxx
GITHUB_CLIENT_SECRET=xxx
GITHUB_OAUTH_REDIRECT_URI=xxx
TOKEN_ENCRYPTION_KEY=xxx  # Not needed anymore
```

### New (GitHub App)
```bash
GITHUB_APP_ID=123456
GITHUB_APP_PRIVATE_KEY=LS0tLS...  # Base64 encoded .pem file
GITHUB_APP_WEBHOOK_SECRET=xxx
# TOKEN_ENCRYPTION_KEY removed - not needed
```

## Database Schema

**No changes needed!** The schema already has:
- `SourceControlConnection.githubInstallationId` field
- `SourceControlConnection.accessToken` field (can be left empty for GitHub App)
- All relationships intact

## Next Steps

### Immediate Actions
1. ✅ Delete OAuth files - COMPLETE
2. ✅ Update tasks.md - COMPLETE
3. ⏳ Register GitHub App in GitHub Developer Settings
4. ⏳ Download and Base64-encode private key
5. ⏳ Configure webhook URL (use ngrok for local dev)
6. ⏳ Update `.env.local` with GitHub App credentials

### Implementation Priority
1. **Phase 1** (Setup): Register app, configure environment
2. **Phase 2** (Services): Implement GitHub App services
3. **Phase 3** (API Routes): Implement callback, setup, webhooks
4. **Phase 4** (Actions): Implement server actions
5. **Phase 5** (UI): Build installation flow components

## Testing Strategy

### Removed Tests
- ❌ Token encryption tests - Not needed

### Tests to Implement
- ✅ GitHub App JWT generation
- ✅ Installation token generation
- ✅ Installation token caching (50-min TTL)
- ✅ Webhook signature validation
- ✅ Installation lifecycle (created, deleted, suspended)
- ✅ Repository sync via webhooks

## Migration Notes

### For Existing OAuth Implementations

If any OAuth code was partially implemented:

1. **Find imports**: Search for imports of deleted files
   ```bash
   grep -r "github-oauth-service" src/
   grep -r "github-oauth-actions" src/
   grep -r "github-oauth-dialog" src/
   grep -r "token-encryption" src/
   ```

2. **Replace with GitHub App equivalents**:
   - `github-oauth-service` → `github-app-service`
   - `github-oauth-actions` → `github-app-actions`
   - `github-oauth-dialog` → `github-app-install-dialog`

3. **Update function calls**:
   - `initiateOAuthFlow()` → `initiateGitHubAppInstall()`
   - `handleOAuthCallback()` → `handleInstallationCallback()`
   - `encryptToken()` / `decryptToken()` → Remove (not needed)

## Summary Statistics

**Tasks Removed**: 1 (T005 - token encryption)  
**Tasks Added**: 3 (T010b, T012b, T012c)  
**Files Deleted**: 4 OAuth-related files  
**Files to Create**: 21 (down from 23)  
**Complexity Reduced**: No token encryption, no refresh logic  
**Estimated Time Saved**: 2-3 days (no encryption implementation/testing)

---

**Cleanup Status**: ✅ Complete  
**Implementation Status**: Ready to begin Phase 1  
**Next Command**: Register GitHub App and configure environment variables

**Reference Documents**:
- Updated plan: `specs/001-private-repo-support/plan.md`
- Updated tasks: `specs/001-private-repo-support/tasks.md`
- GitHub App API: `specs/001-private-repo-support/contracts/github-app-api.yaml`
- Webhooks API: `specs/001-private-repo-support/contracts/github-webhooks-api.yaml`

