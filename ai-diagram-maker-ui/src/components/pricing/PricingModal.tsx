"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
    PRICING_PLANS,
    calculateYearlySavings,
    PAY_AS_YOU_GO_TIERS,
} from "@/lib/pricing/pricing-plans";
import {
    FEEDBACK_FORM_URL,
    FEEDBACK_DISCOUNT_PERCENTAGE,
    LEMONSQUEEZY_PAYG_SHARED_CHECKOUT_URL,
} from "@/lib/pricing/pricing-constants";
import { recordUpgradeClickAction } from "@/app/actions/user-event-actions";
import {
    appMarketingDialogDescriptionClass,
    appMarketingDialogPrimaryCtaClass,
    appMarketingDialogTitleClass,
    pricingModalDialogContentClassName,
} from "@/lib/constants/app-dialog-styles";
import { isSunsetModeEnabled, SUNSET_COPY, SUNSET_SHUTDOWN_DATE } from "@/lib/sunset";

interface PricingModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

type BillingTab = 'monthly' | 'yearly' | 'pay_as_you_go';

export function PricingModal({ open, onOpenChange }: PricingModalProps) {
    const [billingTab, setBillingTab] = useState<BillingTab>('pay_as_you_go');
    const [selectedPlan, setSelectedPlan] = useState<string>('Plus');

    useEffect(() => {
        if (open) {
            setBillingTab('pay_as_you_go');
            setSelectedPlan('Plus');
        }
    }, [open]);

    const handlePlanCheckoutClick = (planName: string, checkoutUrl: string) => {
        void recordUpgradeClickAction({
            location: "pricing_modal",
            action: "plan_checkout_click",
            planName,
            billingCycle: billingTab === 'yearly' ? 'yearly' : 'monthly',
        });
        window.open(checkoutUrl, "_blank");
    };

    const handlePaygCheckoutClick = () => {
        void recordUpgradeClickAction({
            location: "pricing_modal",
            action: "payg_checkout_click",
        });
        window.open(LEMONSQUEEZY_PAYG_SHARED_CHECKOUT_URL, "_blank");
    };

    // Sunset mode: no plans, tiers or checkout links at all.
    if (isSunsetModeEnabled()) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className={appMarketingDialogTitleClass}>
                            {SUNSET_COPY.purchaseClosedTitle}
                        </DialogTitle>
                        <DialogDescription className={appMarketingDialogDescriptionClass}>
                            {SUNSET_COPY.purchaseClosedBody}
                        </DialogDescription>
                    </DialogHeader>
                    <p className="text-sm text-muted-foreground">
                        Your current plan features stay active until {SUNSET_SHUTDOWN_DATE}. Export the diagrams
                        you want to keep before then.
                    </p>
                    <div className="flex justify-end">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Close
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={pricingModalDialogContentClassName()}>
                <DialogHeader>
                    <DialogTitle className={appMarketingDialogTitleClass}>
                        Upgrade Your Plan
                    </DialogTitle>
                    <DialogDescription className={appMarketingDialogDescriptionClass}>
                        Choose the perfect plan for your needs
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 sm:space-y-6 mt-2 sm:mt-4">
                    {/* Billing: subscriptions or pay-as-you-go */}
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                        <button
                            type="button"
                            onClick={() => setBillingTab('pay_as_you_go')}
                            className={cn(
                                "px-3 sm:px-5 py-2 rounded-lg font-medium transition-all duration-200 text-sm sm:text-base",
                                billingTab === 'pay_as_you_go'
                                    ? "bg-primary text-primary-foreground shadow-md"
                                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                            )}
                        >
                            Pay as you go
                        </button>
                        <button
                            type="button"
                            onClick={() => setBillingTab('monthly')}
                            className={cn(
                                "px-3 sm:px-5 py-2 rounded-lg font-medium transition-all duration-200 text-sm sm:text-base",
                                billingTab === 'monthly'
                                    ? "bg-primary text-primary-foreground shadow-md"
                                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                            )}
                        >
                            Monthly
                        </button>
                        <button
                            type="button"
                            onClick={() => setBillingTab('yearly')}
                            className={cn(
                                "px-3 sm:px-5 py-2 rounded-lg font-medium transition-all duration-200 relative text-sm sm:text-base",
                                billingTab === 'yearly'
                                    ? "bg-primary text-primary-foreground shadow-md"
                                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                            )}
                        >
                            Yearly
                            <span className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                                Save
                            </span>
                        </button>
                    </div>

                    {/* Subscription plans */}
                    {billingTab !== 'pay_as_you_go' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        {PRICING_PLANS.map((plan) => {
                            const price = billingTab === 'monthly' ? plan.price.monthly : plan.price.yearly;
                            const savings = calculateYearlySavings(plan);
                            const isSelected = selectedPlan === plan.name;

                            return (
                                <Card
                                    key={plan.name}
                                    onClick={() => setSelectedPlan(plan.name)}
                                    className={cn(
                                        "relative transition-all duration-200 cursor-pointer bg-card border-border hover:border-primary/50",
                                        isSelected && "border-primary border-2 shadow-lg"
                                    )}
                                >
                                    {plan.popular && (
                                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                                            <div className="bg-primary text-primary-foreground text-sm px-4 py-1 rounded-full font-medium shadow-md">
                                                Most Popular
                                            </div>
                                        </div>
                                    )}

                                    <CardHeader className="text-center pb-4 pt-6">
                                        <h3 className="text-xl sm:text-2xl font-bold text-foreground">{plan.name}</h3>
                                        <p className="text-xs sm:text-sm text-muted-foreground">{plan.description}</p>

                                        <div className="mt-3 sm:mt-4">
                                            <div className="flex items-baseline justify-center gap-1">
                                                <span className="text-3xl sm:text-4xl font-bold text-foreground">${price}</span>
                                                <span className="text-sm sm:text-base text-muted-foreground">
                                                    /{billingTab === 'monthly' ? 'month' : 'year'}
                                                </span>
                                            </div>
                                            {billingTab === 'yearly' && (
                                                <p className="text-xs sm:text-sm text-green-600 dark:text-green-400 mt-1 font-medium">
                                                    Save ${savings}/year
                                                </p>
                                            )}
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-3 sm:space-y-4">
                                        <ul className="space-y-2 sm:space-y-3">
                                            {plan.features.map((feature, index) => (
                                                <li key={index} className="flex items-start gap-2">
                                                    <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                                                    <span className="text-xs sm:text-sm text-foreground">{feature}</span>
                                                </li>
                                            ))}
                                        </ul>

                                        <Button
                                            onClick={() =>
                                                handlePlanCheckoutClick(
                                                    plan.name,
                                                    plan.checkoutUrl[billingTab]
                                                )
                                            }
                                            className={cn("w-full", appMarketingDialogPrimaryCtaClass)}
                                        >
                                            Get {plan.name}
                                        </Button>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                    )}

                    {billingTab === 'pay_as_you_go' && (
                    <Card className="relative bg-card border-border">
                        <CardHeader className="text-center pb-2 pt-4 sm:pt-5">
                            <h3 className="text-lg sm:text-xl font-bold text-foreground">Pay as you go</h3>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-md mx-auto">
                                One-time AI credits. Choose $5, $10, or $15 on the secure Lemon Squeezy checkout.
                            </p>
                        </CardHeader>
                        <CardContent className="space-y-4 pb-5 sm:pb-6">
                            <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
                                {PAY_AS_YOU_GO_TIERS.map((tier) => (
                                    <div
                                        key={tier.priceUsd}
                                        className="flex justify-between items-center gap-4 px-4 py-3 sm:py-3.5 text-sm sm:text-base"
                                    >
                                        <span className="font-semibold text-foreground">${tier.priceUsd}</span>
                                        <span className="text-muted-foreground tabular-nums">{tier.credits} credits</span>
                                    </div>
                                ))}
                            </div>
                            <ul className="space-y-2 text-left">
                                <li className="flex items-start gap-2">
                                    <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                                    <span className="text-xs sm:text-sm text-foreground">
                                        Credits are added to your balance after payment.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                                    <span className="text-xs sm:text-sm text-foreground">
                                        Works with any plan, including Basic.
                                    </span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                                    <span className="text-xs sm:text-sm text-foreground">
                                        Pay-as-you-go credit carries forward when your billing cycle resets.
                                    </span>
                                </li>
                            </ul>
                            <Button
                                type="button"
                                onClick={handlePaygCheckoutClick}
                                className={cn("w-full", appMarketingDialogPrimaryCtaClass)}
                            >
                                Buy now
                            </Button>
                        </CardContent>
                    </Card>
                    )}

                    {billingTab !== 'pay_as_you_go' && (
                    <div className="border-t border-border pt-4 sm:pt-6">
                        <Card className="bg-card border-border">
                            <CardContent className="p-4 sm:p-6">
                                <div className="flex flex-col items-center text-center space-y-3 sm:space-y-4">
                                    <div className="space-y-1 sm:space-y-2">
                                        <p className="text-xs sm:text-sm text-foreground max-w-md mx-auto">
                                            Get {FEEDBACK_DISCOUNT_PERCENTAGE}% off for first month by answering 3 quick questions about AI Diagram Maker
                                        </p>
                                    </div>

                                    <Button
                                        onClick={() => window.open(FEEDBACK_FORM_URL, '_blank')}
                                        variant="outline"
                                        className="border-border hover:bg-muted text-sm sm:text-base"
                                    >
                                        Get {FEEDBACK_DISCOUNT_PERCENTAGE}% Off
                                        <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 ml-2" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
