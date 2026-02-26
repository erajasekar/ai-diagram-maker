/**
 * Utility types and constants for D2 layout engine selection.
 *
 * Supported engines (TALA is intentionally excluded):
 *   elk   — ELK (Eclipse Layout Kernel): hierarchical, smarter edge routing, default
 *   dagre — Dagre: fast, lightweight, great for simple directed graphs
 */

export type D2LayoutEngine = 'dagre' | 'elk';

export const DEFAULT_LAYOUT_ENGINE: D2LayoutEngine = 'elk';

/** Human-readable names shown in the layout picker button and list */
export const D2_LAYOUT_LABELS: Record<D2LayoutEngine, string> = {
  elk: 'Smart Layout',
  dagre: 'Fast Layout',
};

/** Descriptions shown as tooltips when hovering over each option */
export const D2_LAYOUT_DESCRIPTIONS: Record<D2LayoutEngine, string> = {
  elk: 'Best for complex diagrams — hierarchical with smarter edge routing',
  dagre: 'Great for simple directed graphs — faster, lightweight',
};
