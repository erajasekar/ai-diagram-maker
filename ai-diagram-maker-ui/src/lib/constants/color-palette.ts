/**
 * Preset color palettes for the node color picker.
 * Organized by semantic purpose, optimized for software engineering diagrams.
 */

/**
 * Soft pastel fills — ideal for node backgrounds with dark text.
 * Covers the 10 most common component categories in engineering diagrams.
 */
export const SOFT_FILLS = [
  '#DBEAFE', // Blue   — Services, APIs, core components
  '#DCFCE7', // Green  — Databases, success states, healthy systems
  '#CCFBF1', // Teal   — Network, messaging, event queues
  '#EDE9FE', // Purple — Auth, security, middleware
  '#FED7AA', // Orange — Infrastructure, workers, build pipelines
  '#FECACA', // Red    — Errors, alerts, external dependencies
  '#FEF08A', // Yellow — Decisions, gateways, conditionals
  '#CFFAFE', // Cyan   — Caches, CDN, static assets
  '#FCE7F3', // Rose   — UI/Frontend, user-facing components
  '#D9F99D', // Lime   — Monitoring, logging, observability
] as const;

/**
 * Bold saturated fills — for emphasis nodes, headers, callout boxes.
 * Use with white text (font-color: "#FFFFFF").
 */
export const BOLD_FILLS = [
  '#3B82F6', // Blue
  '#22C55E', // Green
  '#14B8A6', // Teal
  '#8B5CF6', // Purple
  '#F97316', // Orange
  '#EF4444', // Red
  '#EAB308', // Yellow
  '#06B6D4', // Cyan
  '#EC4899', // Rose
  '#64748B', // Slate
] as const;

/**
 * Neutral fills — infrastructure layers, containers, disabled states.
 * Uses Tailwind Slate scale.
 */
export const NEUTRALS = [
  '#FFFFFF', // White
  '#F8FAFC', // Slate 50  — near-white
  '#E2E8F0', // Slate 200 — light gray
  '#94A3B8', // Slate 400 — medium gray
  '#64748B', // Slate 500 — gray
  '#334155', // Slate 700 — dark gray
  '#1E293B', // Slate 800 — near-black
  '#000000', // Black
] as const;

export const ALL_PRESET_COLORS = [
  ...SOFT_FILLS,
  ...BOLD_FILLS,
  ...NEUTRALS,
] as const;
