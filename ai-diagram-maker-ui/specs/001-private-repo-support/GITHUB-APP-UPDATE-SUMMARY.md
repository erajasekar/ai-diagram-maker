# GitHub App Update Summary

**Date**: November 17, 2025  
**Branch**: `001-private-repo-support`  
**Status**: ✅ Plan Updated

## Overview

The implementation plan has been successfully updated to use **GitHub App installation** instead of **OAuth authentication**. This change provides better security, easier permission management for organizations, and webhook-driven synchronization.

## Key Changes

### Authentication Approach

**BEFORE (OAuth)**:
- User authorizes app via OAuth
- Long-lived access tokens stored in database (encrypted)
- Token refresh logic required
- Individual authorization per user

**AFTER (GitHub App)**:
- User installs app on account/organization
- Installation ID stored in database
- Installation access tokens generated on-demand (1-hour TTL, not stored)
- Organization-level installations (easier for teams)
- Webhook-driven status synchronization

### Updated Artifacts

#### 1. **plan.md** ✅ UPDATED
- Summary reflects GitHub App approach
- Technical context updated (dependencies include @octokit/app)
- Project structure shows GitHub App services and webhook handlers
- Implementation phases added (7 phases, 3-4 weeks total)
- Success criteria from spec.md included

#### 2. **research.md** ✅ UPDATED
- Executive summary explains GitHub App decision
- Service layer architecture updated:
  - `GitHubAppService` (JWT + token generation)
  - `GitHubWebhookService` (webhook event handling)
  - `GitHubAPIService` (uses installation tokens)
- Security section updated for private key storage and webhook validation
- Flow diagrams updated for GitHub App installation
- Performance section updated for installation token caching (50-min TTL)
- Conclusion emphasizes GitHub App benefits

#### 3. **contracts/github-app-api.yaml** ✅ NEW
- Installation flow endpoints:
  - `GET /api/auth/github/install` - Initiate installation
  - `GET /api/auth/github/callback` - Handle installation callback
  - `GET /api/auth/github/setup` - Complete setup and sync repositories
- State parameter for CSRF protection
- Installation ID handling

#### 4. **contracts/github-webhooks-api.yaml** ✅ NEW
- Webhook endpoint: `POST /api/webhook/github`
- Supported events:
  - `installation.created` - App installed
  - `installation.deleted` - App uninstalled
  - `installation.suspend` / `installation.unsuspend` - Status changes
  - `installation_repositories.added/removed` - Repository access changes
- Webhook signature validation (HMAC SHA-256)
- Complete request/response schemas

#### 5. **contracts/github-oauth-api.yaml** ⚠️ DEPRECATED
- This file is now obsolete for GitHub integration
- Kept for reference only (can be deleted after review)
- Future OAuth-based providers (GitLab, Bitbucket) will use similar patterns

#### 6. **data-model.md** ✅ ALREADY UPDATED
- Schema already includes `githubInstallationId` field
- Documentation reflects installation token generation (not storage)
- Access patterns updated for installation-based queries
- Security section covers installation ID storage

#### 7. **quickstart.md** ⚠️ NEEDS UPDATE
- Currently references OAuth setup
- Needs update for:
  - GitHub App registration (not OAuth App)
  - Private key generation and Base64 encoding
  - Webhook secret configuration
  - Environment variables (`GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_APP_WEBHOOK_SECRET`)
  - Installation flow testing

## Environment Variables

### OLD (OAuth):
```bash
GITHUB_CLIENT_ID=xxx
GITHUB_CLIENT_SECRET=xxx
GITHUB_OAUTH_REDIRECT_URI=xxx
TOKEN_ENCRYPTION_KEY=xxx  # For stored tokens
```

### NEW (GitHub App):
```bash
GITHUB_APP_ID=123456
GITHUB_APP_PRIVATE_KEY=LS0tLS...  # Base64 encoded .pem file
GITHUB_APP_WEBHOOK_SECRET=xxx
TOKEN_ENCRYPTION_KEY=xxx  # Only for future OAuth providers (GitLab, Bitbucket)
```

