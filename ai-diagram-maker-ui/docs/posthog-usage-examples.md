# PostHog Usage Examples

Practical examples showing how to integrate PostHog analytics tracking in various scenarios.

## Example 1: Button Click Tracking

```typescript
'use client';

import { Button } from '@/components/ui/button';
import { trackEvent } from '@/components/providers/PostHogProvider';

export function ExportButton({ diagram }: { diagram: Diagram }) {
  const handleExport = async (format: 'png' | 'svg' | 'pdf') => {
    // Track the export action
    trackEvent('diagram_exported', {
      format,
      diagramType: diagram.type,
      nodeCount: diagram.nodes.length,
      edgeCount: diagram.edges.length,
    });

    // Perform the export
    await exportDiagram(diagram, format);
  };

  return (
    <div className="flex gap-2">
      <Button onClick={() => handleExport('png')}>
        Export as PNG
      </Button>
      <Button onClick={() => handleExport('svg')}>
        Export as SVG
      </Button>
      <Button onClick={() => handleExport('pdf')}>
        Export as PDF
      </Button>
    </div>
  );
}
```

## Example 2: Form Submission Tracking

```typescript
'use client';

import { useState } from 'react';
import { trackEvent } from '@/components/providers/PostHogProvider';

export function DiagramSettingsForm() {
  const [settings, setSettings] = useState({
    layout: 'dagre',
    theme: 'light',
    autoLayout: true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Track form submission
    trackEvent('diagram_settings_updated', {
      layout: settings.layout,
      theme: settings.theme,
      autoLayout: settings.autoLayout,
      changedFields: Object.keys(settings).length,
    });

    // Save settings
    await saveSettings(settings);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
      <button type="submit">Save Settings</button>
    </form>
  );
}
```

## Example 3: User Authentication Tracking

```typescript
'use client';

import { useEffect } from 'react';
import { identifyUser, resetUser, trackEvent } from '@/components/providers/PostHogProvider';
import { useUser } from '@/hooks/useUser';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();

  useEffect(() => {
    if (user) {
      // Identify user when logged in
      identifyUser(user.id, {
        email: user.email,
        name: user.name,
        plan: user.subscriptionPlan,
        signupDate: user.createdAt,
      });

      // Track login event
      trackEvent('user_logged_in', {
        loginMethod: user.loginMethod,
        hasSubscription: !!user.subscriptionPlan,
      });
    } else {
      // Reset when logged out
      resetUser();
    }
  }, [user]);

  return <>{children}</>;
}
```

## Example 4: API Call Success/Failure Tracking

```typescript
'use client';

import { trackEvent } from '@/components/providers/PostHogProvider';

export async function generateDiagramWithAI(prompt: string) {
  const startTime = Date.now();
  
  try {
    // Make API call
    const response = await fetch('/api/generate-diagram', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      throw new Error('Generation failed');
    }

    const diagram = await response.json();
    const duration = Date.now() - startTime;

    // Track successful generation
    trackEvent('ai_diagram_generated', {
      success: true,
      promptLength: prompt.length,
      nodeCount: diagram.nodes.length,
      generationTime: duration,
      modelUsed: diagram.modelUsed,
    });

    return diagram;
  } catch (error) {
    const duration = Date.now() - startTime;

    // Track failed generation
    trackEvent('ai_diagram_generation_failed', {
      success: false,
      promptLength: prompt.length,
      errorType: error.message,
      generationTime: duration,
    });

    throw error;
  }
}
```

## Example 5: Page View Tracking (Automatic + Custom)

```typescript
'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/components/providers/PostHogProvider';

export function DashboardPage() {
  const { diagrams, user } = useDashboardData();

  useEffect(() => {
    // Automatic pageview is already tracked by PostHogProvider
    // But we can add custom context
    trackEvent('dashboard_viewed', {
      diagramCount: diagrams.length,
      hasSubscription: !!user.subscription,
      userPlan: user.subscriptionPlan || 'free',
      daysActive: calculateDaysActive(user.createdAt),
    });
  }, [diagrams, user]);

  return (
    <div>
      <h1>Dashboard</h1>
      {/* Dashboard content */}
    </div>
  );
}
```

