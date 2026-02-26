/**
 * Utility types and constants for D2 layout engine selection.
 *
 * Supported engines (TALA is intentionally excluded):
 *   elk   — ELK (Eclipse Layout Kernel): adaptive, flexible routing for complex diagrams, default
 *   dagre — Dagre: strict hierarchical top-down layout, great for simple directed graphs
 */

export type D2LayoutEngine = 'dagre' | 'elk';

export const DEFAULT_LAYOUT_ENGINE: D2LayoutEngine = 'elk';

/** Human-readable names shown in the layout picker button and list */
export const D2_LAYOUT_LABELS: Record<D2LayoutEngine, string> = {
  elk: 'Adaptive',
  dagre: 'Hierarchical',
};

/** Descriptions shown as tooltips when hovering over each option */
export const D2_LAYOUT_DESCRIPTIONS: Record<D2LayoutEngine, string> = {
  elk: 'Adaptive routing that handles complex, irregular diagrams with smarter edge placement',
  dagre: 'Strict top-down tree structure, best for simple directed graphs and flow charts',
};
