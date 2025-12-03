# Phase 6 Reorganization Summary

**Date**: December 3, 2025  
**Feature**: Private Repository Support (001-private-repo-support)  
**Type**: Design Improvement & Task Reorganization

---

## Overview

Phase 6 (Connection Management) has been completely reorganized to replace the old soft-delete disconnect implementation with a proper GitHub App uninstall flow. The improved design from the former Phase 9 has been merged into Phase 6, and Phase 9 has been eliminated.

---

## Problem with Old Implementation

The original Phase 6 implementation (completed November 22, 2025) had a flawed disconnect design:

### Issues
1. **Soft Delete**: Set `isActive = false` instead of actually deleting records
2. **No GitHub Uninstall**: Users could "disconnect" without uninstalling the app on GitHub
3. **Orphaned Records**: Connection, repositories, and workspace settings remained in database
4. **Data Hygiene**: No guarantee of complete cleanup
5. **User Confusion**: Simple confirmation dialog didn't reflect the proper disconnect process

### What Was Implemented (Old Design)
- `DisconnectConnectionDialog` - Simple confirmation dialog
- `disconnectSourceControlConnectionAction()` - Used `deactivateSourceControlConnection()`
- Webhook handler - Used soft delete on `installation.deleted` event
- Connection status display - Showed "Active/Inactive" states

---

## New Design (Proper Implementation)

### Key Improvements
1. **Hard Delete**: Complete removal of connection + cascade delete all related records
2. **User-Guided Uninstall**: Step-by-step instructions to uninstall app on GitHub
3. **Status Polling**: Detect webhook completion via polling (5-second interval)
4. **Manual Fallback**: If webhook times out (>2 minutes), allow manual cleanup
5. **Zero Orphans**: Guarantee no orphaned records remain
6. **Idempotent**: Safe for duplicate webhook deliveries

### Architecture

```
User clicks "Disconnect"
  ↓
POST /api/github/disconnect/initiate
  ↓
Returns: { githubSettingsUrl, installationId, displayName, affectedWorkspaces }
  ↓
UI opens GitHub settings in new window
  ↓
UI starts polling GET /api/github/disconnect/status/:installationId every 5s
  ↓
User uninstalls app on GitHub
  ↓
GitHub sends webhook POST /api/webhook/github (action: deleted)
  ↓
Webhook calls deleteSourceControlConnection(connectionId, userId)
  ↓
Database CASCADE DELETE: connection + repositories + workspace settings
  ↓
Status polling endpoint returns 404 (connection deleted)
  ↓
UI shows success message
  ↓
Connections list refreshes

[If webhook times out after 2 minutes]
  ↓
UI shows "Manual Cleanup" button
  ↓
User confirms → POST /api/github/disconnect/manual
  ↓
Same deletion as webhook path
```

---

## Task Reorganization

### Phase 6 Structure (Old vs New)

**Old Phase 6 (16 tasks)**:
- T030-T031: Page and navigation
- T032-T034: Connection display components
- T035-T037: Server actions and dialogs
- T038-T039: Empty states and buttons
- T040-T042: Error handling
- T043-T045: UX polish

**New Phase 6 (16 tasks, completely different content)**:
- **Part A (Cleanup)**: T030-T032 - Remove old soft-delete implementation
- **Part B (Backend)**: T033-T035 - Create disconnect API endpoints
- **Part C (Webhook)**: T036 - Modify webhook to use hard delete
- **Part D (Frontend)**: T037-T038 - New disconnect UI with polling
- **Part E (Verification)**: T039-T040 - Verify existing components work
- **Part F (Testing)**: T041-T043 - Comprehensive testing
- **Part G (Polish)**: T044-T045 - Documentation and logging

### Task ID Mapping

| Old Task ID | Old Purpose | New Task ID | New Purpose |
|-------------|-------------|-------------|-------------|
| T030 | Create connections page | T030 | Delete old DisconnectConnectionDialog |
| T031 | Add navigation link | T031 | Update server action to hard delete |
| T032 | ConnectionCard component | T032 | Update ConnectionCard (remove old dialog) |
| T033 | ConnectionDetails component | T033 | Create initiate endpoint |
| T034 | WorkspaceAssociations component | T034 | Create status polling endpoint |
| T035 | Verify disconnectAction | T035 | Create manual cleanup endpoint |
| T036 | getConnectionWithRepos action | T036 | Modify webhook handler |
| T037 | Disconnect dialog | T037 | New disconnect dialog with guidance |
| T038 | EmptyConnectionsState | T038 | Add polling logic to ConnectionCard |
| T039 | Connect GitHub button | T039 | Verify connections page |
| T040 | Connection status indicators | T040 | Verify navigation link |
| T041 | Failed repo fetch handling | T041 | Test happy path |
| T042 | Loading states | T042 | Test manual fallback |
| T043 | Toast notifications | T043 | Test idempotency and errors |
| T044 | Documentation/info | T044 | Update user-facing messages |
| T045 | Responsive design | T045 | Add operational logging |

---

## What Stays vs What Goes

### Keep (Good Parts from Old Implementation)
✅ Connections page at `/account/connections`  
✅ ConnectionCard component (will be updated)  
✅ ConnectionDetails component (unchanged)  
✅ WorkspaceAssociations component (unchanged)  
✅ EmptyConnectionsState component (unchanged)  
✅ Navigation links (unchanged)  
✅ `getSourceControlConnectionsAction()` (unchanged)  
✅ `getConnectionWithRepositoriesAndWorkspacesAction()` (unchanged)

