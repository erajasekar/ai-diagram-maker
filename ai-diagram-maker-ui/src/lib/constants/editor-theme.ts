/**
 * Monaco Editor Theme Configuration Constants
 * Centralized theme colors and settings for the code editor
 * Aligned with the application's theme color palette
 */

/**
 * Light Theme Colors
 * Based on the app's light mode color scheme
 */
export const LIGHT_THEME_COLORS = {
  // Editor background and foreground
  background: '#ffffff',
  foreground: '#166534', // green-700 - original green shade

  // Line highlighting - more visible
  lineHighlight: '#fef3c7', // green-100 for better visibility
  lineHighlightBorder: '#fef3c7', // green-200

  // Selection colors - more prominent
  // Selection colors - yellowish to contrast with green range highlights
  selection: '#fef3c7', // amber-100 (light yellow)
  selectionHighlight: '#fde68a', // amber-200
  inactiveSelection: '#fffbeb', // amber-50

  // Cursor
  cursor: '#16a34a', // green-600

  // UI elements
  border: '#e2e8f0', // slate-200
  scrollbar: '#cbd5e1', // slate-300
  scrollbarHover: '#94a3b8', // slate-400

  // Range highlighting (for selected diagram elements) - more visible
  rangeHighlight: '#a7f3d0', // green-300 - brighter and more visible
  rangeHighlightBorder: '#6ee7b7', // green-400 - lighter, more visible border
  
  // Selection within highlighted range - darker to be visible over rangeHighlight
  rangeSelectionBackground: '#6ee7b7', // green-400 - darker than rangeHighlight for visibility
  rangeSelectionForeground: '#166534', // green-800 - dark text for contrast

  // Active line number
  activeLineNumber: '#15803d', // green-700
  lineNumber: '#94a3b8', // slate-400
} as const;

/**
 * Dark Theme Colors
 * Based on the app's dark mode color scheme
 */
export const DARK_THEME_COLORS = {
  // Editor background and foreground - aligned with app's dark theme
  background: '#0f172a', // slate-900
  foreground: '#4ade80', // green-400 - original green shade

  // Line highlighting - bright and clearly visible
  lineHighlight: '#1e4532', // Medium dark green with excellent visibility
  lineHighlightBorder: '#166534', // green-800
  // Selection colors - darker so text remains readable
  selection: '#15803d', // green-700 - text remains visible
  selectionHighlight: '#166534', // green-800
  inactiveSelection: '#1e293b', // slate-800
  // Cursor
  cursor: '#4ade80', // green-400

  // UI elements
  border: '#334155', // slate-700
  scrollbar: '#475569', // slate-600
  scrollbarHover: '#64748b', // slate-500

  // Range highlighting (for selected diagram elements) - brighter for better visibility
  rangeHighlight: '#166534', // green-800 - much brighter and more visible
  rangeHighlightBorder: '#34d399', // green-400 - lighter, more vibrant border
  
  // Selection within highlighted range - lighter/brighter to be visible over rangeHighlight
  rangeSelectionBackground: '#22c55e', // green-500 - brighter than rangeHighlight for visibility
  rangeSelectionForeground: '#f0fdf4', // green-50 - light text for contrast

  // Active line number
  activeLineNumber: '#4ade80', // green-400
  lineNumber: '#64748b', // slate-500
} as const;

/**
 * Monaco Editor Options Constants
 */
export const EDITOR_OPTIONS = {
  fontSize: 14,
  fontFamily: 'var(--font-fira-code), "Fira Code", monospace',
  lineHeight: 1.5,
  tabSize: 2,
  scrollbarSize: 10,
  hoverDelay: 10000, // Effectively disable hover
} as const;

/**
 * Monaco Editor Feature Flags
 */
export const EDITOR_FEATURES = {
  minimap: false,
  scrollBeyondLastLine: false,
  wordWrap: true,
  renderWhitespace: 'selection',
  overviewRulerLanes: 0,
  contextMenu: true,
  links: false,
  colorDecorators: false,
  codeLens: false,
} as const;

/**
 * Theme Names
 */
export const EDITOR_THEME_NAMES = {
  light: 'd2-light',
  dark: 'd2-dark',
} as const;

/**
 * Helper function to get editor background color based on theme
 */
export function getEditorBackgroundColor(theme: 'light' | 'dark'): string {
  return theme === 'light' ? LIGHT_THEME_COLORS.background : DARK_THEME_COLORS.background;
}

/**
 * Helper function to get theme name for Monaco
 */
export function getMonacoThemeName(theme: 'light' | 'dark'): string {
  return theme === 'light' ? EDITOR_THEME_NAMES.light : EDITOR_THEME_NAMES.dark;
}

/**
 * UI Component Colors for CodeEditor
 */
export const UI_COLORS = {
  light: {
    headerBackground: 'bg-white',
    headerBorder: 'border-slate-200',
    dividerBackground: 'bg-slate-200',
    buttonHover: 'hover:bg-slate-100',
    copyIconDefault: 'text-slate-600',
    copyIconHover: 'hover:text-slate-900',
    copyIconSuccess: 'text-green-600',
  },
  dark: {
    headerBackground: 'bg-slate-800',
    headerBorder: 'border-slate-700',
    dividerBackground: 'bg-slate-700',
    buttonHover: 'hover:bg-slate-700',
    copyIconDefault: 'text-slate-300',
    copyIconHover: 'hover:text-slate-100',
    copyIconSuccess: 'text-green-400',
  }
} as const;

