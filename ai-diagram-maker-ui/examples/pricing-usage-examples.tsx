/**
 * Example Usage of Pricing Components
 * 
 * This file demonstrates various ways to use the pricing modal
 * and related utilities across the application.
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PricingModal } from '@/components/pricing';
import { PRICING_PLANS, getCheckoutUrl, calculateYearlySavings } from '@/lib/pricing-plans';
import { Crown } from 'lucide-react';

/**
 * Example 1: Simple Upgrade Button
 * Most common use case - just show the pricing modal
 */
export function SimpleUpgradeButton() {
    const [showPricing, setShowPricing] = useState(false);

    return (
        <>
            <Button onClick={() => setShowPricing(true)}>
                <Crown className="w-4 h-4 mr-2" />
                Upgrade Plan
            </Button>

            <PricingModal
                open={showPricing}
                onOpenChange={setShowPricing}
            />
        </>
    );
}

/**
 * Example 2: Conditional Upgrade Button
 * Show only when user needs to upgrade
 */
export function ConditionalUpgradeButton({ hasCredits }: { hasCredits: boolean }) {
    const [showPricing, setShowPricing] = useState(false);

    if (hasCredits) {
        return null; // Don't show if user has credits
    }

    return (
        <>
            <div className="text-center space-y-4">
                <p className="text-muted-foreground">
                    You've run out of credits. Upgrade to continue creating amazing diagrams!
                </p>
                <Button
                    onClick={() => setShowPricing(true)}
                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                >
                    <Crown className="w-4 h-4 mr-2" />
                    View Pricing Plans
                </Button>
            </div>

            <PricingModal
                open={showPricing}
                onOpenChange={setShowPricing}
            />
        </>
    );
}

/**
 * Example 3: Direct Checkout Link
 * For use in emails, landing pages, etc.
 */
export function DirectCheckoutLink() {
    const plusYearlyUrl = getCheckoutUrl('Plus', 'yearly');

    return (
        <a
            href={plusYearlyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
        >
            Subscribe to Plus (Yearly) - Save $12
        </a>
    );
}

/**
 * Example 4: Display Pricing Info
 * Show pricing information without the modal
 */
export function PricingInfo() {
    return (
        <div className="space-y-4">
            {PRICING_PLANS.map((plan) => {
                const savings = calculateYearlySavings(plan);

                return (
                    <div key={plan.name} className="border rounded-lg p-4">
                        <h3 className="text-xl font-bold">{plan.name}</h3>
                        <p className="text-sm text-muted-foreground">{plan.description}</p>

                        <div className="mt-4 space-y-2">
                            <div>
                                <span className="font-semibold">Monthly:</span> ${plan.price.monthly}/month
                            </div>
                            <div>
                                <span className="font-semibold">Yearly:</span> ${plan.price.yearly}/year
                                {savings > 0 && (
                                    <span className="text-green-600 ml-2">
                                        (Save ${savings})
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="mt-4">
                            <p className="text-sm font-semibold mb-2">Features:</p>
                            <ul className="text-sm space-y-1">
                                {plan.features.map((feature, index) => (
                                    <li key={index}>• {feature}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

/**
 * Example 5: Custom Trigger Button
 * Use your own button design
 */
export function CustomTriggerButton() {
    const [showPricing, setShowPricing] = useState(false);

    return (
        <>
            <button
                onClick={() => setShowPricing(true)}
                className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg hover:from-purple-600 hover:to-blue-600 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
                <div className="flex items-center space-x-2">
                    <Crown className="w-5 h-5" />
                    <span className="font-semibold">Unlock Pro Features</span>
                </div>
            </button>

            <PricingModal
                open={showPricing}
                onOpenChange={setShowPricing}
            />
        </>
    );
}

/**
 * Example 6: Get Specific Plan URLs
 * For programmatic use
 */
export function getPlanUrls() {
    return {
        plusMonthly: getCheckoutUrl('Plus', 'monthly'),
        plusYearly: getCheckoutUrl('Plus', 'yearly'),
        maxMonthly: getCheckoutUrl('Max', 'monthly'),
        maxYearly: getCheckoutUrl('Max', 'yearly'),
    };
}

/**
 * Example 7: Feature Gate Component
 * Show upgrade prompt when feature requires premium
 */
export function FeatureGate({
    hasAccess,
    featureName,
    children
}: {
    hasAccess: boolean;
    featureName: string;
    children: React.ReactNode;
}) {
    const [showPricing, setShowPricing] = useState(false);

    if (hasAccess) {
        return <>{children}</>;
    }

    return (
        <>
            <div className="border-2 border-dashed border-muted rounded-lg p-8 text-center space-y-4">
                <div className="text-4xl">🔒</div>
                <h3 className="text-xl font-bold">Premium Feature</h3>
                <p className="text-muted-foreground">
                    {featureName} is available for Plus and Max subscribers
                </p>
                <Button
                    onClick={() => setShowPricing(true)}
                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                >
                    <Crown className="w-4 h-4 mr-2" />
                    Upgrade to Unlock
                </Button>
            </div>

            <PricingModal
                open={showPricing}
                onOpenChange={setShowPricing}
            />
        </>
    );
}

/**
 * Usage Examples in Different Contexts:
 * 
 * 1. In Chat Interface (already implemented):
 *    - Show upgrade button when no credits
 * 
 * 2. In Account/Settings Page:
 *    <SimpleUpgradeButton />
 * 
 * 3. In Feature-locked Components:
 *    <FeatureGate hasAccess={isPremium} featureName="Advanced Templates">
 *      <AdvancedTemplates />
 *    </FeatureGate>
 * 
 * 4. In Marketing/Landing Page:
 *    <PricingInfo />
 * 
 * 5. In Email Templates (use direct URLs):
 *    const urls = getPlanUrls();
 *    <a href={urls.plusYearly}>Subscribe Now</a>
 */
