/**
 * Sunset mode (product shutdown on Dec 31, 2026). See docs/SUNSET_PLAN.md §5.
 *
 * Client-safe: reads only the NEXT_PUBLIC_SUNSET_MODE build-time variable, so it can be
 * imported from both client and server components. Server code may also use `config.sunset`.
 */

export const SUNSET_SHUTDOWN_DATE = 'Dec 31, 2026';

export function isSunsetModeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_SUNSET_MODE === 'true';
}

export const SUNSET_COPY = {
  loginNoticeTitle: `AI Diagram Maker is shutting down on ${SUNSET_SHUTDOWN_DATE}.`,
  loginNoticeBody:
    'New sign-ups are closed. If you already have an account, sign in to export your diagrams (SVG, PNG or D2) before then.',
  bannerTitle: `AI Diagram Maker shuts down on ${SUNSET_SHUTDOWN_DATE}, and all data will be deleted.`,
  bannerBody: 'Export the diagrams you want to keep: open a diagram and use Export.',
  purchaseClosedTitle: 'Purchases are closed.',
  purchaseClosedBody: `AI Diagram Maker is shutting down on ${SUNSET_SHUTDOWN_DATE}.`,
  signupClosedTitle: 'New sign-ups are closed.',
  signupClosedBody: `AI Diagram Maker is shutting down on ${SUNSET_SHUTDOWN_DATE}. Learn more at www.aidiagrammaker.com/about-this-project`,
  apiKeyCreationClosed: `New API keys can't be created because AI Diagram Maker is shutting down on ${SUNSET_SHUTDOWN_DATE}.`,
  accountPurchasesClosed: `Purchases are closed. The product shuts down on ${SUNSET_SHUTDOWN_DATE}.`,
} as const;

export const SUNSET_STORY_URL = 'https://www.aidiagrammaker.com/about-this-project';
