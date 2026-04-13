/**
 * Types for the welcome / empty-chat prompt cards (Phase 1 onboarding).
 * Copy, icon map, and card rows live in `@/lib/constants/welcome-prompt-cards.catalog`.
 */

export type PromptCardIconId =
  | "server"
  | "git-branch"
  | "git-merge"
  | "database"
  | "layers"
  | "upload"
  | "sparkles";

export interface PromptCardDefinition {
  id: string;
  title: string;
  description: string;
  prompt: string;
  iconId: PromptCardIconId;
  /** When true, card is shown on narrow viewports (under 768px); desktop shows all cards */
  includeOnNarrowViewport?: boolean;
}

export interface ChatEmptyStateStrings {
  heading: string;
  subtitle: string;
  uploadTitle: string;
  uploadDescription: string;
  planModeTip: string;
}

/** Static UI choices for the empty state shell (icons referenced in `PROMPT_CARD_ICON_MAP`) */
export interface ChatEmptyStateUiConfig {
  headerIconId: PromptCardIconId;
}

/** Sent with the chat request so predefined welcome D2 resolves by stable id (exact prompt match is a fallback). */
export interface WelcomePromptCardSelection {
  prompt: string;
  cardId: string;
}

export interface ChatEmptyStateProps {
  onPromptSelect: (selection: WelcomePromptCardSelection) => void;
  onCodeUpload: () => void;
  showCodeUpload?: boolean;
}
