/** Chat + canvas header mount after view switches; a short delay before first DOM poll. */
export const TOUR_TARGET_INITIAL_DELAY_MS = 50;

export const TOUR_TARGET_POLL_MS = 100;

export const TOUR_TARGET_MAX_POLLS = 28;

/** After first diagram render on `/diagram/new`, delay before starting Joyride (fit-to-page, layout settle). */
export const ONBOARDING_AUTO_TOUR_DELAY_MS = 800;

/** Joyride narrows fixed pixel `width` when viewport is smaller (matches library default behavior). */
export const JOYRIDE_TOOLTIP_VIEWPORT_GUTTER_PX = 30;

/** Tailwind literal: max width ~380px, capped on narrow viewports (Joyride default width). */
export const JOYRIDE_TOOLTIP_MAX_WIDTH_CLASS =
  "max-w-[min(23.75rem,calc(100vw-2rem))]";

/** When tooltip has no title, `aria-label` fallback for the dialog. */
export const ONBOARDING_TOUR_ARIA_LABEL_FALLBACK = "Product tour";
