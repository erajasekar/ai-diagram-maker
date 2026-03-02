/**
 * Utility types and constants for D2 look/rendering mode.
 * Maps to the D2 render option `sketch` (Classic = false, Sketch = true).
 *
 * @see https://github.com/terrastruct/d2/tree/master/d2js/js - RenderOptions.sketch
 */

export type D2LookMode = 'classic' | 'sketch';

export const DEFAULT_LOOK_MODE: D2LookMode = 'classic';

/** Human-readable labels shown in the Look picker */
export const D2_LOOK_LABELS: Record<D2LookMode, string> = {
  classic: 'Classic',
  sketch: 'Sketch',
};

/** Descriptions for tooltips */
export const D2_LOOK_DESCRIPTIONS: Record<D2LookMode, string> = {
  classic: 'Standard crisp diagram rendering',
  sketch: 'Hand-drawn sketch style for a more casual look',
};
