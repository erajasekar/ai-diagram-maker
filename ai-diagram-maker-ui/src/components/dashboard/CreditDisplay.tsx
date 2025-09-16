/**
 * Credit Display Component
 * 
 * Shows current credit balance with SWR integration.
 * Can be used in dashboard header or other locations.
 */

"use client";

import { CreditCard, Crown, RefreshCw } from "lucide-react";
import { useCreditDetails, useCanPerformAction } from "@/hooks/useCredits";
import Link from "next/link";

interface CreditDisplayProps {
  className?: string;
  showUpgradeButton?: boolean;
  variant?: "compact" | "full";
}

export function CreditDisplay({ 
  className = "", 
  showUpgradeButton = true,
  variant = "full" 
}: CreditDisplayProps) {
  const { hasCredits, remainingCredits, isLoading } = useCreditDetails();
  const { refreshCredits } = useCanPerformAction();

  if (isLoading) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <CreditCard className="w-4 h-4 text-gray-400 animate-pulse" />
        <span className="text-sm text-gray-500">Loading...</span>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <CreditCard className={`w-4 h-4 ${hasCredits ? 'text-green-500' : 'text-red-500'}`} />
        <span className={`text-sm font-medium ${hasCredits ? 'text-green-600' : 'text-red-600'}`}>
          {remainingCredits}
        </span>
        {!hasCredits && showUpgradeButton && (
          <Link
            href="/upgrade"
            className="text-xs text-purple-600 hover:text-purple-700 font-medium"
          >
            Upgrade
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-between p-3 bg-gray-50 rounded-lg border ${className}`}>
      <div className="flex items-center space-x-3">
        <div className={`p-2 rounded-full ${hasCredits ? 'bg-green-100' : 'bg-red-100'}`}>
          <CreditCard className={`w-4 h-4 ${hasCredits ? 'text-green-600' : 'text-red-600'}`} />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-900">
              {remainingCredits} credits remaining
            </span>
            <button
              onClick={refreshCredits}
              className="p-1 hover:bg-gray-200 rounded transition-colors"
              title="Refresh credit balance"
            >
              <RefreshCw className="w-3 h-3 text-gray-500" />
            </button>
          </div>
          <p className="text-xs text-gray-500">
            {hasCredits ? "Ready to create diagrams" : "Upgrade to continue"}
          </p>
        </div>
      </div>

      {showUpgradeButton && (
        <Link
          href="/upgrade"
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
            hasCredits
              ? 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600 shadow-sm'
          }`}
        >
          {hasCredits ? (
            "Upgrade"
          ) : (
            <div className="flex items-center space-x-1">
              <Crown className="w-3 h-3" />
              <span>Upgrade Now</span>
            </div>
          )}
        </Link>
      )}
    </div>
  );
}

/**
 * Simple inline credit counter for headers/nav
 */
export function CreditCounter({ className = "" }: { className?: string }) {
  return <CreditDisplay variant="compact" showUpgradeButton={false} className={className} />;
}

/**
 * Credit status badge for quick reference
 */
export function CreditBadge({ className = "" }: { className?: string }) {
  const { hasCredits, remainingCredits, isLoading } = useCreditDetails();

  if (isLoading) {
    return (
      <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${className}`}>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse mr-1"></div>
        Loading
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
      hasCredits 
        ? 'bg-green-100 text-green-800' 
        : 'bg-red-100 text-red-800'
    } ${className}`}>
      <div className={`w-2 h-2 rounded-full mr-1 ${
        hasCredits ? 'bg-green-500' : 'bg-red-500'
      }`}></div>
      {remainingCredits} credits
    </div>
  );
}
