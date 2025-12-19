# Bug Fix: GitHub App Installation Repositories API Endpoint

## Issue

When trying to sync repositories using the "Add More Repositories" feature, the webhook handler was receiving a **403 "Resource not accessible by integration"** error when calling `/user/repos` endpoint.

### Error Details
```
GitHub API error: {
  status: 403,
  path: '/user/repos?type=all&sort=updated&direction=desc&per_page=100&page=1',
  error: {
    message: 'Resource not accessible by integration',
    documentation_url: 'https://docs.github.com/rest/repos/repos#list-repositories-for-the-authenticated-user',
    status: '403'
  }
}
```

## Root Cause

The application was using the **wrong GitHub API endpoint** for listing repositories:

- ❌ **Used**: `GET /user/repos` - Designed for OAuth user access tokens
- ✅ **Should use**: `GET /installation/repositories` - Designed for GitHub App installation tokens

According to [GitHub documentation](https://docs.github.com/rest/repos/repos#list-repositories-for-the-authenticated-user), the `/user/repos` endpoint is for OAuth user tokens, not GitHub App installation tokens.

## Solution Implemented

### 1. Created New Function: `listInstallationRepositories`

**File**: `src/lib/server/github-api-service.ts`

Added a new function specifically for GitHub App installation tokens:

```typescript
export async function listInstallationRepositories(
  accessToken: string,
  options?: {
    perPage?: number;
    page?: number;
  }
): Promise<{
  repositories: GitHubRepository[];
  rateLimit: GitHubRateLimit;
  hasMore: boolean;
}>
```

This function:
- Uses the correct endpoint: `GET /installation/repositories`
- Returns repositories in the format: `{ total_count, repositories }`
- Only accepts relevant pagination parameters (no type/sort/direction)

### 2. Updated Function Documentation: `listUserRepositories`

**File**: `src/lib/server/github-api-service.ts`

Updated the existing `listUserRepositories` function documentation to clarify:
- It's for OAuth user access tokens only
- Should NOT be used with GitHub App installation tokens
- For GitHub Apps, use `listInstallationRepositories` instead

### 3. Updated Webhook Handler

**File**: `src/app/api/webhook/github/route.ts`

**Changes**:
- Import: Changed from `listUserRepositories` to `listInstallationRepositories`
- Usage: Updated the `installation_repositories.added` event handler to use the new function

**Before**:
```typescript
const { repositories: githubRepos } = await listUserRepositories(accessToken, {
  type: 'all',
  sort: 'updated',
  perPage: 100,
})
```

**After**:
```typescript
const { repositories: githubRepos } = await listInstallationRepositories(accessToken, {
  perPage: 100,
})
```

### 4. Updated Server Actions

**File**: `src/app/actions/source-control-actions.ts`

**Changes**:
- Import: Changed from `listUserRepositories` to `listInstallationRepositories`
- Updated `listRepositoriesForConnectionAction` function (2 occurrences)

Both the force refresh path and the cache-miss sync path now use the correct endpoint.

## Files Modified

1. ✅ `src/lib/server/github-api-service.ts`
   - Added `listInstallationRepositories()` function
   - Updated `listUserRepositories()` documentation

2. ✅ `src/app/api/webhook/github/route.ts`
   - Updated import
   - Updated webhook handler for `installation_repositories.added` event

3. ✅ `src/app/actions/source-control-actions.ts`
   - Updated import
   - Updated `listRepositoriesForConnectionAction()` function (2 locations)

## Testing Instructions

### Test Case 1: Add More Repositories via GitHub App Settings

1. Go to your GitHub App installation settings
2. Click "Configure" on your installation
3. Select "All repositories" or add specific repositories
4. Click "Save"
5. ✅ **Expected**: Webhook fires, repositories sync to database without 403 error

### Test Case 2: Repository Selector in Diagram Creation

1. Create a new diagram
2. Select "Code to Diagram"
3. In the repository selection step, click "Refresh repositories"
4. ✅ **Expected**: Repositories list loads successfully without 403 error

### Test Case 3: Force Refresh from Connections Page

1. Go to Account → Connections
2. View a GitHub connection
3. Click "Refresh Repositories" button
4. ✅ **Expected**: Repositories refresh successfully without 403 error

## Verification

Check the application logs for:

✅ **Success indicators**:
```
RAJA: New repositories synced to database
```

❌ **Error indicators** (should NOT appear):
```
GitHub API error: {
  status: 403,
  path: '/user/repos...',
  error: { message: 'Resource not accessible by integration' }
}
```

## API Endpoints Reference

### For GitHub App Installation Tokens

- ✅ Use: `GET /installation/repositories`
- Returns: `{ total_count: number, repositories: Repository[] }`
- Documentation: [Installation Repositories](https://docs.github.com/rest/apps/installations#list-repositories-accessible-to-the-app-installation)

### For OAuth User Access Tokens

- Use: `GET /user/repos`
- Returns: `Repository[]`
- Documentation: [User Repositories](https://docs.github.com/rest/repos/repos#list-repositories-for-the-authenticated-user)

## Related Documentation

- [GitHub Apps Authentication](https://docs.github.com/apps/creating-github-apps/authenticating-with-a-github-app/about-authentication-with-a-github-app)
- [Installation Access Tokens](https://docs.github.com/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app)
- [List Installation Repositories](https://docs.github.com/rest/apps/installations#list-repositories-accessible-to-the-app-installation)

## Date

December 12, 2024
