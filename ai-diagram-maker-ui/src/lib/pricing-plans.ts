/**
 * Centralized Pricing Plans Configuration
 * Single source of truth for all pricing information across the app
 */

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

// LemonSqueezy variant IDs - extracted from checkout URLs
const VARIANT_IDS = {
    PLUS_MONTHLY: '5a88b43e-8f43-4044-86fb-647131540f9f',
    PLUS_YEARLY: '600ce2c8-a341-4490-9565-28eec6cad075',
    MAX_MONTHLY: '15057d46-1e65-4118-b437-8c9568c463d3',
    MAX_YEARLY: '98e72a5e-d86e-4882-b206-1801c0046fc2',
};

const LEMON_SQUEEZY_CHECKOUT_BASE = 'https://aidiagrammaker.lemonsqueezy.com/buy';

export const PRICING_PLANS: PricingPlan[] = [
    {
        name: 'Plus',
        price: {
            monthly: 5,
            yearly: 48,
        },
        description: 'Advanced features for power users',
        features: [
            'Everything in Basic',
            '200 AI credits/month',
            'Diagram revision history 30 days',
            'Priority support',
            'Early access to new features',
        ],
        checkoutUrl: {
            monthly: `${LEMON_SQUEEZY_CHECKOUT_BASE}/${VARIANT_IDS.PLUS_MONTHLY}`,
            yearly: `${LEMON_SQUEEZY_CHECKOUT_BASE}/${VARIANT_IDS.PLUS_YEARLY}`,
        },
        popular: true,
    },
    {
        name: 'Max',
        price: {
            monthly: 10,
            yearly: 96,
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
            monthly: `${LEMON_SQUEEZY_CHECKOUT_BASE}/${VARIANT_IDS.MAX_MONTHLY}`,
            yearly: `${LEMON_SQUEEZY_CHECKOUT_BASE}/${VARIANT_IDS.MAX_YEARLY}`,
        },
    },
];

/**
 * Get checkout URL for a specific plan and billing cycle
 */
export function getCheckoutUrl(planName: string, billingCycle: 'monthly' | 'yearly'): string {
    const plan = PRICING_PLANS.find(p => p.name.toLowerCase() === planName.toLowerCase());
    if (!plan) {
        console.warn(`Plan "${planName}" not found, using default checkout URL`);
        return LEMON_SQUEEZY_CHECKOUT_BASE;
    }
    return plan.checkoutUrl[billingCycle];
}

/**
 * Calculate yearly savings for a plan
 */
export function calculateYearlySavings(plan: PricingPlan): number {
    return (plan.price.monthly * 12) - plan.price.yearly;
}
