/**
 * Layout classes for the diagram chat page. Tailwind JIT only picks up complete
 * class strings — keep these as literals (do not build via template literals).
 */

/** Global app header uses `h-16` (4rem), plus the sunset banner (0 when not shown). */
export const DIAGRAM_CHAT_PAGE_ROOT_HEIGHT_CLASS =
  "min-h-0 h-[calc(100vh-4rem-var(--sunset-banner-height,0px))]";

/** Persist chat/code panel visible vs. maximized canvas on the diagram page (desktop). */
export const EDITOR_PANEL_COLLAPSED_STORAGE_KEY = "ai-diagram-maker-editor-panel-collapsed";

/**
 * Main canvas scroll region under header + diagram chrome (breadcrumb row).
 * If that chrome height changes, update this literal and the comment.
 */
export const DIAGRAM_CANVAS_OUTER_SCROLL_HEIGHT_CLASS =
  "h-[calc(100vh-73px-var(--sunset-banner-height,0px))]";

/** Inner canvas reserves vertical space for outer padding (`p-2` / `p-4` band). */
export const DIAGRAM_CANVAS_CONTENT_AREA_HEIGHT_CLASS =
  "h-[calc(100%-2rem)]";
