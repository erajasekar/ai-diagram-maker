/**
 * Upgrade Page
 * 
 * Simple upgrade/billing page for users who need more credits.
 * TODO: Integrate with actual billing system (Stripe, LemonSqueezy, etc.)
 */

import { Crown, CreditCard, Check, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function UpgradePage() {
  const plans = [
    {
      name: "Starter",
      price: "$9",
      period: "/month",
      credits: "1,000 credits",
      features: [
        "1,000 AI diagram generations",
        "Basic templates",
        "Export to SVG/PNG",
        "Email support"
      ],
      popular: false
    },
    {
      name: "Pro",
      price: "$29", 
      period: "/month",
      credits: "5,000 credits",
      features: [
        "5,000 AI diagram generations",
        "Advanced templates",
        "Priority processing",
        "Export to multiple formats",
        "Priority support",
        "Team collaboration"
      ],
      popular: true
    },
    {
      name: "Enterprise",
      price: "$99",
      period: "/month", 
      credits: "Unlimited credits",
      features: [
        "Unlimited AI diagram generations",
        "Custom templates",
        "API access",
        "White-label options",
        "Dedicated support",
        "Advanced security"
      ],
      popular: false
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link 
              href="/dashboard"
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </Link>
            <div className="flex items-center space-x-2">
              <Crown className="w-6 h-6 text-purple-500" />
              <h1 className="text-xl font-semibold text-gray-900">Upgrade Your Plan</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Get More Credits to Continue Creating
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Choose a plan that fits your needs and unlock unlimited AI-powered diagram generation.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={plan.name}
              className={`relative bg-white rounded-lg border-2 p-8 ${
                plan.popular 
                  ? 'border-purple-500 shadow-lg scale-105' 
                  : 'border-gray-200 shadow-sm'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <div className="text-center">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-gray-600">{plan.period}</span>
                </div>
                <p className="text-purple-600 font-medium mb-6">{plan.credits}</p>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, featureIndex) => (
                  <li key={featureIndex} className="flex items-start space-x-3">
                    <Check className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-gray-600">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                className={`w-full py-3 px-4 rounded-lg font-medium transition-all duration-200 ${
                  plan.popular
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 shadow-lg'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }`}
              >
                {plan.popular ? 'Upgrade Now' : 'Choose Plan'}
              </button>
            </div>
          ))}
        </div>

        {/* Additional Info */}
        <div className="mt-12 text-center">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200 max-w-2xl mx-auto">
            <CreditCard className="w-8 h-8 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Secure Payment</h3>
            <p className="text-gray-600 mb-4">
              All payments are processed securely. Cancel anytime with no questions asked.
            </p>
            <div className="flex items-center justify-center space-x-4 text-sm text-gray-500">
              <span>• 30-day money back guarantee</span>
              <span>• No setup fees</span>
              <span>• Cancel anytime</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
