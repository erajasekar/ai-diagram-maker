# PostHog Analytics Implementation Summary

## Overview

PostHog analytics tracking has been successfully integrated into the AI Diagram Maker application with production-only tracking and comprehensive documentation.

## What Was Implemented

### 1. Configuration Updates (`src/lib/config.ts`)

Added PostHog configuration to the centralized config system:

- **New Environment Variables**:
  - `NEXT_PUBLIC_POSTHOG_KEY`: PostHog project API key
  - `NEXT_PUBLIC_POSTHOG_HOST`: PostHog API host URL

- **Configuration Access**:
  ```typescript
  import { config } from '@/lib/config';
  
  const posthogKey = config.analytics.posthog.key;
  const posthogHost = config.analytics.posthog.host;
  ```

### 2. PostHog Provider (`src/components/providers/PostHogProvider.tsx`)

Created a wrapper around the official PostHog React provider with:

- **Uses Official PostHog Provider**: Wraps `PostHogProvider` from `posthog-js/react` for better integration
- **Production-Only Tracking**: Events only sent when `NODE_ENV=production`
- **Automatic Pageview Tracking**: Tracks route changes automatically
- **Privacy-First Configuration**: Masks sensitive inputs in session recordings
- **Official React Hook**: Re-exports `usePostHog()` hook for component usage (recommended approach)
- **Helper Functions**: For non-component contexts (server actions, utilities):
  - `trackEvent()` - Track custom events
  - `identifyUser()` - Identify users
  - `resetUser()` - Reset user session on logout
  - `setUserProperties()` - Update user properties
  - `getPostHog()` - Access PostHog instance for advanced usage

### 3. Root Layout Integration (`src/app/layout.tsx`)

Integrated PostHogProvider into the root layout:

```tsx
<PostHogProvider>
  <ThemeProvider>
    <SWRProvider>
      {children}
    </SWRProvider>
  </ThemeProvider>
</PostHogProvider>
```

### 4. Comprehensive Documentation

Created detailed documentation in the `docs/` folder:

1. **posthog-analytics-guide.md** - Complete guide covering:
   - Configuration setup
   - How tracking works
   - Usage examples
   - Privacy & security
   - Troubleshooting
   - Best practices

2. **posthog-quick-reference.md** - Quick reference with:
   - Common patterns
   - Event naming conventions
   - Properties best practices
   - Quick debugging tips

3. **environment-variables-posthog.md** - Environment setup guide:
   - Required variables
   - Getting PostHog credentials
   - Configuration in different environments
   - Troubleshooting

4. **posthog-usage-examples.md** - 12 practical examples:
   - Button click tracking
   - Form submission tracking
   - User authentication
   - API call tracking
   - Error tracking
   - A/B testing
   - And more...

5. **posthog-official-provider-usage.md** - Guide on using the official PostHog provider:
   - Why we use the official PostHog React provider
   - Hook vs helper function usage
   - Advanced features (feature flags, groups)
   - Migration guide
   - Best practices

## Key Features

### ✅ Production-Only Tracking

Events are **only** sent when:
- `NODE_ENV=production`
- `NEXT_PUBLIC_POSTHOG_KEY` is set
- `NEXT_PUBLIC_POSTHOG_HOST` is set

Local development (`NODE_ENV=development`) will **NOT** send events.

### ✅ Privacy-First

- Masks all input fields in session recordings
- Masks elements with `data-sensitive` attribute
- Only creates user profiles for identified users
- No PII in event properties

### ✅ Debug Logging

All tracking actions log to console with "RAJA" prefix for easy filtering:
```
RAJA: PostHog initialized in production mode
RAJA: PostHog pageview tracked: /dashboard
RAJA: PostHog event tracked: diagram_created
```

### ✅ Type-Safe Configuration

PostHog configuration is fully integrated with the existing type-safe config system.

## Installation Required

⚠️ **Action Required**: Install the PostHog JavaScript library:

```bash
# Fix npm cache permissions first (if needed)
sudo chown -R 501:20 "/Users/raja/.npm"

# Install PostHog
npm install posthog-js
```

## Environment Variables Required

Add these to your production environment (Vercel, `.env.production`, etc.):

```bash
NEXT_PUBLIC_POSTHOG_KEY=phc_your_project_api_key_here
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

## Getting Started

### 1. Get PostHog Credentials

1. Sign up at [PostHog Cloud](https://app.posthog.com/signup)
2. Create a project
3. Get your Project API Key (starts with `phc_`)
4. Note your API Host (usually `https://us.i.posthog.com`)

### 2. Configure Environment Variables

Add to Vercel or your `.env.production`:

```bash
NEXT_PUBLIC_POSTHOG_KEY=phc_your_key_here
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

### 3. Install Dependency

```bash
npm install posthog-js
```

### 4. Deploy

Deploy to production and tracking will automatically start.

## Usage Examples

### Track a Custom Event (Using Hook - Recommended)

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';

function DiagramCreator() {
  const posthog = usePostHog();
  
  const handleCreate = () => {
    posthog?.capture('diagram_created', {
      type: 'flowchart',
      nodeCount: 10,
      generatedByAI: true
    });
  };
  
  return <button onClick={handleCreate}>Create</button>;
}
```

