# Phase 1 Setup: GitHub App Configuration

**Feature**: Private Repository Support  
**Branch**: `001-private-repo-support`  
**Phase**: 1 - Setup (Prerequisites)  
**Date**: November 17, 2025

This guide provides step-by-step instructions for completing the Phase 1 prerequisite tasks (T001-T004) for implementing GitHub App-based private repository support.

---

## Overview

Phase 1 involves:
1. **T001**: Creating a GitHub App (not OAuth App) and obtaining credentials
2. **T002**: Converting private key to Base64, generating webhook secret, and configuring environment variables
3. **T003**: Verifying database schema (✅ Already completed)
4. **T004**: Configuring GitHub App permissions and webhook URL

**Estimated Time**: 30-45 minutes

---

## Task T001: Create GitHub App

### Step 1: Navigate to GitHub Developer Settings

1. Go to **https://github.com/settings/apps**
2. Click **"New GitHub App"** button (top right)

### Step 2: Configure Basic Information

Fill in the following fields:

**GitHub App name**:
```
AI Diagram Maker (Dev)
```
*Note: Use a different name for production, e.g., "AI Diagram Maker"*

**Homepage URL**:
```
http://localhost:3000
```
*For production: `https://your-production-domain.com`*

**User authorization callback URL**:
```
http://localhost:3000/api/auth/github/callback
```
*For production: `https://your-production-domain.com/api/auth/github/callback`*

**Expire user authorization tokens**:
- ✅ **Check this box** (recommended for security)
- This provides refresh tokens for automatic token renewal if OAuth user authorization is enabled later
- Note: This setting doesn't affect GitHub App installation tokens (which already expire after 1 hour)

**Request user authorization (OAuth) during installation**:
- ❌ **Leave unchecked** for Phase 1
- You're using GitHub App installation (not OAuth), so this isn't needed
- Can be enabled later if you need user-level OAuth access

**Setup URL** (optional, but recommended):
```
http://localhost:3000/api/auth/github/setup
```
*For production: `https://your-production-domain.com/api/auth/github/setup`*

**Webhook URL**:
```
http://localhost:3000/api/webhook/github
```
*For production: `https://your-production-domain.com/api/webhook/github`  
**Note**: For local development, you'll need to use ngrok (see T004)*

