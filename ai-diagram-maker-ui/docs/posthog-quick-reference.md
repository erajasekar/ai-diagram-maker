# PostHog Quick Reference

Quick reference guide for using PostHog analytics in the AI Diagram Maker application.

## Quick Start

### 1. Set Environment Variables

```bash
# .env or .env.production
NEXT_PUBLIC_POSTHOG_KEY=phc_xxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
```

### 2. Import Tracking Functions

```typescript
// For React components - use the official hook (recommended)
import { usePostHog } from '@/components/providers/PostHogProvider';

// For non-component contexts (server actions, utilities)
import { 
  trackEvent, 
  identifyUser, 
  setUserProperties, 
  resetUser 
} from '@/components/providers/PostHogProvider';
```

## Common Patterns

### Track Button Click (Using Hook - Recommended)

```typescript
'use client';

import { usePostHog } from '@/components/providers/PostHogProvider';

function ExportButton() {
  const posthog = usePostHog();
  
  const handleClick = () => {
    posthog?.capture('export_button_clicked', { format: 'png' });
    handleExport();
  };
  
  return <Button onClick={handleClick}>Export</Button>;
}
```

### Track Button Click (Using Helper Function)

```typescript
import { trackEvent } from '@/components/providers/PostHogProvider';

<Button 
  onClick={() => {
    trackEvent('export_button_clicked', { format: 'png' });
    handleExport();
  }}
>
  Export
</Button>
```

### Track Form Submission

```typescript
const handleSubmit = async (data: FormData) => {
  trackEvent('form_submitted', {
    formType: 'diagram_settings',
    fieldCount: Object.keys(data).length
  });
  
  await submitForm(data);
};
```

### Identify User on Login

```typescript
// After successful login
const handleLoginSuccess = (user: User) => {
  identifyUser(user.id, {
    email: user.email,
    plan: user.subscriptionPlan,
    signupDate: user.createdAt
  });
};
```

### Reset User on Logout

```typescript
const handleLogout = async () => {
  resetUser();
  await signOut();
};
```

### Track Feature Usage

```typescript
const generateDiagram = async (prompt: string) => {
  const startTime = Date.now();
  
  try {
    const result = await generateWithAI(prompt);
    
    trackEvent('diagram_generated', {
      success: true,
      promptLength: prompt.length,
      nodeCount: result.nodes.length,
      generationTime: Date.now() - startTime
    });
    
    return result;
  } catch (error) {
    trackEvent('diagram_generation_failed', {
      error: error.message,
      promptLength: prompt.length,
      generationTime: Date.now() - startTime
    });
    throw error;
  }
};
```

### Track Page-Specific Actions

```typescript
// In a dashboard component
useEffect(() => {
  trackEvent('dashboard_viewed', {
    diagramCount: diagrams.length,
    hasSubscription: !!user?.subscription
  });
}, []);
```

### Track Subscription Events

```typescript
const handleSubscriptionSuccess = (plan: string) => {
  trackEvent('subscription_purchased', {
    plan,
    price: getPlanPrice(plan),
    billingCycle: 'monthly'
  });
  
  setUserProperties({
    subscriptionPlan: plan,
    subscriptionStatus: 'active',
    subscriptionStartDate: new Date().toISOString()
  });
};
```

## Event Naming Conventions

| Event Type | Pattern | Example |
|------------|---------|---------|
| User actions | `{object}_{past_tense_verb}` | `button_clicked`, `diagram_created` |
| Feature usage | `{feature}_{action}` | `ai_generation_started`, `code_analyzed` |
| Errors | `{feature}_failed` | `export_failed`, `save_failed` |
| Page views | `{page}_viewed` | `dashboard_viewed`, `pricing_viewed` |

## Common Events Cheat Sheet

```typescript
// Authentication
trackEvent('user_signup', { method: 'email' });
trackEvent('user_login', { method: 'google' });
trackEvent('user_logout');

// Diagram Actions
trackEvent('diagram_created', { type: 'flowchart' });
trackEvent('diagram_edited', { changeType: 'node_added' });
trackEvent('diagram_deleted');
trackEvent('diagram_exported', { format: 'svg' });
trackEvent('diagram_shared', { method: 'link' });

// AI Features
trackEvent('ai_query_submitted', { promptLength: 150 });
trackEvent('ai_suggestion_accepted');
trackEvent('ai_suggestion_rejected');

// Subscription
trackEvent('pricing_viewed');
trackEvent('checkout_started', { plan: 'pro' });
trackEvent('subscription_purchased', { plan: 'pro' });
trackEvent('subscription_cancelled', { reason: 'cost' });

// Feature Usage
trackEvent('template_used', { templateId: 'architecture' });
trackEvent('shortcut_used', { shortcut: 'ctrl+s' });
trackEvent('theme_changed', { theme: 'dark' });

// Errors
trackEvent('error_occurred', { 
  errorType: 'network',
  page: 'diagram-editor'
});
```

## Properties Best Practices

### ✅ Good Properties

```typescript
trackEvent('diagram_created', {
  type: 'flowchart',           // String enum
  nodeCount: 10,               // Number
  generatedByAI: true,         // Boolean
  complexity: 'medium',        // String
  creationTime: 2.5,          // Float
  timestamp: Date.now()        // Timestamp
});
```

### ❌ Avoid

```typescript
trackEvent('diagram_created', {
  user: userObject,            // ❌ Don't send entire objects
  email: 'user@example.com',  // ❌ Don't send PII
  apiKey: 'secret',           // ❌ Don't send secrets
  undefined: undefined,        // ❌ Don't send undefined
  null: null                   // ❌ Don't send null
});
```

## Environment Check

```typescript
import { config } from '@/lib/config';

// Check if tracking is enabled
if (config.env.isProduction) {
  trackEvent('feature_used');
}
```

## Debugging Commands

```typescript
import { getPostHog } from '@/components/providers/PostHogProvider';

// Check if PostHog is loaded
const posthog = getPostHog();
console.log('PostHog loaded:', !!posthog);

// Check configuration
import { config } from '@/lib/config';
console.log('Environment:', config.env.nodeEnv);
console.log('PostHog Config:', {
  key: config.analytics.posthog.key ? 'Set' : 'Not set',
  host: config.analytics.posthog.host ? 'Set' : 'Not set'
});
```

## Production vs Development

| Environment | Tracking Enabled | Logs to Console |
|-------------|-----------------|-----------------|
| Development | ❌ No | ✅ Yes (disabled message) |
| Production | ✅ Yes | ✅ Yes (event confirmations) |
| Test | ❌ No | ✅ Yes (disabled message) |

## Remember

1. **Always use snake_case** for event names
2. **Use past tense** for user actions
3. **Never track PII** (emails, phone numbers, etc.)
4. **Include context** in properties when useful
5. **Test locally** by temporarily setting NODE_ENV=production
6. **Check console logs** for tracking confirmations (search "RAJA")

## Related Documentation

- [Full PostHog Guide](./posthog-analytics-guide.md)
- [Configuration Guide](./configuration.md)

