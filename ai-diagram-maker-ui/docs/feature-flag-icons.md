# Icons Feature Flag - Quick Reference

## Overview

The "Add icons to shapes" feature is controlled by the `NEXT_PUBLIC_ENABLE_ICONS_FEATURE` environment variable. This allows you to enable the feature in development while keeping it disabled in production.

> **Note**: The `NEXT_PUBLIC_` prefix is required because this feature flag is used in a client component. Without it, you'll get hydration errors due to server/client mismatches. Next.js only exposes `NEXT_PUBLIC_` prefixed variables to the browser.

## Quick Setup

### Enable in Development

Add this line to your `.env.local` file:

```bash
NEXT_PUBLIC_ENABLE_ICONS_FEATURE=true
```

Then restart your development server:

```bash
npm run dev
```

### Disable in Production

Either omit the variable or explicitly set it to false in your production environment:

```bash
NEXT_PUBLIC_ENABLE_ICONS_FEATURE=false
```

## What It Does

When `NEXT_PUBLIC_ENABLE_ICONS_FEATURE=true`:
- The sparkles (✨) button appears in the chat input interface
- Users can toggle icon integration on/off for their diagram generations
- The button appears next to the file attachment and code upload buttons

When `NEXT_PUBLIC_ENABLE_ICONS_FEATURE=false` (default):
- The icons button is completely hidden from the UI
- No icon-related functionality is available to users

## Visual Reference

### With Feature Enabled
```
┌─────────────────────────────────────────┐
│  Chat Input                             │
│  ┌────────────────────────────────────┐ │
│  │ Describe your diagram...           │ │
│  └────────────────────────────────────┘ │
│  📎 </> ✨                         [Send]│
│  ↑   ↑   ↑                               │
│  │   │   └─ Icons button (NEW)          │
│  │   └───── Code upload                 │
│  └─────── File attach                   │
└─────────────────────────────────────────┘
```

### With Feature Disabled
```
┌─────────────────────────────────────────┐
│  Chat Input                             │
│  ┌────────────────────────────────────┐ │
│  │ Describe your diagram...           │ │
│  └────────────────────────────────────┘ │
│  📎 </>                            [Send]│
│  ↑   ↑                                   │
│  │   └───── Code upload                 │
│  └─────── File attach                   │
└─────────────────────────────────────────┘
```

## Testing

### Test Enabled State
1. Set `NEXT_PUBLIC_ENABLE_ICONS_FEATURE=true` in `.env.local`
2. Restart dev server: `npm run dev`
3. Open the app in browser
4. Verify the sparkles button appears in the chat input
5. Click the button to toggle icons on/off
6. Verify the button changes appearance when active

### Test Disabled State
1. Set `NEXT_PUBLIC_ENABLE_ICONS_FEATURE=false` in `.env.local`
2. Restart dev server: `npm run dev`
3. Open the app in browser
4. Verify the sparkles button does NOT appear in the chat input
5. Verify only the attachment and code buttons are visible

## Implementation Details

The feature flag is implemented in three places:

### 1. Configuration (`src/lib/config.ts`)
```typescript
interface EnvironmentConfig {
  // ... other config
  NEXT_PUBLIC_ENABLE_ICONS_FEATURE: boolean;
}

// In ConfigProxy
get features() {
  return {
    iconsEnabled: cfg.NEXT_PUBLIC_ENABLE_ICONS_FEATURE,
  };
}
```

### 2. Component (`src/components/chat/ModernChatInput.tsx`)
```typescript
import { config } from "@/lib/config";

export const ModernChatInput = ({ ... }) => {
  // Check feature flag
  const showIconsButton = config.features.iconsEnabled;
  
  return (
    // ... other UI
    {showIconsButton && onIconsToggle && (
      <Button>
        <Sparkles /> {/* Icons button */}
      </Button>
    )}
  );
};
```

### 3. Props (Optional)
The `iconsEnabled` and `onIconsToggle` props are now optional in `ModernChatInputProps`:

```typescript
interface ModernChatInputProps {
  // ... other props
  iconsEnabled?: boolean;      // Optional
  onIconsToggle?: (enabled: boolean) => void; // Optional
}
```

## Troubleshooting

### Button Not Appearing

**Problem**: The icons button doesn't show up even with `NEXT_PUBLIC_ENABLE_ICONS_FEATURE=true`

**Solutions**:
1. Check if you restarted the dev server after changing `.env.local`
2. Verify the variable name is exactly `NEXT_PUBLIC_ENABLE_ICONS_FEATURE` (case-sensitive)
3. Check browser console for any errors
4. Verify `.env.local` is in the project root directory

### Button Appears in Production

**Problem**: The icons button shows in production when it shouldn't

**Solutions**:
1. Check production environment variables
2. Ensure `NEXT_PUBLIC_ENABLE_ICONS_FEATURE` is not set or is set to `false`
3. Verify the correct environment file is being used
4. Clear build cache and rebuild: `rm -rf .next && npm run build`

## Related Documentation

- [Feature Flags Guide](./feature-flags.md) - Complete guide to the feature flag system
- [Icon Integration Design](./icon-integration-design.md) - Design docs for icon feature
- [Icon Sizing Implementation](./icon-sizing-implementation.md) - Technical implementation details

## Migration Plan

Once the icons feature is stable and ready for production:

1. Enable in production by setting `NEXT_PUBLIC_ENABLE_ICONS_FEATURE=true`
2. Monitor for issues over 1-2 weeks
3. If stable, remove the feature flag:
   - Remove the conditional rendering in `ModernChatInput.tsx`
   - Make `iconsEnabled` and `onIconsToggle` required props again
   - Remove `NEXT_PUBLIC_ENABLE_ICONS_FEATURE` from config
   - Update documentation
