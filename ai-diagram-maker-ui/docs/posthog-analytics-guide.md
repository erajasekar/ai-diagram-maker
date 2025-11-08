# PostHog Analytics Integration Guide

This guide explains how PostHog analytics tracking is integrated into the AI Diagram Maker application.

## Overview

PostHog is configured to track user behavior and application usage. The implementation includes:

- **Production-only tracking**: Events are only sent in production, not on local development machines
- **Automatic pageview tracking**: Route changes are automatically tracked
- **Privacy-first configuration**: Sensitive inputs are masked in session recordings
- **Helper functions**: Easy-to-use functions for custom event tracking

## Configuration

### Environment Variables

Add the following environment variables to your `.env` file:

```bash
# PostHog Analytics
NEXT_PUBLIC_POSTHOG_KEY=your-posthog-project-key
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com  # or your PostHog instance URL
```

### Configuration Access

PostHog configuration is accessed through the centralized config system:

```typescript
import { config } from '@/lib/config';

const posthogKey = config.analytics.posthog.key;
const posthogHost = config.analytics.posthog.host;
```

## How It Works

### 1. Provider Setup

The `PostHogProvider` component is integrated into the root layout (`src/app/layout.tsx`):

```tsx
<PostHogProvider>
  <ThemeProvider>
    <SWRProvider>
      {children}
    </SWRProvider>
  </ThemeProvider>
</PostHogProvider>
```

### 2. Production-Only Tracking

Events are only sent when **all** of the following conditions are met:

- `NODE_ENV=production` (production environment)
- `NEXT_PUBLIC_POSTHOG_KEY` is set
- `NEXT_PUBLIC_POSTHOG_HOST` is set

**Local development** (NODE_ENV=development) will **NOT** send any events to PostHog.

### 3. Automatic Pageview Tracking

The provider automatically tracks pageviews when:
- The route changes (pathname updates)
- Query parameters change
- Page loads for the first time

## Usage

### Tracking Custom Events

Import and use the tracking helper functions in your components:

```typescript
import { trackEvent } from '@/components/providers/PostHogProvider';

// Track a simple event
trackEvent('button_clicked');

// Track an event with properties
trackEvent('diagram_created', {
  diagramType: 'flowchart',
  nodeCount: 10,
  source: 'ai_generation'
});
```

### Identifying Users

When a user logs in or signs up, identify them:

```typescript
import { identifyUser, setUserProperties } from '@/components/providers/PostHogProvider';

// Identify user
identifyUser(user.id, {
  email: user.email,
  name: user.name,
  plan: user.subscriptionPlan
});

// Update user properties
setUserProperties({
  lastLogin: new Date().toISOString(),
  totalDiagrams: 42
});
```

### Resetting User Session

On logout, reset the user session:

```typescript
import { resetUser } from '@/components/providers/PostHogProvider';

// Reset user session
resetUser();
```

### Advanced Usage

For advanced PostHog features, access the PostHog instance directly:

```typescript
import { getPostHog } from '@/components/providers/PostHogProvider';

const posthog = getPostHog();
if (posthog) {
  // Use PostHog API directly
  posthog.featureFlags.onFeatureFlags(() => {
    if (posthog.isFeatureEnabled('new-diagram-ui')) {
      // Show new UI
    }
  });
}
```

## Example Events to Track

Here are some recommended events to track in your application:

```typescript
// User Actions
trackEvent('user_signup', { method: 'email' });
trackEvent('user_login', { method: 'email' });
trackEvent('user_logout');

// Diagram Actions
trackEvent('diagram_created', { 
  type: 'flowchart',
  nodeCount: 10,
  generationMethod: 'ai'
});
trackEvent('diagram_edited', { editType: 'node_added' });
trackEvent('diagram_exported', { format: 'png' });
trackEvent('diagram_shared');

// Subscription Events
trackEvent('subscription_started', { plan: 'pro' });
trackEvent('subscription_upgraded', { from: 'free', to: 'pro' });
trackEvent('subscription_cancelled', { reason: 'too_expensive' });

// Feature Usage
trackEvent('ai_query_submitted', { promptLength: 150 });
trackEvent('code_analyzed', { language: 'typescript', linesOfCode: 500 });
trackEvent('template_used', { templateId: 'microservices-architecture' });
```

## Privacy & Security

### Session Recording Settings

