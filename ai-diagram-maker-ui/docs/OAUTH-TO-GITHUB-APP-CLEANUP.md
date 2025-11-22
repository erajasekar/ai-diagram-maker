# OAuth to GitHub App Migration - Cleanup Summary

**Date**: November 17, 2025  
**Branch**: `001-private-repo-support`  
**Status**: ✅ Completed - Build Errors Resolved

---

## Problem Statement

The project transitioned from GitHub OAuth to GitHub App installation approach, but the old OAuth implementation files were already deleted while code was still importing them, causing build errors:

```
./src/components/chat/CodeUploadDialog.tsx
Module not found: Can't resolve '@/components/github/github-oauth-dialog'

./src/app/actions/source-control-actions.ts
Module not found: Can't resolve '@/lib/server/token-encryption'
```

---

## Files Modified

### 1. `/src/components/chat/CodeUploadDialog.tsx`
**Changes**:
- ❌ Removed import of `GitHubOAuthDialog` (deleted file)
- ✅ Added TODO comment for `GitHubAppInstallDialog` (Task T019)
- 🔧 Commented out OAuth dialog state (`showOAuthDialog`)
- 🔧 Updated private repo flow to show "not yet implemented" error
- 📝 Added implementation notes referencing Tasks T012, T013

**Impact**: Private repository selection will show error message until GitHub App installation is implemented (Phase 3).

---

### 2. `/src/app/actions/source-control-actions.ts`
**Changes**:
- ❌ Removed import of `decryptToken` from deleted `token-encryption` module
- ❌ Commented out imports from `github-api-service` (will need installation token approach)
- 🔧 Modified `listRepositoriesForConnectionAction()` to return "not implemented" error
- 🔧 Modified `listBranchesForRepositoryAction()` to return "not implemented" error
- 📝 Preserved original OAuth code in comments for reference
- 📝 Added TODO notes referencing Tasks T009, T010

**Impact**: Repository and branch listing will not work until GitHub App services are implemented (Phase 2).

---

### 3. `/src/app/api/auth/github/callback/route.ts`
**Changes**:
- ❌ Removed import of `handleOAuthCallback` and `validateOAuthState` (deleted functions)
- ❌ Removed unused import of `config`
- 🔧 Replaced OAuth callback logic with GitHub App installation callback skeleton
- 🔧 Updated to expect `installation_id` and `setup_action` parameters (not `code`)
- 📝 Added comprehensive implementation plan in comments
- 📝 Added TODO notes referencing Tasks T012, T012b, T014

**Impact**: GitHub callback will show "not implemented" error until installation handler is created (Phase 3).

---

### 4. `/src/components/github/index.ts`
**Changes**:
- ❌ Removed export of `GitHubOAuthDialog` (deleted component)
- ✅ Added TODO comment for `GitHubAppInstallDialog` (Task T019)
- 📝 Updated module documentation to reference "GitHub App installation"

**Impact**: No breaking changes - only exports were removed.

---

## Design Transition: OAuth → GitHub App

| Aspect | OAuth (Old) | GitHub App (New) |
|--------|------------|------------------|
| **Authentication** | User authorizes with code exchange | User installs app on account/org |
| **Token Storage** | Encrypted in database (`accessToken`) | Not stored (generated on-demand) |
| **Token Type** | Long-lived user token | Short-lived installation token (1hr) |
| **Token Generation** | One-time exchange | Generated from installation ID + private key |
| **Security** | AES-256-GCM encryption | JWT signing with private key |
| **Scope** | User-level access | Installation-level (fine-grained permissions) |
| **Sync** | Manual refresh | Webhook-driven (automatic) |
| **Callback Parameters** | `code`, `state` | `installation_id`, `setup_action`, `state` |
| **Callback Flow** | Exchange code → Store token → Redirect | Validate → Redirect to setup → Generate token → Sync repos |

---

## Deleted Files (from Previous Implementation)

These files were **already deleted** before this cleanup:

1. ❌ `src/lib/server/github-oauth-service.ts` - OAuth flow implementation
2. ❌ `src/lib/server/token-encryption.ts` - AES-256-GCM encryption (not needed)
3. ❌ `src/app/actions/github-oauth-actions.ts` - OAuth server actions
4. ❌ `src/components/github/github-oauth-dialog.tsx` - OAuth dialog component
5. ❌ `src/lib/server/__tests__/token-encryption.test.ts` - Encryption tests (if existed)

---

## Files to Create (Next Steps)

### Phase 2: Core Services (Tasks T006-T011)
- [ ] `src/lib/server/github-app-service.ts` - JWT generation, installation token management (Task T009)
- [ ] `src/lib/server/installation-token-cache.ts` - Memory cache for tokens (Task T010b)
- [ ] Update `src/lib/server/github-api-service.ts` - Use installation tokens (Task T010)
- [ ] Update `src/prisma/sourceControlFunctions.ts` - Support `githubInstallationId` (Tasks T006-T008)
- [ ] Update `src/types/source-control.ts` - GitHub App types (Task T011)

### Phase 3: Installation Flow (Tasks T012-T022)
- [ ] Implement `src/app/api/auth/github/callback/route.ts` - Installation callback (Task T012)
- [ ] Create `src/app/api/auth/github/setup/route.ts` - Setup route (Task T012b)
- [ ] Create `src/app/api/webhook/github/route.ts` - Webhook handler (Task T012c)
- [ ] Create `src/components/github/github-app-install-dialog.tsx` - Installation dialog (Task T019)
- [ ] Update `src/app/actions/source-control-actions.ts` - Re-enable repository and branch actions (Tasks T015-T018)

---

## Build Status

### Before Cleanup ❌
```
Failed to compile.

./src/components/chat/CodeUploadDialog.tsx
Module not found: Can't resolve '@/components/github/github-oauth-dialog'

./src/app/actions/source-control-actions.ts
Module not found: Can't resolve '@/lib/server/token-encryption'
```

### After Cleanup ✅
```
✓ Compiled successfully in 12.4s
✓ Linting and checking validity of types
✓ Collecting page data
✓ Generating static pages (19/19)
✓ Finalizing page optimization
✓ Build completed successfully
```

**Warnings** (expected):
- Unused imports in `source-control-actions.ts` (commented out, will be used in Phase 2)
- Unused eslint-disable in `DiagramChatPage.tsx` (unrelated)

---

## Testing Recommendations

### Immediate Testing (Post-Cleanup)
1. ✅ Verify build succeeds: `npm run build`
2. ✅ Verify no import errors
3. ⚠️ Private repo selection will show "not yet implemented" error (expected)
4. ⚠️ Repository/branch listing will show error (expected)

### Phase 2 Testing (After Services Implementation)
1. Verify JWT generation from private key
2. Verify installation token generation (50-min TTL)
3. Verify installation token caching works
4. Verify GitHub API calls work with installation tokens

### Phase 3 Testing (After Installation Flow)
1. Complete GitHub App installation flow
2. Verify installation ID stored in database
3. Verify repositories synced
4. Verify webhook signature validation
5. Generate diagram from private repository

---

## Database Schema Status

✅ **No changes needed** - Schema already supports GitHub App approach:

```prisma
model SourceControlConnection {
  id                    String   @id @default(cuid())
  userId                String
  provider              String   // "github"
  displayName           String   // GitHub account/org name
  accessToken           String   // Will store dummy value (not used)
  githubInstallationId  String?  // ← Key field for GitHub App
  isActive              Boolean  @default(true)
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
  
  // Relations
  repositories          SourceControlRepository[]
}
```

**Note**: `accessToken` field exists but won't be used in GitHub App approach (can store empty/dummy value for backwards compatibility).

---

## Environment Variables Required

### GitHub App Setup (Phase 1 - Tasks T001-T004)

```bash
# GitHub App credentials
GITHUB_APP_ID=123456                    # From GitHub App settings
GITHUB_APP_PRIVATE_KEY=<base64-string> # Base64-encoded .pem file
GITHUB_APP_WEBHOOK_SECRET=<random>     # For webhook signature validation

# OAuth variables (can be removed)
# GITHUB_CLIENT_ID=... (no longer needed)
# GITHUB_CLIENT_SECRET=... (no longer needed)
# TOKEN_ENCRYPTION_KEY=... (no longer needed)
```

