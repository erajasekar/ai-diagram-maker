/**
 * Pricing Constants
 * Centralized constants for pricing, checkout URLs, and feedback forms
 */

// LemonSqueezy variant IDs - extracted from checkout URLs
export const LEMONSQUEEZY_VARIANT_IDS = {
    PLUS_MONTHLY: '929cc139-2ff4-485d-8bf7-81aa22e04b51',
    PLUS_YEARLY: 'b8c942d6-eefa-4e0d-8baf-836a1c1fa84d',
    MAX_MONTHLY: 'df52bf8c-1e8c-4900-a684-6d13ea6dc560',
    MAX_YEARLY: '6090c3b1-f48b-42de-8ef9-48becddfbc02',
} as const;

// LemonSqueezy base checkout URL
export const LEMONSQUEEZY_CHECKOUT_BASE_URL = 'https://aidiagrammaker.lemonsqueezy.com/buy';

// Feedback form URL for discount coupon
export const FEEDBACK_FORM_URL =
    'https://docs.google.com/forms/d/e/1FAIpQLSesokBA63b1X25kl1d7lzyfntvnvfw1VwVFMsWGTpYgIRJsqQ/viewform?usp=sharing&ouid=108172729616425055592';

// Discount percentage for feedback survey
export const FEEDBACK_DISCOUNT_PERCENTAGE = 40;

/**
 * Single "Pay as you go" product checkout — lists $5 / $10 / $15 as variants on one page.
 * All in-app PAYG buttons use this URL; do not use numeric dashboard ids (1551594, …) in paths — those 404.
 * Webhooks still use per-variant numeric ids in PAYG_VARIANT_CREDITS below.
 */
export const LEMONSQUEEZY_PAYG_SHARED_CHECKOUT_URL = `${LEMONSQUEEZY_CHECKOUT_BASE_URL}/40a14848-764f-414f-b36f-362e4cb1f796`;

/**
 * Maps variant id from order webhooks (`first_order_item.variant_id`) → credits.
 * Dashboard-style numeric ids; not valid as `/checkout/buy/<id>` path segments on hosted checkout.
 */
const PAYG_VARIANT_CREDITS: Record<string, { credits: number; priceUsd: number }> = {
    '1555057': { credits: 100, priceUsd: 5 },
    '1555070': { credits: 200, priceUsd: 10 },
    '1555071': { credits: 300, priceUsd: 15 },
};

/** Maps Lemon Squeezy variant id (as string) → credits and price for PAYG webhook fulfillment */
export function getPaygPackByVariantId(
    variantId: string | number | null | undefined
): { credits: number; priceUsd: number } | null {
    if (variantId === null || variantId === undefined) return null;
    const key = String(variantId).trim();
    return PAYG_VARIANT_CREDITS[key] ?? null;
}