The integration is configured with privacy-first settings:

```typescript
session_recording: {
  maskAllInputs: true,              // Mask all input fields
  maskTextSelector: '[data-sensitive]'  // Mask elements with data-sensitive attribute
}
```

### Masking Sensitive Data

To mask sensitive elements in session recordings, add the `data-sensitive` attribute:

```tsx
<div data-sensitive>
  User's private information
</div>
```

### GDPR Compliance

PostHog is GDPR-compliant. For additional compliance:

1. **Cookie consent**: Consider implementing a cookie consent banner
2. **Privacy policy**: Update your privacy policy to mention PostHog usage
3. **Data retention**: Configure data retention settings in PostHog dashboard
4. **User opt-out**: Implement user opt-out functionality if required

## Debugging

### Development Mode

In development mode, tracking events will log to console but won't send to PostHog:

```
RAJA: PostHog tracking disabled (not in production or missing config)
```

### Production Mode

In production, you'll see confirmation logs:

```
RAJA: PostHog initialized in production mode
RAJA: PostHog pageview tracked: https://example.com/dashboard
RAJA: PostHog event tracked: diagram_created { type: 'flowchart' }
```

### Verifying Events

1. Check browser console for tracking logs (search for "RAJA")
2. Open PostHog dashboard to see live events
3. Use PostHog's event debugger for real-time verification

## Troubleshooting

### Events Not Appearing in PostHog

**Check environment:**
- Verify `NODE_ENV=production`
- Confirm environment variables are set correctly
- Check browser console for initialization logs

**Check configuration:**
```typescript
import { config } from '@/lib/config';

console.log('Environment:', config.env.nodeEnv);
console.log('Is Production:', config.env.isProduction);
console.log('PostHog Key:', config.analytics.posthog.key ? 'Set' : 'Not set');
console.log('PostHog Host:', config.analytics.posthog.host ? 'Set' : 'Not set');
```

**Check browser console:**
- Look for PostHog initialization messages
- Check for any JavaScript errors
- Verify PostHog library is loaded (check Network tab)

### Local Testing

To test PostHog integration locally:

1. Temporarily set `NODE_ENV=production` in your local environment
2. Add PostHog credentials to `.env.local`
3. Run `npm run build && npm start`
4. Verify events appear in PostHog dashboard
5. **Remember to revert NODE_ENV for normal development**

## Best Practices

### 1. Consistent Event Naming

Use a consistent naming convention for events:
- Use snake_case: `diagram_created` (not `diagramCreated` or `Diagram Created`)
- Use past tense: `button_clicked` (not `button_click`)
- Be specific: `diagram_exported_as_png` (not `export`)

### 2. Meaningful Properties

Include useful context in event properties:
```typescript
// Good
trackEvent('diagram_created', {
  type: 'flowchart',
  nodeCount: 10,
  edgeCount: 15,
  generationTime: 2.5,
  userPlan: 'pro'
});

// Less useful
trackEvent('diagram_created');
```

### 3. Don't Track PII

Never send personally identifiable information in event properties:
```typescript
// Bad - Don't do this
trackEvent('form_submitted', {
  email: user.email,  // ❌ PII
  phone: user.phone   // ❌ PII
});

// Good
trackEvent('form_submitted', {
  userId: user.id,           // ✅ Non-PII identifier
  formType: 'contact',       // ✅ General property
  hasEmail: !!user.email     // ✅ Boolean flag
});
```

### 4. Track Key User Journeys

Focus on tracking events that matter for:
- User onboarding flow
- Core feature usage
- Conversion funnels
- Error states and issues

## Related Files

- **Provider Implementation**: `src/components/providers/PostHogProvider.tsx`
- **Configuration**: `src/lib/config.ts`
- **Root Layout**: `src/app/layout.tsx`

## Additional Resources

- [PostHog Documentation](https://posthog.com/docs)
- [PostHog JavaScript SDK](https://posthog.com/docs/libraries/js)
- [Event Tracking Best Practices](https://posthog.com/docs/data/events)
- [Privacy & GDPR Guide](https://posthog.com/docs/privacy)

## Support

For issues or questions about PostHog integration:
1. Check the troubleshooting section above
2. Review PostHog dashboard for error logs
3. Check browser console for tracking messages (search for "RAJA")
4. Consult PostHog documentation for advanced features