## Implementation Impact

### Phases Overview (from plan.md)

1. **Phase 1** (2-3 days): GitHub App infrastructure (JWT generation, token generation, webhook validation)
2. **Phase 2** (1-2 days): Database layer (Prisma functions)
3. **Phase 3** (2-3 days): API routes and webhooks
4. **Phase 4** (2-3 days): Server actions
5. **Phase 5** (3-4 days): UI components
6. **Phase 6** (2-3 days): Integration & testing
7. **Phase 7** (2-3 days): Documentation & deployment

**Total**: 14-21 days (3-4 weeks)

### Critical Path
1. Register GitHub App (do immediately - approval may take time)
2. Configure webhook URL (ngrok/tunneling for local dev)
3. Implement GitHub App service (Phase 1)
4. Implement webhook handlers (Phase 3)
5. Build UI for installation flow (Phase 5)

## Benefits of GitHub App Approach

### Security
- ✅ Ephemeral tokens (1-hour TTL) - no long-lived credentials
- ✅ Private key never leaves server memory
- ✅ Webhook signature validation prevents spoofing
- ✅ No token storage in database (simpler data model)

### User Experience
- ✅ Organization admins can install once for entire org
- ✅ Developers don't need individual OAuth approval
- ✅ Automatic synchronization via webhooks
- ✅ Fine-grained repository permissions

### Developer Experience
- ✅ No token refresh logic needed
- ✅ On-demand token generation (always valid)
- ✅ Memory caching for performance (50-min TTL)
- ✅ Webhook-driven updates (no polling)

### Architecture
- ✅ Future-proof (GitHub's recommended approach)
- ✅ Simpler database schema (no token storage)
- ✅ Better separation of concerns
- ✅ Scales to large organizations

## Next Steps

### Immediate Actions:
1. ✅ Update plan.md - COMPLETE
2. ✅ Update research.md - COMPLETE
3. ✅ Create GitHub App API contract - COMPLETE
4. ✅ Create GitHub webhooks API contract - COMPLETE
5. ⏳ Update quickstart.md for GitHub App setup - PENDING
6. ⏳ Register GitHub App in GitHub Developer Settings - PENDING

### Pre-Implementation Checklist:
- [ ] Register GitHub App (development)
- [ ] Configure ngrok/tunneling for webhook testing
- [ ] Set up environment variables
- [ ] Review updated contracts and research
- [ ] Begin Phase 1 implementation (GitHub App service)

### For Production:
- [ ] Register separate GitHub App (production)
- [ ] Configure production webhook URL
- [ ] Set production environment variables
- [ ] Test installation flow in staging
- [ ] Monitor webhook delivery and token generation

## Files Modified

### Updated:
- `/specs/001-private-repo-support/plan.md`
- `/specs/001-private-repo-support/research.md`

### Created:
- `/specs/001-private-repo-support/contracts/github-app-api.yaml`
- `/specs/001-private-repo-support/contracts/github-webhooks-api.yaml`
- `/specs/001-private-repo-support/GITHUB-APP-UPDATE-SUMMARY.md` (this file)

### Needs Update:
- `/specs/001-private-repo-support/quickstart.md` (OAuth → GitHub App setup)

### Already Current:
- `/specs/001-private-repo-support/data-model.md` (already includes githubInstallationId)
- `/specs/001-private-repo-support/spec.md` (already updated to GitHub App)
- `/specs/001-private-repo-support/constitution-check-final.md` (principles still valid)

### Deprecated:
- `/specs/001-private-repo-support/contracts/github-oauth-api.yaml` (can be deleted)

## References

- GitHub Apps Documentation: https://docs.github.com/en/apps/creating-github-apps
- GitHub App Authentication: https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app
- GitHub Webhooks: https://docs.github.com/en/webhooks
- @octokit/app: https://github.com/octokit/app.js

---

**Update Status**: ✅ Complete  
**Ready for**: Implementation (Phase 1)  
**Last Updated**: November 17, 2025

