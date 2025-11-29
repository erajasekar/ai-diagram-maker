# Monaco Editor Theme Configuration

## Overview

The Monaco code editor theme configuration has been centralized into a constants file for easier maintenance and consistency with the application's theme colors.

## Files Modified

### 1. `/src/lib/constants/editor-theme.ts` (New)

This file contains all theme-related constants for the Monaco editor:

#### Theme Colors

**Light Theme (`LIGHT_THEME_COLORS`)**
- Uses blue tones for better readability
- Background: white (`#ffffff`)
- Foreground: blue-900 (`#1e3a8a`)
- Selection: blue-200 (`#bfdbfe`)
- Line highlight: slate-100 (`#f1f5f9`)

**Dark Theme (`DARK_THEME_COLORS`)**
- Uses blue tones consistent with app's dark mode
- Background: slate-900 (`#0f172a`)
- Foreground: blue-300 (`#93c5fd`)
- Selection: blue-800 (`#1e40af`)
- Line highlight: slate-800 (`#1e293b`)

#### Editor Options

All Monaco editor configuration options are now centralized:
- Font size: 14px
- Font family: Uses app's mono font
- Line height: 1.5
- Tab size: 2 spaces
- Scrollbar size: 10px

#### UI Colors

Header, button, and icon colors for both light and dark themes are defined in `UI_COLORS`.

### 2. `/src/components/editor/CodeEditor.tsx` (Modified)

Refactored to use the constants file:

#### Key Changes

1. **Removed hardcoded colors**: All hardcoded hex values and Tailwind classes replaced with constants
2. **Improved theme consistency**: Editor colors now align with app's primary theme
3. **Better code highlighting**: Selection and range highlighting use theme-appropriate colors
4. **Maintainable UI**: Button, icon, and header colors now use centralized constants

#### Helper Functions Used

- `getEditorBackgroundColor(theme)`: Returns the appropriate background color
- `getMonacoThemeName(theme)`: Returns the Monaco theme name
- Theme colors accessed directly from `LIGHT_THEME_COLORS` and `DARK_THEME_COLORS`

## Benefits

1. **Easy Maintenance**: Change theme colors in one place
2. **Consistency**: All editor colors align with app theme
3. **Type Safety**: TypeScript constants ensure correct usage
4. **Readability**: Clear, descriptive constant names
5. **Scalability**: Easy to add new themes or modify existing ones

## Usage Example

```typescript
import {
  LIGHT_THEME_COLORS,
  DARK_THEME_COLORS,
  getEditorBackgroundColor,
  getMonacoThemeName,
} from '@/lib/constants/editor-theme';

// Get background color
const bgColor = getEditorBackgroundColor(theme);

// Get Monaco theme name
const monacoTheme = getMonacoThemeName(theme);

// Access specific colors
const selectionColor = theme === 'light' 
  ? LIGHT_THEME_COLORS.selection 
  : DARK_THEME_COLORS.selection;
```

## Future Enhancements

To modify the editor theme:

1. Update colors in `/src/lib/constants/editor-theme.ts`
2. No changes needed in the component files
3. Colors automatically apply to both Monaco editor and streaming view

## Color Palette Reference

The editor colors are designed to complement the app's main theme:
- Primary (light): `oklch(0.6215 0.1019 204.2535)` - Blue
- Primary (dark): `oklch(0.7672 0.1086 217.7597)` - Bright Blue
- See `/src/app/globals.css` for full color palette

