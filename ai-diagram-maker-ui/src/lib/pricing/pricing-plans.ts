/**
 * Centralized pricing for in-app UI (e.g. PricingModal).
 * Display amounts should match the public pricing page (`ai-diagram-maker-landing-page` → `src/pages/pricing.astro`).
 */

import {
    LEMONSQUEEZY_VARIANT_IDS,
    LEMONSQUEEZY_CHECKOUT_BASE_URL,
} from '@/lib/pricing/pricing-constants';

export interface PricingPlan {
    name: string;
    price: {
        monthly: number;
        yearly: number;
    };
    description: string;
    features: string[];
    checkoutUrl: {
        monthly: string;
        yearly: string;
    };
    popular?: boolean;
}

export const PRICING_PLANS: PricingPlan[] = [
    {
        name: 'Plus',
        price: {
            monthly: 10,
            yearly: 96,
        },
        description: 'Advanced features for power users',
        features: [
            'Everything in Basic',
            '250 AI credits/month',
            'Diagram revision history 30 days',
            'Priority support',
            'Early access to new features',
        ],
        checkoutUrl: {
            monthly: `${LEMONSQUEEZY_CHECKOUT_BASE_URL}/${LEMONSQUEEZY_VARIANT_IDS.PLUS_MONTHLY}`,
            yearly: `${LEMONSQUEEZY_CHECKOUT_BASE_URL}/${LEMONSQUEEZY_VARIANT_IDS.PLUS_YEARLY}`,
        },
        popular: true,
    },
    {
        name: 'Max',
        price: {
            monthly: 20,
            yearly: 192,
        },
        description: 'Maximum power and features',
        features: [
            'Everything in Basic',
            '500 AI credits/month',
            'Diagram revision history 90 days',
            'Priority support',
            'Early access to new features',
        ],
        checkoutUrl: {
            monthly: `${LEMONSQUEEZY_CHECKOUT_BASE_URL}/${LEMONSQUEEZY_VARIANT_IDS.MAX_MONTHLY}`,
            yearly: `${LEMONSQUEEZY_CHECKOUT_BASE_URL}/${LEMONSQUEEZY_VARIANT_IDS.MAX_YEARLY}`,
        },
    },
];

/** Display rows for Pay-as-you-go card (checkout URL is shared; user selects tier in Lemon Squeezy). */
export const PAY_AS_YOU_GO_TIERS = [
    { priceUsd: 5, credits: 100 },
    { priceUsd: 10, credits: 200 },
    { priceUsd: 15, credits: 300 },
] as const;

/**
 * Get checkout URL for a specific plan and billing cycle
 */
export function getCheckoutUrl(planName: string, billingCycle: 'monthly' | 'yearly'): string {
    const plan = PRICING_PLANS.find(p => p.name.toLowerCase() === planName.toLowerCase());
    if (!plan) {
        console.warn(`Plan "${planName}" not found, using default checkout URL`);
        return LEMONSQUEEZY_CHECKOUT_BASE_URL;
    }
    return plan.checkoutUrl[billingCycle];
}

/**
 * Calculate yearly savings for a plan
 */
export function calculateYearlySavings(plan: PricingPlan): number {
    return (plan.price.monthly * 12) - plan.price.yearly;
}

