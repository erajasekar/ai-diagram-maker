# Monaco Editor Theme Configuration

## Overview

The Monaco code editor theme configuration has been centralized into a constants file for easier maintenance and consistency with the application's theme colors.

## Files Modified

### 1. `/src/lib/constants/editor-theme.ts` (New)

This file contains all theme-related constants for the Monaco editor:

#### Theme Colors

**Light Theme (`LIGHT_THEME_COLORS`)**
- Uses green tones for better readability and D2 syntax highlighting
- Background: white (`#ffffff`)
- Foreground: green-700 (`#166534`)
- Selection: green-300 (`#86efac`) - highly visible
- Line highlight: green-100 (`#dcfce7`) with green-200 border - clear contrast
- Range highlight: green-300 (`#a7f3d0`) with green-400 border (`#6ee7b7`) - bright and clearly visible for selected diagram elements

**Dark Theme (`DARK_THEME_COLORS`)**
- Uses green tones consistent with app's dark mode
- Background: slate-900 (`#0f172a`)
- Foreground: green-400 (`#4ade80`)
- Selection: green-700 (`#15803d`) - darker so text remains readable when manually selecting
- Line highlight: Custom medium-dark green (`#1e4532`) with green-800 border - bright enough to see, keeps text readable
- Range highlight: green-800 (`#166534`) with green-400 border (`#34d399`) - much brighter background and lighter border for excellent visibility when selecting canvas elements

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

## Range Highlight Border Implementation

Since Monaco Editor doesn't natively support borders for range highlights through theme colors, we implement a smart border system using editor decorations:

### How It Works

1. **Smart Border Logic**: Creates a box around the entire selection rather than borders on each line:
   - **Single line**: Full 1px border with rounded corners
   - **First line**: Top, left, and right 1px borders with top rounded corners
   - **Middle lines**: Left and right 1px borders only
   - **Last line**: Bottom, left, and right 1px borders with bottom rounded corners

2. **Background Color Override**: Uses `inlineClassName` to apply the correct range highlight background color, overriding Monaco's default selection color

3. **Multiple Decorations**: Applies different CSS classes to different lines for precise border control

4. **Dynamic Styling**: Border and background colors are injected dynamically based on the current theme

5. **Automatic Cleanup**: Decorations are automatically cleared when selection changes or component unmounts

6. **Theme-aware**: All colors defined in `/src/lib/constants/editor-theme.ts` for easy maintenance

This approach creates a clean, professional-looking box with the correct background color around selected code blocks when clicking canvas elements, providing excellent visual feedback with a subtle 1px border.