**Setup Steps**:
1. Create GitHub App in Developer Settings
2. Download private key (.pem file)
3. Convert to Base64: `cat private-key.pem | base64`
4. Generate webhook secret: `openssl rand -hex 32`
5. Add to `.env.local`

---

## Key Differences: Implementation Approach

### OAuth Approach (Old)
```typescript
// 1. User clicks "Connect GitHub"
initiateGitHubOAuthAction() // Generate OAuth URL

// 2. GitHub redirects back with code
handleOAuthCallback(code) {
  // Exchange code for token
  const token = await exchangeCodeForToken(code)
  
  // Encrypt and store token
  const encrypted = encryptToken(token)
  await createConnection({ accessToken: encrypted })
}

// 3. Use stored token
const token = decryptToken(connection.accessToken)
await githubAPI(token)
```

### GitHub App Approach (New)
```typescript
// 1. User clicks "Install GitHub App"
initiateGitHubAppInstallAction() // Generate installation URL

// 2. GitHub redirects back with installation_id
handleInstallationCallback(installation_id) {
  // Store installation ID (not token!)
  await createConnection({ githubInstallationId: installation_id })
}

// 3. Generate token on-demand
const installationToken = await generateInstallationToken(
  connection.githubInstallationId
)
await githubAPI(installationToken) // 1-hour validity
```

---

## Next Steps (Implementation Order)

### ✅ Completed
- [x] Clean up OAuth imports
- [x] Update callback route skeleton
- [x] Add TODO comments with task references
- [x] Verify build succeeds

### 🔄 In Progress - Phase 1 (Setup)
- [ ] **T001**: Create GitHub App in Developer Settings
- [ ] **T002**: Convert private key to Base64, add environment variables
- [ ] **T003**: Verify database schema (already done ✓)
- [ ] **T004**: Configure GitHub App permissions and webhook URL

### ⏳ Upcoming - Phase 2 (Core Services)
- [ ] **T006-T008**: Update Prisma functions for `githubInstallationId`
- [ ] **T009**: Implement `GitHubAppService` (JWT, installation tokens)
- [ ] **T010**: Update `GitHubAPIService` for installation tokens
- [ ] **T010b**: Implement `InstallationTokenCache`
- [ ] **T011**: Add GitHub App types

### ⏳ Upcoming - Phase 3 (Installation Flow)
- [ ] **T012**: Implement installation callback route
- [ ] **T012b**: Implement setup route
- [ ] **T012c**: Implement webhook handler
- [ ] **T013**: Implement `initiateGitHubAppInstallAction()`
- [ ] **T014**: Add CSRF state management
- [ ] **T015-T018**: Repository and branch selection actions
- [ ] **T019**: Create `GitHubAppInstallDialog` component
- [ ] **T020-T022**: Repository/branch selectors, chat integration

---

## References

- **Spec**: `specs/001-private-repo-support/plan.md`
- **Tasks**: `specs/001-private-repo-support/tasks.md`
- **Data Model**: `specs/001-private-repo-support/data-model.md`
- **GitHub App vs OAuth**: `specs/001-private-repo-support/GITHUB-APP-UPDATE-SUMMARY.md`
- **API Contracts**: 
  - `specs/001-private-repo-support/contracts/github-app-api.yaml`
  - `specs/001-private-repo-support/contracts/github-webhooks-api.yaml`

---

## Summary

✅ **Cleanup Completed Successfully**

- Build errors resolved
- OAuth references removed
- TODO comments added with task IDs
- Implementation path clearly documented
- Database schema verified (no migrations needed)
- Ready to proceed with Phase 1 (GitHub App setup)

**Current State**: Codebase is stable but private repository features are disabled until GitHub App services are implemented (Phases 2-3).

**Next Action**: Complete Phase 1 setup (Tasks T001-T004) to create GitHub App and configure environment variables.

