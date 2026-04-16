"use client";

import { useState } from "react";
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
import { PRICING_PLANS, calculateYearlySavings } from "@/lib/pricing/pricing-plans";
import { FEEDBACK_FORM_URL, FEEDBACK_DISCOUNT_PERCENTAGE } from "@/lib/pricing/pricing-constants";
import { recordUpgradeClickAction } from "@/app/actions/user-event-actions";

interface PricingModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

type BillingCycle = 'monthly' | 'yearly';

export function PricingModal({ open, onOpenChange }: PricingModalProps) {
    const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
    const [selectedPlan, setSelectedPlan] = useState<string>('Plus');

    const handlePlanCheckoutClick = (planName: string, checkoutUrl: string) => {
        void recordUpgradeClickAction({
            location: "pricing_modal",
            action: "plan_checkout_click",
            planName,
            billingCycle,
        });
        window.open(checkoutUrl, "_blank");
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="!max-w-[1400px] w-[95vw] sm:w-[90vw] lg:w-[50vw] max-h-[90vh] overflow-y-auto p-4 sm:p-6 lg:p-8 bg-background">
                <DialogHeader>
                    <DialogTitle className="text-xl sm:text-2xl text-center text-foreground">
                        Upgrade Your Plan
                    </DialogTitle>
                    <DialogDescription className="text-sm sm:text-base text-center text-muted-foreground">
                        Choose the perfect plan for your needs
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 sm:space-y-6 mt-2 sm:mt-4">
                    {/* Billing Cycle Toggle */}
                    <div className="flex items-center justify-center gap-2 sm:gap-3">
                        <button
                            onClick={() => setBillingCycle('monthly')}
                            className={cn(
                                "px-4 sm:px-6 py-2 rounded-lg font-medium transition-all duration-200 text-sm sm:text-base",
                                billingCycle === 'monthly'
                                    ? "bg-primary text-primary-foreground shadow-md"
                                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                            )}
                        >
                            Monthly
                        </button>
                        <button
                            onClick={() => setBillingCycle('yearly')}
                            className={cn(
                                "px-4 sm:px-6 py-2 rounded-lg font-medium transition-all duration-200 relative text-sm sm:text-base",
                                billingCycle === 'yearly'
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

                    {/* Pricing Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                        {PRICING_PLANS.map((plan) => {
                            const price = billingCycle === 'monthly' ? plan.price.monthly : plan.price.yearly;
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
                                                    /{billingCycle === 'monthly' ? 'month' : 'year'}
                                                </span>
                                            </div>
                                            {billingCycle === 'yearly' && (
                                                <p className="text-xs sm:text-sm text-green-600 dark:text-green-400 mt-1 font-medium">
                                                    Save ${savings}/year
                                                </p>
                                            )}
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-3 sm:space-y-4">
                                        {/* Features List */}
                                        <ul className="space-y-2 sm:space-y-3">
                                            {plan.features.map((feature, index) => (
                                                <li key={index} className="flex items-start gap-2">
                                                    <Check className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                                                    <span className="text-xs sm:text-sm text-foreground">{feature}</span>
                                                </li>
                                            ))}
                                        </ul>

                                        {/* CTA Button */}
                                        <Button
                                            onClick={() =>
                                                handlePlanCheckoutClick(
                                                    plan.name,
                                                    plan.checkoutUrl[billingCycle]
                                                )
                                            }
                                            className="w-full bg-gradient-to-r from-primary to-primary-600 hover:from-primary-600 hover:to-primary-700 text-primary-foreground shadow-sm transition-all duration-200 hover:shadow-md text-sm sm:text-base"
                                        >
                                            Get {plan.name}
                                        </Button>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

                    {/* Feedback Form Section */}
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
                </div>
            </DialogContent>
        </Dialog>
    );
}
