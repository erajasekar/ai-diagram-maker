# GitHub App ID vs Slug - Configuration Guide

## The Issue

GitHub Apps require **two different identifiers** that are often confused:

1. **App ID** (numeric) - Used for JWT authentication
2. **App Slug** (text) - Used in installation URLs

Using the wrong value in either place will cause errors.

## Environment Variables Required

Your `.env.local` needs **both** variables:

```bash
# Numeric ID from GitHub App settings (e.g., 2310009)
# Used for: JWT authentication when making API calls
GITHUB_APP_ID=2310009

# App name/slug from the app URL (e.g., 'ai-diagram-maker-dev')
# Used for: Installation URL construction
GITHUB_APP_SLUG=ai-diagram-maker-dev
```

## How to Find Each Value

### Finding Your App ID (Numeric)

1. Go to: https://github.com/settings/apps
2. Click on your app
3. Look for **"App ID"** near the top (it's a number like `2310009`)
4. This is your `GITHUB_APP_ID`

### Finding Your App Slug (Text)

1. Look at your GitHub App's public URL
2. It will be: `https://github.com/apps/YOUR-SLUG-HERE`
3. The slug is the last part (e.g., `ai-diagram-maker-dev`)
4. This is your `GITHUB_APP_SLUG`

## Common Errors

### Error: "'Issuer' claim ('iss') must be an Integer"

**Cause**: You set `GITHUB_APP_ID` to the app slug instead of the numeric ID.

**Fix**: 
```bash
# ❌ Wrong
GITHUB_APP_ID=ai-diagram-maker-dev

# ✅ Correct
GITHUB_APP_ID=2310009
```

### Error: Installation URL returns 404

**Cause**: You're using the numeric App ID in the installation URL instead of the slug.

**Fix**: Add the slug to your environment variables:
```bash
GITHUB_APP_SLUG=ai-diagram-maker-dev
```

### Error: "Bad credentials"

**Causes**:
1. `GITHUB_APP_ID` is set to a slug (text) instead of numeric ID
2. Private key doesn't match the App ID
3. Private key wasn't Base64 encoded correctly

**Fix**:
1. Verify `GITHUB_APP_ID` is numeric: `echo $GITHUB_APP_ID` should show a number
2. Verify the private key belongs to this app
3. Re-encode the key: `cat private-key.pem | base64`

## Example Configuration

For a GitHub App at `https://github.com/apps/ai-diagram-maker-dev` with App ID `2310009`:

```bash
# .env.local

# Numeric ID for authentication
GITHUB_APP_ID=2310009

# Slug for installation URLs
GITHUB_APP_SLUG=ai-diagram-maker-dev

# Base64-encoded private key
GITHUB_APP_PRIVATE_KEY=LS0tLS1CRUdJTi...

# Webhook secret
GITHUB_APP_WEBHOOK_SECRET=a1b2c3d4e5f6...
```

## Where Each is Used

### GITHUB_APP_ID (Numeric)
- **Location**: `src/lib/server/github-app-service.ts`
- **Purpose**: JWT `iss` (issuer) claim for GitHub API authentication
- **Format**: Integer (e.g., `2310009`)

### GITHUB_APP_SLUG (Text)
- **Location**: `src/app/actions/github-app-actions.ts`
- **Purpose**: Constructing installation URLs
- **Format**: String (e.g., `ai-diagram-maker-dev`)
- **URL Pattern**: `https://github.com/apps/{SLUG}/installations/new`

## Verification

After setting both variables, restart your dev server and check the logs:

```bash
npm run dev
```

Look for:
```
RAJA: [GitHubAppService] Config check: { appIdValue: '2310009', ... }
RAJA: [GitHubAppService] JWT Payload: { iss: 2310009, issType: 'number', ... }
```

The `iss` should be a **number**, not `NaN` or a string.

## Quick Checklist

- [ ] `GITHUB_APP_ID` is set to the numeric ID (check GitHub App settings)
- [ ] `GITHUB_APP_SLUG` is set to the app name from the URL
- [ ] Private key is Base64 encoded
- [ ] Dev server restarted after changes
- [ ] Logs show `iss` as a number (not `NaN`)
- [ ] Installation URL doesn't return 404

