# GitHub Token Expiration Handling

## Overview

This document describes how GitHub access token expiration is handled in the AI Diagram Maker application, particularly for private repository access.

## Token Lifecycle

### Token Type
- **GitHub App Installation Tokens**: Used for private repository access
- **Expiration**: 1 hour from generation
- **Source**: Generated from GitHub App installation ID (not stored, regenerated on-demand)

## Implementation

### 1. Token Generation During File Selection

**Location**: `CodeUploadDialog.tsx` - `fetchRepoTree()` function

When a user selects a private repository:

```typescript
// Generate fresh token for fetching file tree
const tokenResult = await getRepositoryAccessTokenAction(selectedRepositoryId);
tokenForFetch = tokenResult.data.accessToken;

// Store token for later use
setAccessToken(tokenForFetch);
```

**Logging**:
- `RAJA: Fetching access token for repository: {repositoryId}`
- `RAJA: Access token retrieved (length): {length}`

### 2. Token Regeneration Before Diagram Generation

**Location**: `code2prompt-actions.ts` - `generatePromptFromCode()` function

When generating a diagram (potentially 1+ hour after file selection):

```typescript
if (input.repositoryId) {
  // Regenerate fresh token to handle potential expiration
  const tokenResult = await getRepositoryAccessTokenAction(input.repositoryId);
  accessToken = tokenResult.data.accessToken;
}
```

**Logging**:
- `RAJA: Regenerating fresh token for repository ID: {repositoryId}`
- `RAJA: Fresh token generated successfully (length): {length}`
- `RAJA: Calling Code2Prompt API with repository URL: {url}`
- `RAJA: Access token being sent (length): {length}`

### 3. Token Usage in GitHub API

**Location**: `github-utils.ts` - `fetchGitHubRepoTree()` function

When fetching repository tree structure:

```typescript
const octokit = new Octokit({
  auth: accessToken,
});
```

**Logging**:
- `RAJA: Fetching GitHub tree for: {owner}/{repo}`
- `RAJA: Access token provided (length): {length}`
- `RAJA: Successfully fetched tree with {count} items`

## Error Handling

### Token Expiration Errors

#### During File Selection (github-utils.ts)

```typescript
if (status === 401) {
  throw new Error('GitHub authentication failed. Your access token may have expired. Please try again.');
}

if (status === 403) {
  throw new Error('Access denied to this repository. Please verify the repository permissions or reconnect your GitHub account.');
}
```

#### During Diagram Generation (code2prompt-actions.ts)

**401 Unauthorized**:
- **Error**: "GitHub Token Expired"
- **Details**: "Your GitHub access token has expired. Please close this dialog and try again - a fresh token will be generated automatically."

**403 Forbidden**:
- **Error**: "Repository Access Lost"
- **Details**: "We lost access to this repository. This can happen if the GitHub App was uninstalled or permissions were revoked. Please reconnect your GitHub account from the Source Control settings."

#### Token Regeneration Failure

```typescript
if (tokenResult.error?.includes('inactive') || tokenResult.error?.includes('expired')) {
  return {
    error: 'GitHub Connection Expired',
    details: 'Your GitHub connection has expired. Please reconnect your GitHub account from the Source Control settings.',
  }
}
```

## Data Flow

```
User Selects Private Repo
    ↓
1. Generate Token (valid for 1 hour)
    ↓
2. Fetch File Tree
    ↓
3. User Selects Files & Configures Diagram
    ↓
   [Time Passes - Token May Expire]
    ↓
4. User Clicks "Generate Diagram"
    ↓
5. Check if repositoryId exists
    ↓
6. Regenerate Fresh Token (handles expiration)
    ↓
7. Call Code2Prompt API
    ↓
8. Generate Diagram
```

## Security Considerations

1. **No Token Storage**: Tokens are never stored in the database or localStorage
2. **On-Demand Generation**: Fresh tokens are generated when needed from the GitHub App installation ID
3. **Automatic Expiration**: GitHub automatically expires tokens after 1 hour
4. **Scope Limitation**: Tokens only have access to repositories the user has explicitly granted

## Debugging

All logging statements use the `RAJA` prefix for easy filtering:

```bash
# Filter logs in browser console
console.log filtered with "RAJA"

# Example logs:
RAJA: Fetching access token for repository: abc-123
RAJA: Access token retrieved (length): 89
RAJA: Regenerating fresh token for repository ID: abc-123
RAJA: Fresh token generated successfully (length): 89
RAJA: Access token being sent (length): 89
```

## Modified Files

1. **src/components/chat/CodeUploadDialog.tsx**
   - Added `accessToken` state
   - Added `repositoryId` to `CodeUploadData` interface
   - Store token during file selection
   - Pass token and repositoryId to generation function

2. **src/components/DiagramChatPage.tsx**
   - Pass `repositoryId` and `accessToken` to `generateDiagramPromptFromCode`

3. **src/types/code2prompt.ts**
   - Added `repositoryId` to `GeneratePromptInput` interface

4. **src/app/actions/code2prompt-actions.ts**
   - Check for `repositoryId` in input
   - Regenerate fresh token before API call
   - Enhanced error handling for token expiration
   - Added comprehensive logging

5. **src/lib/github-utils.ts**
   - Added logging for GitHub API calls
   - Enhanced error handling for authentication failures

## Future Improvements

1. **Token Refresh UI**: Show a warning if token is near expiration during file selection
2. **Automatic Retry**: Automatically retry failed requests with a fresh token
3. **Connection Health Check**: Periodically verify GitHub connection status
4. **Token Metrics**: Track token generation/expiration for debugging

