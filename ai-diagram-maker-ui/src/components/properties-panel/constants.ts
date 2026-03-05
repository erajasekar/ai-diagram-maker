/**
 * Constants for properties panel components
 */

/** Debounce delay (ms) for auto-saving property changes */
export const DEBOUNCE_MS = 500;

/** Max content length for inline markdown input; above this use popover */
export const MARKDOWN_INLINE_CHAR_THRESHOLD = 15;

/** Max plain-text label length shown inline in the bottom bar; above this use LabelEditDialog */
export const LABEL_LONG_CHAR_THRESHOLD = 25;

/** Label input container class */
export const LABEL_INPUT_CLASS = 'flex items-center gap-2 min-w-[200px]';

/** Standard input class for property bars */
export const INPUT_CLASS = 'text-sm h-8';

/** Placeholder for label inputs */
export const LABEL_PLACEHOLDER = 'Enter label';

/** Placeholder for markdown content */
export const MARKDOWN_PLACEHOLDER = 'Markdown content...';

/** Markdown inline input min width class */
export const MARKDOWN_INLINE_INPUT_CLASS = 'text-sm h-8 min-w-[120px]';

/** Popover trigger icon button size */
export const POPOVER_ICON_BUTTON_CLASS = 'h-8 w-8';

/** Tooltip content class for property bar tooltips */
export const TOOLTIP_CONTENT_CLASS = 'bg-primary text-primary-foreground';

/** Stroke width allowed range (D2 max border width) */
export const STROKE_WIDTH_MIN = 1;
export const STROKE_WIDTH_MAX = 15;

/** Clamp stroke width to allowed range */
export function clampStrokeWidth(value: number | string): number {
  const n = typeof value === 'string' ? parseInt(value, 10) : value;
  const v = Number.isNaN(n) ? STROKE_WIDTH_MIN : n;
  return Math.min(STROKE_WIDTH_MAX, Math.max(STROKE_WIDTH_MIN, v));
}

/** Stroke width presets */
export const STROKE_WIDTH_PRESETS = [
  { value: '1', label: 'Thin', preview: 'h-[1px]' },
  { value: '2', label: 'Normal', preview: 'h-[2px]' },
  { value: '3', label: 'Medium', preview: 'h-[3px]' },
  { value: '4', label: 'Thick', preview: 'h-[4px]' },
  { value: '6', label: 'Extra Thick', preview: 'h-[6px]' },
] as const;

/** Line style presets (stroke-dash values) */
export const LINE_STYLE_PRESETS = [
  { value: '', label: 'Solid', pattern: 'solid' as const },
  { value: '3', label: 'Dashed', pattern: 'dashed' as const },
  { value: '5', label: 'Long Dash', pattern: 'long-dashed' as const },
] as const;

/** Arrow/connection type options */
export const ARROW_STYLES = [
  { value: '->', label: 'Forward', description: 'a → b' },
  { value: '<-', label: 'Backward', description: 'a ← b' },
  { value: '<->', label: 'Bidirectional', description: 'a ↔ b' },
  { value: '--', label: 'Undirected', description: 'a — b' },
] as const;

/** Popover positioning */
export const POPOVER_SIDE = 'top' as const;
export const POPOVER_ALIGN = 'start' as const;

/** Bottom panel max height when not embedded */
export const PANEL_MAX_HEIGHT = '120px';

/** Content container class when embedded */
export const CONTENT_EMBEDDED_CLASS = 'px-2 py-1 max-w-[78vw]';

/** Gap between toolbar segments when embedded (tighter so icons sit closer) */
export const CONTENT_EMBEDDED_GAP_CLASS = 'gap-2';

/** Content container class when not embedded */
export const CONTENT_DEFAULT_CLASS = 'px-6 py-3';

/** Default color when hex is invalid (for display) */
export const DEFAULT_DISPLAY_COLOR = '#FFFFFF';

/** Placeholder for custom color input */
export const CUSTOM_COLOR_PLACEHOLDER = '#000000';
