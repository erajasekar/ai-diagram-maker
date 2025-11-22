# GitHub App Setup URL Configuration

## Issue

After installing the GitHub App, users land on GitHub's settings page (`github.com/settings/installations/{id}`) instead of being redirected back to the application.

## Root Cause

The GitHub App is missing the **Setup URL** configuration. Without this, GitHub doesn't know where to redirect users after installation.

## Solution

Configure the Setup URL in your GitHub App settings:

### For Development

1. Go to your GitHub App settings: https://github.com/settings/apps/{your-app-name}
2. Scroll to the **"Setup URL (optional)"** field
3. Enter: `http://localhost:3000/api/auth/github/setup`
4. Make sure **"Redirect on update"** is checked
5. Click **"Save changes"**

### For Production

1. Go to your production GitHub App settings
2. Scroll to the **"Setup URL (optional)"** field
3. Enter: `https://your-domain.com/api/auth/github/setup`
4. Make sure **"Redirect on update"** is checked
5. Click **"Save changes"**

## How It Works

With the Setup URL configured:

1. User clicks "Install GitHub App" in your application
2. New tab opens with GitHub installation page
3. User completes installation and selects repositories
4. **GitHub redirects to your Setup URL** with `installation_id` and `setup_action` parameters
5. Your `/api/auth/github/setup` route:
   - Validates the installation
   - Creates the SourceControlConnection
   - Syncs repositories
   - Redirects to `/api/auth/github/success`
6. Success page sends postMessage to opener window
7. Main application detects installation and refreshes

## Testing

After configuring the Setup URL:

1. Click "Install on Different Account"
2. Complete GitHub App installation
3. You should be redirected to a success page showing "GitHub Connected!"
4. The success page should automatically close or redirect
5. Back in the main app, the repository selector should show your new connection

## Verification

Check your terminal logs for:
```
[RAJA] GitHub App callback received: { installationId: '...', setupAction: 'install', ... }
[RAJA] GitHub App setup started: { installationId: '...', ... }
[RAJA] GitHub App installation success page: { connectionId: '...', ... }
```

If you don't see these logs, the Setup URL is not configured correctly.

## Alternative: Webhook-Based Detection

If you cannot configure the Setup URL (e.g., testing with multiple accounts), you can use webhook-based detection:

1. The `installation` webhook event will fire when the app is installed
2. The webhook handler creates the connection
3. The frontend can poll for new connections or use WebSockets to detect the new installation

This is already implemented but requires the webhook URL to be accessible (use ngrok for local development).