## Example 6: Feature Usage Tracking

```typescript
'use client';

import { trackEvent } from '@/components/providers/PostHogProvider';

export function AICodeAnalyzer() {
  const analyzeCode = async (code: string, language: string) => {
    trackEvent('code_analysis_started', {
      language,
      codeLength: code.length,
      linesOfCode: code.split('\n').length,
    });

    try {
      const result = await analyzeCodeWithAI(code, language);
      
      trackEvent('code_analysis_completed', {
        language,
        codeLength: code.length,
        issuesFound: result.issues.length,
        analysisTime: result.duration,
      });

      return result;
    } catch (error) {
      trackEvent('code_analysis_failed', {
        language,
        errorType: error.message,
      });
      throw error;
    }
  };

  return (
    <div>
      {/* Code analyzer UI */}
    </div>
  );
}
```

## Example 7: Subscription Event Tracking

```typescript
'use client';

import { useEffect } from 'react';
import { trackEvent, setUserProperties } from '@/components/providers/PostHogProvider';

export function CheckoutSuccess({ plan, price }: { plan: string; price: number }) {
  useEffect(() => {
    // Track successful purchase
    trackEvent('subscription_purchased', {
      plan,
      price,
      billingCycle: 'monthly',
      paymentMethod: 'credit_card',
    });

    // Update user properties
    setUserProperties({
      subscriptionPlan: plan,
      subscriptionStatus: 'active',
      subscriptionStartDate: new Date().toISOString(),
      lifetimeValue: price,
    });
  }, [plan, price]);

  return (
    <div>
      <h1>Welcome to {plan} Plan!</h1>
    </div>
  );
}
```

## Example 8: Error Tracking

```typescript
'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/components/providers/PostHogProvider';

export function ErrorBoundaryComponent({ error }: { error: Error }) {
  useEffect(() => {
    // Track error occurrence
    trackEvent('error_occurred', {
      errorMessage: error.message,
      errorStack: error.stack?.substring(0, 200), // First 200 chars
      errorType: error.name,
      page: window.location.pathname,
      userAgent: navigator.userAgent,
    });
  }, [error]);

  return (
    <div>
      <h1>Something went wrong</h1>
      <p>We've been notified about this error.</p>
    </div>
  );
}
```

## Example 9: User Engagement Tracking

```typescript
'use client';

import { useEffect, useRef } from 'react';
import { trackEvent } from '@/components/providers/PostHogProvider';

export function DiagramEditor({ diagram }: { diagram: Diagram }) {
  const startTimeRef = useRef(Date.now());
  const actionsCountRef = useRef(0);

  const handleNodeAdd = () => {
    actionsCountRef.current += 1;
    trackEvent('node_added', {
      diagramId: diagram.id,
      totalNodes: diagram.nodes.length + 1,
    });
  };

  const handleNodeDelete = () => {
    actionsCountRef.current += 1;
    trackEvent('node_deleted', {
      diagramId: diagram.id,
      totalNodes: diagram.nodes.length - 1,
    });
  };

  useEffect(() => {
    // Track session end when component unmounts
    return () => {
      const sessionDuration = Date.now() - startTimeRef.current;
      trackEvent('editor_session_ended', {
        diagramId: diagram.id,
        sessionDuration,
        actionsPerformed: actionsCountRef.current,
        finalNodeCount: diagram.nodes.length,
      });
    };
  }, [diagram]);

  return (
    <div>
      {/* Editor UI */}
    </div>
  );
}
```

## Example 10: A/B Test Tracking

