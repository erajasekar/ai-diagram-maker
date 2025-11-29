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
  foreground: '#1e3a8a', // blue-900 for better readability
  
  // Line highlighting
  lineHighlight: '#f1f5f9', // slate-100
  lineHighlightBorder: '#e2e8f0', // slate-200
  
  // Selection colors - using primary/accent colors
  selection: '#bfdbfe', // blue-200 with opacity
  selectionHighlight: '#dbeafe', // blue-100
  inactiveSelection: '#e0e7ff', // indigo-100
  
  // Cursor
  cursor: '#2563eb', // blue-600
  
  // UI elements
  border: '#e2e8f0', // slate-200
  scrollbar: '#cbd5e1', // slate-300
  scrollbarHover: '#94a3b8', // slate-400
  
  // Range highlighting (for selected diagram elements)
  rangeHighlight: '#dbeafe', // blue-100
  
  // Active line number
  activeLineNumber: '#1e40af', // blue-800
  lineNumber: '#94a3b8', // slate-400
} as const;

/**
 * Dark Theme Colors
 * Based on the app's dark mode color scheme
 */
export const DARK_THEME_COLORS = {
  // Editor background and foreground - aligned with app's dark theme
  background: '#0f172a', // slate-900
  foreground: '#93c5fd', // blue-300 for better readability
  
  // Line highlighting
  lineHighlight: '#1e293b', // slate-800
  lineHighlightBorder: '#334155', // slate-700
  
  // Selection colors - using primary color with appropriate contrast
  selection: '#1e40af', // blue-800
  selectionHighlight: '#1e3a8a', // blue-900 with lower opacity
  inactiveSelection: '#1e293b', // slate-800
  
  // Cursor
  cursor: '#60a5fa', // blue-400
  
  // UI elements
  border: '#334155', // slate-700
  scrollbar: '#475569', // slate-600
  scrollbarHover: '#64748b', // slate-500
  
  // Range highlighting (for selected diagram elements)
  rangeHighlight: '#1e3a8a', // blue-900
  
  // Active line number
  activeLineNumber: '#60a5fa', // blue-400
  lineNumber: '#64748b', // slate-500
} as const;

/**
 * Monaco Editor Options Constants
 */
export const EDITOR_OPTIONS = {
  fontSize: 14,
  fontFamily: 'var(--font-mono), "Courier New", monospace',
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

