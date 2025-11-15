/**
 * Pricing Constants
 * Centralized constants for pricing, checkout URLs, and feedback forms
 */

// LemonSqueezy variant IDs - extracted from checkout URLs
export const LEMONSQUEEZY_VARIANT_IDS = {
    PLUS_MONTHLY: '5a88b43e-8f43-4044-86fb-647131540f9f',
    PLUS_YEARLY: '600ce2c8-a341-4490-9565-28eec6cad075',
    MAX_MONTHLY: '15057d46-1e65-4118-b437-8c9568c463d3',
    MAX_YEARLY: '98e72a5e-d86e-4882-b206-1801c0046fc2',
} as const;

// LemonSqueezy base checkout URL
export const LEMONSQUEEZY_CHECKOUT_BASE_URL = 'https://aidiagrammaker.lemonsqueezy.com/buy';

// Feedback form URL for discount coupon
export const FEEDBACK_FORM_URL =
    'https://docs.google.com/forms/d/e/1FAIpQLSesokBA63b1X25kl1d7lzyfntvnvfw1VwVFMsWGTpYgIRJsqQ/viewform?usp=sharing&ouid=108172729616425055592';

// Discount percentage for feedback survey
export const FEEDBACK_DISCOUNT_PERCENTAGE = 40;