**Webhook secret**:
- Leave blank for now (we'll generate this in T002)
- You can update it later in the GitHub App settings

### Step 3: Configure Permissions

Set the following permissions:

**Repository permissions**:
- ✅ **Contents**: Read-only
- ✅ **Metadata**: Read-only

**Account permissions**:
- ✅ **Email addresses**: Read-only (optional, for user identification)

**Subscribe to events** (for webhooks):
- ✅ **Meta** (already checked - keep it checked)
  - Required for app deletion events
- ✅ **Installation** and **Installation repositories** events
  - **⚠️ IMPORTANT**: These events are automatically enabled for GitHub Apps
  - You will NOT see them in the subscription list - this is normal!
  - GitHub automatically subscribes your app to these events by default
  - They handle: installation created/deleted/suspended/unsuspended, and repositories added/removed

**⚠️ Important**: Do NOT check any other events. Leave all other checkboxes unchecked:
- ❌ Push, Create, Delete, Fork, Label, Repository, Watch, Workflow job
- ❌ Commit comment, Gollum, Public, Release, Repository dispatch, Star, Workflow dispatch, Workflow run
- ❌ Installation target, Security advisory

These events are not needed because the app only requires read access to repository contents and needs to track installation lifecycle and repository access changes (which are handled automatically by the Installation and Installation repositories events).

### Step 4: Set Installation Options

**Where can this GitHub App be installed?**:
- Select: **"Only on this account"** (for development)
- For production: **"Any account"** (to allow organization installations)

### Step 5: Create the GitHub App

1. Click **"Create GitHub App"** button
2. **⚠️ IMPORTANT**: You'll be redirected to the app settings page

### Step 6: Save Credentials

On the app settings page, you'll see:

1. **App ID**: A numeric ID (e.g., `123456`)
   - Copy this value - you'll need it for `GITHUB_APP_ID`

2. **Client ID**: Not needed for GitHub App (only for OAuth Apps)
   - You can ignore this

3. **Client secret**: Not needed for GitHub App
   - You can ignore this

4. **Private keys**: 
   - Click **"Generate a private key"** button
   - A `.pem` file will be downloaded automatically
   - **⚠️ CRITICAL**: Save this file securely - you can only download it once!
   - Recommended location: `~/.ssh/github-app-private-key.pem` (or similar secure location)

### Step 7: Verify Installation

1. Note the **App ID** (numeric value)
2. Verify the `.pem` file was downloaded
3. You should see your app listed at: `https://github.com/settings/apps`

**✅ T001 Complete**: You now have:
- GitHub App ID
- Private key `.pem` file

---

## Task T002: Convert Private Key to Base64 and Configure Environment Variables

### Step 1: Convert Private Key to Base64

Open your terminal and run:

```bash
# Navigate to where you saved the .pem file
cd ~/.ssh  # or wherever you saved it

# Convert to Base64 (single line, no newlines)
cat github-app-private-key.pem | base64 | tr -d '\n'
```

**Example output**:
```
LS0tLS1CRUdJTiBSU0EgUFJJVkFURSBLRVktLS0tLQpNSUlFcEFJQkFBS0NBUUVBdXZ...
```

**⚠️ Important**: 
- The output should be a single long string with no line breaks
- Copy the entire output - you'll need it for the environment variable

### Step 2: Generate Webhook Secret

Generate a secure random string for webhook signature validation:

```bash
# Generate a 32-byte (256-bit) random hex string
openssl rand -hex 32
```

**Example output**:
```
a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2
```

**⚠️ Important**: 
- Save this value securely
- You'll need to add it to both:
  1. Your `.env.local` file (as `GITHUB_APP_WEBHOOK_SECRET`)
  2. Your GitHub App settings (Webhook secret field)

### Step 3: Update GitHub App Webhook Secret

1. Go back to your GitHub App settings: **https://github.com/settings/apps/YOUR_APP_NAME**
2. Scroll to **"Webhook"** section
3. Paste the webhook secret you generated in **Step 2** into the **"Webhook secret"** field
4. Click **"Update webhook"** or **"Save changes"**

### Step 4: Add Environment Variables to `.env.local`

1. Navigate to your project root:
   ```bash
   cd /Users/raja/Documents/Raja/projects/ai-diagram-maker/ai-diagram-maker-ui
   ```

2. Open or create `.env.local` file:
   ```bash
   # If file doesn't exist, create it
   touch .env.local
   
   # Open in your editor
   code .env.local  # or use your preferred editor
   ```

3. Add the following environment variables at the end of the file:

```bash
# =============================================================================
# GITHUB APP CONFIGURATION (Private Repository Support)
# =============================================================================

# GitHub App ID (numeric, from GitHub App settings - used for JWT authentication)
GITHUB_APP_ID=123456

# GitHub App Slug (app name from URL, e.g., 'my-app-name' from github.com/apps/my-app-name)
GITHUB_APP_SLUG=my-app-name

# GitHub App Private Key (Base64 encoded .pem file content, single line)
GITHUB_APP_PRIVATE_KEY=LS0tLS1CRUdJTiBSU0EgUFJJVkFURSBLRVktLS0tLQpNSUlFcEFJQkFBS0NBUUVBdXZ...

# Webhook Secret (for validating webhook signatures)
GITHUB_APP_WEBHOOK_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6a7b8c9d0e1f2
```

**Replace the placeholder values**:
- `GITHUB_APP_ID`: Your actual numeric App ID from T001 Step 6 (e.g., `2310009`)
- `GITHUB_APP_SLUG`: Your app slug/name from the GitHub App URL (e.g., if your app is at `github.com/apps/ai-diagram-maker-dev`, use `ai-diagram-maker-dev`)
- `GITHUB_APP_PRIVATE_KEY`: The Base64 string from Step 1 (entire output, no line breaks)
- `GITHUB_APP_WEBHOOK_SECRET`: The hex string from Step 2

### Step 5: Verify Environment Variables

Check that your variables are set correctly:

```bash
# Verify the file was updated
grep GITHUB_APP .env.local

# Expected output:
# GITHUB_APP_ID=123456
# GITHUB_APP_SLUG=my-app-name
# GITHUB_APP_PRIVATE_KEY=LS0tLS1CRUdJTi...
# GITHUB_APP_WEBHOOK_SECRET=a1b2c3d4e5f6...
```

**⚠️ Security Reminders**:
- ✅ `.env.local` should be in `.gitignore` (verify it's not committed)
- ✅ Never commit private keys or secrets to version control
- ✅ Use different GitHub Apps for development and production
- ✅ Rotate secrets if they're ever exposed

**✅ T002 Complete**: You now have:
- Base64-encoded private key in environment variable
- Webhook secret generated and configured
- All environment variables added to `.env.local`

---

## Task T003: Verify Database Schema

**Status**: ✅ Already completed (as noted in tasks.md)

### Verification Steps (Optional - for your reference)

1. **Check Prisma schema**:
   ```bash
   # Verify schema includes required fields
   grep -A 20 "model SourceControlConnection" prisma/schema.prisma
   ```

   Expected fields:
   - `githubInstallationId String?` ✅

2. **Generate Prisma Client** (if not already done):
   ```bash
   npx prisma generate
   ```

3. **Verify no migrations needed**:
   ```bash
   npx prisma migrate status
   ```
   Should show: "Database schema is up to date"

**✅ T003 Complete**: Database schema verified

---

## Task T004: Configure GitHub App Permissions and Webhook URL

### Step 1: Verify GitHub App Permissions

1. Go to your GitHub App settings: **https://github.com/settings/apps/YOUR_APP_NAME**
2. Scroll to **"Permissions & events"** section
3. Verify the following are set:

**Repository permissions**:
- ✅ **Contents**: Read-only
- ✅ **Metadata**: Read-only

**Account permissions**:
- ✅ **Email addresses**: Read-only (optional)

**Subscribe to events**:
- ✅ **Meta** (should be checked - keep it checked)
- ✅ **Installation** and **Installation repositories** events
  - **Note**: These are automatically enabled for GitHub Apps and won't appear in the list
  - GitHub subscribes your app to these events by default - no action needed

**⚠️ Note**: Do not check any other repository events (Push, Create, Delete, etc.) as they are not required for this application.

4. Click **"Save changes"** if you made any updates

### Step 2: Set Up Local Webhook Testing with ngrok

For local development, you need to expose your local server to the internet so GitHub can send webhooks.

#### Option A: Using ngrok (Recommended)

1. **Install ngrok** (if not already installed):
   ```bash
   # macOS (using Homebrew)
   brew install ngrok
   
   # Or download from: https://ngrok.com/download
   ```

2. **Start your Next.js development server** (in a separate terminal):
   ```bash
   npm run dev
   ```
   Your app should be running on `http://localhost:3000`

3. **Start ngrok tunnel** (in another terminal):
   ```bash
   ngrok http 3000
   ```

4. **Copy the HTTPS URL** from ngrok output:
   ```
   Forwarding  https://abc123.ngrok.io -> http://localhost:3000
   ```
   Copy the `https://abc123.ngrok.io` part

5. **Update GitHub App Webhook URL**:
   - Go to: **https://github.com/settings/apps/YOUR_APP_NAME**
   - Scroll to **"Webhook"** section
   - Update **"Webhook URL"** to: `https://abc123.ngrok.io/api/webhook/github`
   - Ensure **"Webhook secret"** matches your `GITHUB_APP_WEBHOOK_SECRET` from T002
   - Click **"Update webhook"**

6. **Test webhook delivery**:
   - In GitHub App settings, scroll to **"Recent Deliveries"** section
   - You should see webhook delivery attempts
   - Click on a delivery to see the request/response

**⚠️ Important Notes**:
- ngrok URLs change each time you restart ngrok (free tier)
- For production, use your actual domain: `https://your-domain.com/api/webhook/github`
- Keep ngrok running while testing webhooks locally

#### Option B: Using Cloudflare Tunnel (Alternative)

If you prefer Cloudflare Tunnel:

```bash
# Install cloudflared
brew install cloudflared

# Start tunnel
cloudflared tunnel --url http://localhost:3000
```

Use the provided URL in your GitHub App webhook settings.

### Step 3: Configure Installation Callback URL

1. Go to your GitHub App settings: **https://github.com/settings/apps/YOUR_APP_NAME**
2. Scroll to **"General"** section
3. Verify **"User authorization callback URL"** is set to:
   - Development: `http://localhost:3000/api/auth/github/callback`
   - Production: `https://your-domain.com/api/auth/github/callback`

4. **Optional**: Set **"Setup URL"**:
   - Development: `http://localhost:3000/api/auth/github/setup`
   - Production: `https://your-domain.com/api/auth/github/setup`

### Step 4: Test Installation Flow (Optional)

1. **Install the app on a test repository**:
   - Go to: `https://github.com/apps/YOUR_APP_NAME/installations/new`
   - Select a test repository or account
   - Click **"Install"**

2. **Verify webhook received**:
   - Check your ngrok webhook URL is receiving events
   - Check your application logs for webhook processing

3. **Verify installation ID**:
   - After installation, GitHub will redirect to your callback URL
   - The callback should receive `installation_id` parameter
   - Check that your application can process this

**✅ T004 Complete**: You now have:
- GitHub App permissions configured correctly
- Webhook URL configured (ngrok for local dev)
- Installation callback URL configured
- Webhook secret matching environment variable

---

## Completion Checklist

Verify all tasks are complete:

- [x] **T001**: GitHub App created with App ID and private key downloaded
- [x] **T002**: Private key converted to Base64 and added to `.env.local`
- [x] **T002**: Webhook secret generated and added to `.env.local` and GitHub App settings
- [x] **T002**: All three environment variables (`GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`, `GITHUB_APP_WEBHOOK_SECRET`) are in `.env.local`
- [x] **T003**: Database schema verified (✅ Already done)
- [x] **T004**: GitHub App permissions set (Contents: Read, Metadata: Read)
- [x] **T004**: Webhook events subscribed (Installation, Installation repositories)
- [x] **T004**: Webhook URL configured (ngrok for local dev)
- [x] **T004**: Installation callback URL configured

---

## Next Steps

After completing Phase 1, proceed to **Phase 2: Foundational Infrastructure**:

1. **T006-T008**: Create Prisma functions for source control entities
2. **T009**: Implement GitHubAppService (JWT generation, installation tokens)
3. **T010**: Implement GitHubAPIService (repository listing, branch listing)
4. **T010b**: Implement InstallationTokenCache
5. **T011**: Create TypeScript types

See `specs/001-private-repo-support/tasks.md` for detailed Phase 2 tasks.

---

## Troubleshooting

### Issue: Private key Base64 encoding has newlines

**Solution**: Use `tr -d '\n'` to remove newlines:
```bash
cat private-key.pem | base64 | tr -d '\n'
```

### Issue: ngrok URL changes frequently

**Solution**: 
- Use ngrok's reserved domains (paid feature)
- Or update GitHub App webhook URL each time you restart ngrok
- For production, use your actual domain

### Issue: Webhook deliveries failing

**Check**:
1. ngrok is running and forwarding to `localhost:3000`
2. Webhook URL in GitHub App matches ngrok URL
3. Webhook secret in GitHub App matches `GITHUB_APP_WEBHOOK_SECRET` in `.env.local`
4. Your Next.js server is running and the webhook route exists

### Issue: Environment variables not loading

**Solution**:
1. Verify `.env.local` is in project root (not in a subdirectory)
2. Restart your Next.js development server after adding variables
3. Check for typos in variable names (case-sensitive)
4. Verify no extra spaces around `=` sign

---

## Security Best Practices

1. **Separate Apps for Dev/Prod**: Create different GitHub Apps for development and production
2. **Private Key Storage**: Never commit `.pem` files or Base64-encoded keys to version control
3. **Webhook Secret**: Use a strong, randomly generated secret (32+ bytes)
4. **Environment Variables**: Keep `.env.local` in `.gitignore` and never commit it
5. **HTTPS in Production**: Always use HTTPS for production webhook URLs
6. **Rotate Secrets**: If secrets are ever exposed, regenerate them immediately

---

## References

- [GitHub App Documentation](https://docs.github.com/en/apps)
- [GitHub App Permissions](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scoping-oauth-apps)
- [GitHub Webhooks](https://docs.github.com/en/webhooks)
- [ngrok Documentation](https://ngrok.com/docs)

---

**Last Updated**: November 17, 2025  
**Status**: Ready for implementation

