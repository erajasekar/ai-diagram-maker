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

