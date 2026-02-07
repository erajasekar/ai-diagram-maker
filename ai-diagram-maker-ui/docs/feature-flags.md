# Feature Flags Guide

This document explains how to use and extend the feature flag system in the application.

## Overview

Feature flags allow you to control the availability of features across different environments (development, production, etc.) without changing code. This is useful for:

- Testing features in development before releasing to production
- Rolling out features gradually
- A/B testing
- Emergency feature toggles

## Configuration

Feature flags are managed through environment variables and centralized in `src/lib/config.ts`.

### Available Feature Flags

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `ENABLE_MOCK_RESPONSES` | `false` | Enable mock AI responses for testing |
| `LLM_CACHING_ENABLED` | `false` | Enable LLM response caching |
| `NEXT_PUBLIC_ENABLE_ICONS_FEATURE` | `false` | Enable the "Add icons to shapes" feature in chat |

## Usage

### 1. Setting Environment Variables

Add the feature flag to your `.env.local` file:

```bash
# Enable icons feature
NEXT_PUBLIC_ENABLE_ICONS_FEATURE=true

# Disable mock responses (default is false anyway)
ENABLE_MOCK_RESPONSES=false
```

### 2. Accessing Feature Flags in Code

Import the config and access the feature flag:

```typescript
import { config } from "@/lib/config";

// In your component or function
const isIconsEnabled = config.features.iconsEnabled;

if (isIconsEnabled) {
  // Show the feature
}
```

### 3. Example: Conditional Rendering

```typescript
import { config } from "@/lib/config";

export const MyComponent = () => {
  const showNewFeature = config.features.iconsEnabled;
  
  return (
    <div>
      {showNewFeature && (
        <Button>New Feature Button</Button>
      )}
    </div>
  );
};
```

## Adding New Feature Flags

Follow these steps to add a new feature flag:

### Step 1: Add to Environment Config Interface

Edit `src/lib/config.ts` and add your new flag to the `EnvironmentConfig` interface:

```typescript
interface EnvironmentConfig {
  // ... existing config ...
  
  // Feature Flags
  ENABLE_MOCK_RESPONSES: boolean;
  LLM_CACHING_ENABLED: boolean;
  NEXT_PUBLIC_ENABLE_ICONS_FEATURE: boolean;
  NEXT_PUBLIC_ENABLE_MY_NEW_FEATURE: boolean; // Add your new flag here
}
```

### Step 2: Add to Build-Time Config

Add the default value in the `loadConfig()` function's build-time section:

```typescript
if (isBuildTime()) {
  return {
    // ... other config ...
    ENABLE_MOCK_RESPONSES: false,
    LLM_CACHING_ENABLED: false,
    NEXT_PUBLIC_ENABLE_ICONS_FEATURE: false,
    NEXT_PUBLIC_ENABLE_MY_NEW_FEATURE: false, // Add default for build time
    // ... rest of config ...
  };
}
```

### Step 3: Add to Runtime Config

Add the environment variable parsing in the `loadConfig()` function's return statement:

```typescript
return {
  // ... other config ...
  
  // Feature Flags
  ENABLE_MOCK_RESPONSES: parseBoolean(process.env.ENABLE_MOCK_RESPONSES),
  LLM_CACHING_ENABLED: parseBoolean(process.env.LLM_CACHING_ENABLED, false),
  NEXT_PUBLIC_ENABLE_ICONS_FEATURE: parseBoolean(process.env.NEXT_PUBLIC_ENABLE_ICONS_FEATURE, false),
  NEXT_PUBLIC_ENABLE_MY_NEW_FEATURE: parseBoolean(process.env.NEXT_PUBLIC_ENABLE_MY_NEW_FEATURE, false), // Add here
  
  // ... rest of config ...
};
```

### Step 4: Add to ConfigProxy

Add a getter in the `ConfigProxy` class to make it easily accessible:

```typescript
class ConfigProxy {
  // ... other getters ...
  
  // Feature Flags
  get features() {
    const cfg = getConfig();
    return {
      mockResponses: cfg.ENABLE_MOCK_RESPONSES,
      llmCachingEnabled: cfg.LLM_CACHING_ENABLED,
      iconsEnabled: cfg.NEXT_PUBLIC_ENABLE_ICONS_FEATURE,
      myNewFeature: cfg.NEXT_PUBLIC_ENABLE_MY_NEW_FEATURE, // Add here with a nice name
    };
  }
}
```

### Step 5: Use in Your Code

Now you can use the feature flag:

```typescript
import { config } from "@/lib/config";

const showMyFeature = config.features.myNewFeature;
```

## Best Practices

1. **Default to Disabled**: New features should default to `false` in production
2. **Clear Naming**: Use descriptive names like `ENABLE_FEATURE_NAME` or `NEXT_PUBLIC_ENABLE_FEATURE_NAME`
3. **Use NEXT_PUBLIC_ for Client Components**: If the feature flag is used in a client component ("use client"), prefix it with `NEXT_PUBLIC_` to avoid hydration mismatches. This ensures the variable is available on both server and client.
4. **Documentation**: Update this file when adding new feature flags
5. **Environment Separation**: 
   - Use `.env.local` for development
   - Use `.env.prod` for production
   - Never commit `.env` files to git
6. **Cleanup**: Remove feature flags once features are stable and fully rolled out
7. **Testing**: Test both enabled and disabled states of features

## Example: Icons Feature Implementation

The icons feature is a good example of feature flag implementation:

1. **Environment Variable**: `NEXT_PUBLIC_ENABLE_ICONS_FEATURE`
2. **Config Access**: `config.features.iconsEnabled`
3. **Component Usage**: In `ModernChatInput.tsx`:

```typescript
import { config } from "@/lib/config";

export const ModernChatInput = ({ ... }) => {
  // Check if icons feature is enabled via feature flag
  const showIconsButton = config.features.iconsEnabled;
  
  return (
    <div>
      {/* Other buttons */}
      
      {showIconsButton && onIconsToggle && (
        <Button onClick={() => onIconsToggle(!iconsEnabled)}>
          <Sparkles />
        </Button>
      )}
    </div>
  );
};
```

## Troubleshooting

### Feature flag not working

1. Check if the environment variable is set in your `.env.local` file
2. Restart your development server after changing environment variables
3. Verify the variable name matches exactly (case-sensitive)
4. Check that you're using `config.features.featureName` with the correct property name

### Build errors

If you get build errors after adding a feature flag:

1. Ensure the flag is added to the build-time config section
2. Make sure all sections are updated (interface, build-time, runtime, ConfigProxy)
3. Run `npm run build` to check for TypeScript errors

## Environment-Specific Configuration

### Development
```bash
# .env.local
NEXT_PUBLIC_ENABLE_ICONS_FEATURE=true
ENABLE_MOCK_RESPONSES=false
```

### Production
```bash
# .env.prod or production environment
NEXT_PUBLIC_ENABLE_ICONS_FEATURE=false
ENABLE_MOCK_RESPONSES=false
```

This allows you to test features in development while keeping them disabled in production.