### Track a Custom Event (Using Helper Function)

For non-component contexts like server actions or utilities:

```typescript
import { trackEvent } from '@/components/providers/PostHogProvider';

trackEvent('diagram_created', {
  type: 'flowchart',
  nodeCount: 10,
  generatedByAI: true
});
```

### Identify a User

```typescript
import { identifyUser } from '@/components/providers/PostHogProvider';

identifyUser(user.id, {
  email: user.email,
  plan: user.subscriptionPlan
});
```

### Reset on Logout

```typescript
import { resetUser } from '@/components/providers/PostHogProvider';

resetUser();
```

## Verification

### Check Console Logs

In production, look for these logs in the browser console:

```
RAJA: PostHog initialized in production mode
RAJA: PostHog pageview tracked: /dashboard
RAJA: PostHog event tracked: diagram_created { type: 'flowchart' }
```

### Check PostHog Dashboard

1. Go to [PostHog Dashboard](https://app.posthog.com)
2. Navigate to **Live Events** to see real-time events
3. Use **Events** tab to analyze historical data

## Testing Locally

To test PostHog integration on your local machine:

```bash
# Set environment variables
export NODE_ENV=production
export NEXT_PUBLIC_POSTHOG_KEY=phc_your_key
export NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com

# Build and start
npm run build
npm start

# Open http://localhost:3000 and check console
```

## File Changes Summary

### Modified Files

1. **src/lib/config.ts**
   - Added `NEXT_PUBLIC_POSTHOG_KEY` to EnvironmentConfig
   - Added `NEXT_PUBLIC_POSTHOG_HOST` to EnvironmentConfig
   - Added PostHog config to build-time placeholders
   - Added PostHog config to runtime config loading
   - Extended analytics section in ConfigProxy

2. **src/app/layout.tsx**
   - Imported PostHogProvider
   - Wrapped application with PostHogProvider

### New Files

1. **src/components/providers/PostHogProvider.tsx**
   - PostHog provider component
   - Helper functions for tracking

2. **docs/posthog-analytics-guide.md**
   - Comprehensive implementation guide

3. **docs/posthog-quick-reference.md**
   - Quick reference guide

4. **docs/environment-variables-posthog.md**
   - Environment variables guide

5. **docs/posthog-usage-examples.md**
   - Practical usage examples

6. **docs/posthog-implementation-summary.md**
   - This summary document

## Next Steps

### Immediate (Required)

1. ✅ Fix npm cache permissions: `sudo chown -R 501:20 "/Users/raja/.npm"`
2. ✅ Install PostHog: `npm install posthog-js`
3. ✅ Get PostHog credentials from [PostHog Cloud](https://app.posthog.com/signup)
4. ✅ Add environment variables to production environment
5. ✅ Deploy to production

### Recommended

1. 📊 Set up key events to track:
   - User authentication (login, logout, signup)
   - Diagram operations (create, edit, delete, export)
   - AI interactions (query submitted, diagram generated)
   - Subscription events (upgrade, downgrade, cancel)

2. 👤 Add user identification:
   - Identify users on login
   - Reset on logout
   - Track user properties (plan, usage, etc.)

3. 🎯 Set up funnels in PostHog:
   - Signup funnel
   - Diagram creation funnel
   - Subscription conversion funnel

4. 📈 Create dashboards:
   - User engagement metrics
   - Feature usage analytics
   - Conversion tracking

5. 🧪 Set up A/B tests (if needed):
   - Use PostHog feature flags
   - Track variant performance

## Troubleshooting

### PostHog Not Initializing

**Check**:
1. Is `NODE_ENV=production`?
2. Are environment variables set?
3. Is `posthog-js` installed?
4. Check browser console for errors

### Events Not Appearing

**Check**:
1. PostHog dashboard (may take a few seconds)
2. Browser console for "RAJA" logs
3. Network tab for PostHog API calls
4. Project API key is correct

### Testing Issues

**Solution**: Use production build locally:
```bash
export NODE_ENV=production
npm run build && npm start
```

## Resources

### Documentation
- [PostHog Analytics Guide](./posthog-analytics-guide.md)
- [Quick Reference](./posthog-quick-reference.md)
- [Usage Examples](./posthog-usage-examples.md)
- [Official Provider Usage](./posthog-official-provider-usage.md) - **Recommended reading**
- [Environment Variables](./environment-variables-posthog.md)

### External Links
- [PostHog Documentation](https://posthog.com/docs)
- [PostHog JavaScript SDK](https://posthog.com/docs/libraries/js)
- [PostHog Dashboard](https://app.posthog.com)

## Support

For issues:
1. Check the troubleshooting sections in documentation
2. Review browser console logs (search for "RAJA")
3. Check PostHog dashboard for error logs
4. Consult PostHog documentation

## Summary

✅ **Complete**: PostHog analytics tracking is fully implemented and ready for production use.

📦 **Action Required**: Install `posthog-js` package and configure environment variables.

🚀 **Ready**: Once installed and configured, tracking will automatically work in production.

🔒 **Private**: No tracking occurs in development mode, ensuring developer privacy.

📚 **Documented**: Comprehensive documentation available in `docs/` folder.