### Remove (Bad Parts from Old Implementation)
❌ Old `DisconnectConnectionDialog` (delete entire file)  
❌ `disconnectSourceControlConnectionAction()` using soft delete (replace with hard delete)  
❌ Webhook handler soft delete logic (replace with hard delete)  
❌ Connection "Active/Inactive" status display (no longer needed)

### Create (New Components)
🆕 New `DisconnectConnectionDialog` with GitHub uninstall guidance  
🆕 Disconnect initiate endpoint (`/api/github/disconnect/initiate`)  
🆕 Status polling endpoint (`/api/github/disconnect/status/:installationId`)  
🆕 Manual cleanup endpoint (`/api/github/disconnect/manual`)  
🆕 Polling logic in `ConnectionCard` component

---

## Files Affected

### To Delete
- `src/components/github/disconnect-connection-dialog.tsx` (entire file, will be recreated)

### To Modify
- `src/app/actions/source-control-actions.ts` (update `disconnectSourceControlConnectionAction`)
- `src/app/api/webhook/github/route.ts` (change `installation.deleted` to hard delete)
- `src/components/github/connection-card.tsx` (add polling logic, update disconnect handler)
- `src/app/account/connections/page.tsx` (verify integration, minimal changes)

### To Create
- `src/app/api/github/disconnect/initiate/route.ts` (new)
- `src/app/api/github/disconnect/status/[installationId]/route.ts` (new)
- `src/app/api/github/disconnect/manual/route.ts` (new)
- `src/components/github/disconnect-connection-dialog.tsx` (recreate with new design)

---

## Implementation Timeline

**Estimated Effort**: 4-6 hours

| Part | Tasks | Time | Can Parallelize |
|------|-------|------|-----------------|
| A. Cleanup | T030-T032 | 30 min | Yes (3 tasks) |
| B. Backend Endpoints | T033-T035 | 2 hours | Yes (3 tasks) |
| C. Webhook Modification | T036 | 30 min | No |
| D. Frontend UI | T037-T038 | 2 hours | Yes (2 tasks) |
| E. Verification | T039-T040 | 15 min | Yes (2 tasks) |
| F. Testing | T041-T043 | 1-2 hours | Yes (3 tasks) |
| G. Polish | T044-T045 | 30 min | Yes (2 tasks) |

**Parallel Opportunities**: 11 out of 16 tasks can run in parallel within their parts.

---

## Success Criteria

All disconnect operations must meet these criteria:

- [ ] **SC-011**: Disconnect completes in <60 seconds
- [ ] **SC-012**: Webhook delivery success rate >99%
- [ ] **SC-013**: Zero orphaned records after disconnect
- [ ] **SC-014**: Manual cleanup fallback used <5% of the time
- [ ] **SC-015**: Clear user feedback at each step

---

## Testing Requirements

### Happy Path
1. User initiates disconnect
2. GitHub settings open in new window
3. User uninstalls app
4. Webhook received and processed
5. Connection deleted from database
6. Repositories cascade deleted
7. Workspace settings cascade deleted
8. UI polling detects 404
9. Success message shown

### Manual Fallback
1. User initiates disconnect
2. Does NOT uninstall (simulate webhook failure)
3. Polling times out after 2 minutes
4. Manual cleanup button appears
5. User clicks manual cleanup
6. Connection deleted
7. Success message shown

### Error Scenarios
- Invalid webhook signature → 401 error
- User doesn't own connection → 403 error
- Connection already deleted → 404 (success)
- Network error during polling → Continue polling
- Duplicate webhook deliveries → Idempotent handling (P2025 error)

---

## Database Verification

After each disconnect, verify complete cleanup:

```sql
-- Should return 0 rows for disconnected installation
SELECT * FROM "SourceControlConnection" 
WHERE "githubInstallationId" = 'INSTALLATION_ID';

-- Should return 0 rows
SELECT * FROM "SourceControlRepository" 
WHERE "connectionId" IN (
  SELECT id FROM "SourceControlConnection" 
  WHERE "githubInstallationId" = 'INSTALLATION_ID'
);

-- Should return 0 rows
SELECT * FROM "WorkspaceSourceControlSettings" 
WHERE "repositoryId" IN (
  SELECT id FROM "SourceControlRepository" 
  WHERE "connectionId" IN (
    SELECT id FROM "SourceControlConnection" 
    WHERE "githubInstallationId" = 'INSTALLATION_ID'
  )
);
```

---

## Migration Notes

### For Developers
- Start with Part A (cleanup) to remove old code
- Build Parts B-D in parallel for efficiency
- Test thoroughly (Part F) before deploying
- Expect no database migrations (cascade deletes already configured)

### For Users
- Existing connections remain functional
- Next disconnect will use new flow
- Old "inactive" connections should be reconnected or disconnected properly
- No data loss for active connections

---

## References

- Original tasks.md: `/specs/001-private-repo-support/tasks.md`
- Disconnect API contract: `/specs/001-private-repo-support/contracts/github-disconnect-api.yaml`
- Feature spec: `/specs/001-private-repo-support/spec.md` (User Story 6)
- Implementation plan: `/specs/001-private-repo-support/plan.md` (Phase 8)

---

**Status**: Ready for implementation  
**Priority**: P2 (Important for data hygiene, not blocking core functionality)  
**Next Step**: Begin Part A cleanup tasks (T030-T032)

