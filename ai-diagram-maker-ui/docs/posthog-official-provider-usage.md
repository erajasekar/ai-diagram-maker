# Using the Official PostHog React Provider

## Overview

The PostHog integration uses the **official PostHog React provider** from `posthog-js/react`, wrapped with production-only logic. This provides better integration, access to official hooks, and easier maintenance.

## Implementation Approach

### Custom Wrapper Around Official Provider

Our implementation wraps the official `PostHogProvider` from `posthog-js/react`:

```tsx
import { PostHogProvider as PHProvider } from 'posthog-js/react';

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  // Production-only logic
  const shouldTrack = isProduction && posthogKey && posthogHost;
  
  if (!shouldTrack) {
    return <>{children}</>; // Skip PostHog in development
  }
  
  // Use official provider in production
  return (
    <PHProvider client={posthog}>
      {children}
    </PHProvider>
  );
}
```

### Benefits

1. **Official Support**: Uses PostHog's maintained React integration
2. **React Hooks**: Access to `usePostHog()` hook for cleaner component code
3. **Better Integration**: Automatic context management and proper React lifecycle handling
4. **Production-Only**: Our wrapper ensures tracking only happens in production
5. **Feature Flags**: Easy access to PostHog feature flags via hooks

## Usage Patterns

### 1. React Components (Recommended: Use Hook)

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';

export function MyComponent() {
  const posthog = usePostHog();
  
  const handleClick = () => {
    // Production check is handled automatically by our wrapper
    posthog?.capture('button_clicked', {
      buttonName: 'submit',
      location: 'header'
    });
  };
  
  return <button onClick={handleClick}>Submit</button>;
}
```

**Why this is better:**
- Cleaner, more React-idiomatic code
- Automatic context management
- Type-safe with TypeScript
- No need to import `posthog` singleton

### 2. Non-Component Contexts (Use Helper Functions)

For server actions, utilities, or non-React code:

```typescript
import { trackEvent, identifyUser, resetUser } from '@/components/providers/PostHogProvider';

// Server action
export async function createDiagram(data: DiagramData) {
  const diagram = await db.diagram.create({ data });
  
  trackEvent('diagram_created', {
    type: data.type,
    nodeCount: data.nodes.length
  });
  
  return diagram;
}

// Utility function
export function handleLogout() {
  resetUser();
  // ... logout logic
}
```

## Hook vs Helper Functions

| Context | Recommended Approach | Why |
|---------|---------------------|-----|
| React Components | `usePostHog()` hook | Cleaner, type-safe, React-idiomatic |
| Server Actions | Helper functions | Hooks can't be used in server code |
| Utility Functions | Helper functions | Hooks only work in components |
| Event Handlers | `usePostHog()` hook | Better performance, proper context |

## Advanced Features with Hook

### Feature Flags

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';
import { useEffect, useState } from 'react';

export function FeatureFlaggedComponent() {
  const posthog = usePostHog();
  const [showNewUI, setShowNewUI] = useState(false);
  
  useEffect(() => {
    if (posthog) {
      const flagValue = posthog.isFeatureEnabled('new-ui-design');
      setShowNewUI(!!flagValue);
    }
  }, [posthog]);
  
  return showNewUI ? <NewUI /> : <OldUI />;
}
```

### User Properties

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';
import { useEffect } from 'react';

export function UserProfile({ user }: { user: User }) {
  const posthog = usePostHog();
  
  useEffect(() => {
    if (posthog && user) {
      // Identify user
      posthog.identify(user.id, {
        email: user.email,
        name: user.name,
        plan: user.subscriptionPlan
      });
    }
  }, [posthog, user]);
  
  return <div>{/* Profile UI */}</div>;
}
```

### Cohorts and Groups

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';

export function TeamComponent({ team }: { team: Team }) {
  const posthog = usePostHog();
  
  const handleAction = () => {
    // Track with group context
    posthog?.group('company', team.companyId);
    posthog?.capture('team_action', {
      teamId: team.id,
      teamSize: team.members.length
    });
  };
  
  return <button onClick={handleAction}>Team Action</button>;
}
```

## Production-Only Logic

Our wrapper automatically handles production checks:

```typescript
// ✅ This is handled automatically
const shouldTrack = isProduction && posthogKey && posthogHost;

if (!shouldTrack) {
  return <>{children}</>; // No PostHog context in development
}
```

**What this means:**
- In development: `usePostHog()` returns `undefined`, no events sent
- In production: `usePostHog()` returns PostHog instance, events sent normally
- No need to check environment in your code (but using optional chaining `?.` is good practice)

## Migration Guide

If you have existing code using the helper functions, you can migrate to hooks:

### Before (Helper Function)

```typescript
import { trackEvent } from '@/components/providers/PostHogProvider';

export function OldComponent() {
  const handleClick = () => {
    trackEvent('button_clicked');
  };
  
  return <button onClick={handleClick}>Click</button>;
}
```

### After (Hook - Recommended)

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';

export function NewComponent() {
  const posthog = usePostHog();
  
  const handleClick = () => {
    posthog?.capture('button_clicked');
  };
  
  return <button onClick={handleClick}>Click</button>;
}
```

**Migration steps:**
1. Add `'use client'` directive if not present
2. Import `usePostHog` instead of `trackEvent`
3. Call the hook at component level
4. Replace `trackEvent(...)` with `posthog?.capture(...)`
5. Use optional chaining `?.` for safety

## Best Practices

### ✅ Do

```typescript
// Use hook in components
const posthog = usePostHog();
posthog?.capture('event_name'); // Optional chaining

// Use helper functions in server actions
trackEvent('event_name'); // Production check built-in

// Capture meaningful properties
posthog?.capture('diagram_created', {
  type: 'flowchart',
  nodeCount: 10
});
```

### ❌ Don't

```typescript
// Don't use hooks outside components
export function utility() {
  const posthog = usePostHog(); // ❌ Error: hooks only in components
}

// Don't forget optional chaining
posthog.capture('event'); // ❌ Could crash in development

// Don't check production manually (it's handled for you)
if (process.env.NODE_ENV === 'production') { // ❌ Unnecessary
  posthog?.capture('event');
}
```

## Debugging

### Check if PostHog is Available

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';

export function DebugComponent() {
  const posthog = usePostHog();
  
  console.log('PostHog available:', !!posthog);
  console.log('PostHog loaded:', posthog?.__loaded);
  
  return <div>Check console</div>;
}
```

### Expected Behavior

| Environment | `posthog` value | Events sent? | Console log |
|-------------|----------------|--------------|-------------|
| Development | `undefined` | ❌ No | "tracking disabled" |
| Production (no config) | `undefined` | ❌ No | "missing config" |
| Production (configured) | PostHog instance | ✅ Yes | "initialized" |

## Summary

- **React Components**: Use `usePostHog()` hook (recommended)
- **Server/Utils**: Use helper functions (`trackEvent`, etc.)
- **Production Only**: Handled automatically by our wrapper
- **Official Provider**: Better integration, hooks, and features
- **Type Safety**: Full TypeScript support

This approach gives you the best of both worlds: the power and maintainability of the official PostHog React integration, with the safety of production-only tracking.

## Related Documentation

- [PostHog Implementation Summary](./posthog-implementation-summary.md)
- [PostHog Quick Reference](./posthog-quick-reference.md)
- [PostHog Usage Examples](./posthog-usage-examples.md)
- [Official PostHog React Docs](https://posthog.com/docs/libraries/react)