```typescript
'use client';

import { useEffect, useState } from 'react';
import { trackEvent } from '@/components/providers/PostHogProvider';
import { getPostHog } from '@/components/providers/PostHogProvider';

export function PricingPage() {
  const [variant, setVariant] = useState<'control' | 'variant-a' | 'variant-b'>('control');

  useEffect(() => {
    const posthog = getPostHog();
    if (posthog) {
      // Get feature flag for A/B test
      const testVariant = posthog.getFeatureFlag('pricing-page-test');
      setVariant(testVariant as typeof variant);

      // Track which variant user saw
      trackEvent('pricing_page_viewed', {
        variant: testVariant,
      });
    }
  }, []);

  const handlePlanSelect = (plan: string) => {
    trackEvent('pricing_plan_selected', {
      variant,
      plan,
    });
  };

  return (
    <div>
      {/* Show pricing based on variant */}
    </div>
  );
}
```

## Example 11: Search Tracking

```typescript
'use client';

import { useState } from 'react';
import { trackEvent } from '@/components/providers/PostHogProvider';

export function DiagramSearch() {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    const results = await searchDiagrams(query);

    trackEvent('search_performed', {
      query: query.substring(0, 50), // First 50 chars only
      queryLength: query.length,
      resultsCount: results.length,
      hasResults: results.length > 0,
    });

    // Track if user found what they were looking for
    if (results.length === 0) {
      trackEvent('search_no_results', {
        query: query.substring(0, 50),
      });
    }
  };

  return (
    <input
      type="search"
      value={searchQuery}
      onChange={(e) => handleSearch(e.target.value)}
      placeholder="Search diagrams..."
    />
  );
}
```

## Example 12: Template Usage Tracking

```typescript
'use client';

import { trackEvent } from '@/components/providers/PostHogProvider';

export function TemplateGallery({ templates }: { templates: Template[] }) {
  const handleTemplateSelect = (template: Template) => {
    trackEvent('template_selected', {
      templateId: template.id,
      templateName: template.name,
      templateCategory: template.category,
      isPremium: template.isPremium,
    });

    // Create diagram from template
    createDiagramFromTemplate(template);
  };

  const handleTemplatePreview = (template: Template) => {
    trackEvent('template_previewed', {
      templateId: template.id,
      templateName: template.name,
    });
  };

  return (
    <div className="grid grid-cols-3 gap-4">
      {templates.map((template) => (
        <div
          key={template.id}
          onClick={() => handleTemplateSelect(template)}
          onMouseEnter={() => handleTemplatePreview(template)}
        >
          {/* Template card */}
        </div>
      ))}
    </div>
  );
}
```

## Best Practices from Examples

### 1. Track User Intent
Always track the action AND the context:
```typescript
trackEvent('export_clicked', {
  format: 'png',
  diagramType: 'flowchart',  // Context
  nodeCount: 15,              // Context
});
```

### 2. Track Time-Based Metrics
Measure duration for important operations:
```typescript
const startTime = Date.now();
// ... operation ...
const duration = Date.now() - startTime;
trackEvent('operation_completed', { duration });
```

### 3. Track Success AND Failure
Always track both outcomes:
```typescript
try {
  // ... operation ...
  trackEvent('operation_success', { /* details */ });
} catch (error) {
  trackEvent('operation_failed', { error: error.message });
}
```

### 4. Use Meaningful Property Names
Be descriptive and consistent:
```typescript
// Good
trackEvent('diagram_created', {
  nodeCount: 10,
  edgeCount: 15,
  generatedByAI: true
});

// Less useful
trackEvent('diagram_created', {
  n: 10,
  e: 15,
  ai: true
});
```

### 5. Don't Overtrack
Track meaningful actions, not every mouse movement:
```typescript
// Good - Track significant actions
onClick={() => trackEvent('button_clicked')}

// Bad - Too much noise
onMouseMove={() => trackEvent('mouse_moved')}
```

## Related Documentation

- [PostHog Quick Reference](./posthog-quick-reference.md)
- [PostHog Analytics Guide](./posthog-analytics-guide.md)

