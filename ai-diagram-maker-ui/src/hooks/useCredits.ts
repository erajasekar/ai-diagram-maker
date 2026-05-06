/**
 * Client-side Credit Hooks using SWR
 * 
 * Performance Optimization Strategy:
 * - Use useHasCredits() for general UI state (send button enable/disable)  
 * - Use useCreditDetails() only in dedicated usage page for detailed information
 * - Only refreshes manually after credit consumption, no automatic polling
 * - Server-side validation is still required for security
 */

import useSWR from 'swr';
import { subscriptionPlanQualifiesForBasicCreditWarnings } from '@/lib/credit-warning-plan';

interface CreditStatus {
  hasCredits: boolean;
  /** undefined until first successful fetch — avoids showing 0 before session is ready */
  remainingCredits: number | undefined;
  totalCredits: number | undefined;
  usedCredits: number | undefined;
  /** Subscription plan display name (e.g. Basic, Plus); undefined until first successful fetch */
  planName: string | undefined;
  /**
   * True when this user should see Basic-style credit warnings (server `isBasicPlan`, or
   * client fallback from `planName` for older API responses without `isBasicPlan`).
   */
  isBasicPlanForCreditWarning: boolean | undefined;
  exportCapabilities: {
    canExportPng: boolean;
    canExportPdf: boolean;
    canExportMermaid: boolean;
    canExportDrawio: boolean;
    canPublishImage: boolean;
  };
  isLoading: boolean;
  error?: Error;
}

/**
 * Fetcher function for SWR
 */
const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch credit status');
  }
  return response.json();
};

/**
 * Hook to check if user has credits (for UI state)
 * Optimized: No automatic refresh, only manual updates
 */
export function useHasCredits(): { hasCredits: boolean; isLoading: boolean; error?: Error } {
  const { data, error, isLoading } = useSWR('/api/credits/check', fetcher, {
    // Removed automatic refresh intervals
    refreshInterval: 0, // No automatic refresh
    revalidateOnFocus: false, // Don't refresh on page focus
    revalidateOnReconnect: false, // Don't refresh on network reconnect
    revalidateIfStale: false, // Don't refresh if data is stale
    fallbackData: { hasCredits: true } // Optimistic default
  });

  return {
    hasCredits: data?.hasCredits ?? true, // Default to true for better UX
    isLoading,
    error
  };
}

/**
 * Hook to get detailed credit information (for display)
 * Optimized: No automatic refresh, only manual updates
 */
export function useCreditDetails(): CreditStatus {
  const { data, error, isLoading } = useSWR('/api/credits/details', fetcher, {
    refreshInterval: 0,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    // No fallbackData with 0 — so we don't show "0 credits" before the first successful fetch (e.g. before session is ready)
  });

  const planName = typeof data?.planName === 'string' ? data.planName : undefined;
  const isBasicPlanForCreditWarning =
    typeof data?.isBasicPlan === 'boolean'
      ? data.isBasicPlan
      : planName !== undefined
        ? subscriptionPlanQualifiesForBasicCreditWarnings(planName)
        : undefined;

  return {
    hasCredits: data?.hasCredits ?? true,
    remainingCredits: data?.remainingCredits,
    totalCredits: data?.totalCredits,
    usedCredits: data?.usedCredits,
    planName,
    isBasicPlanForCreditWarning,
    exportCapabilities: {
      canExportPng: data?.exportCapabilities?.canExportPng ?? false,
      canExportPdf: data?.exportCapabilities?.canExportPdf ?? false,
      canExportMermaid: data?.exportCapabilities?.canExportMermaid ?? false,
      canExportDrawio: data?.exportCapabilities?.canExportDrawio ?? false,
      canPublishImage: data?.exportCapabilities?.canPublishImage ?? false,
    },
    isLoading,
    error
  };
}

/**
 * Hook for UI components that need to disable features based on credits
 * Optimized: No automatic refresh, only manual updates
 */
export function useCanPerformAction(): { 
  canPerform: boolean; 
  isLoading: boolean; 
  refreshCredits: () => void;
} {
  const { data, error, isLoading, mutate } = useSWR('/api/credits/check', fetcher, {
    // Removed automatic refresh intervals
    refreshInterval: 0, // No automatic refresh
    revalidateOnFocus: false, // Don't refresh on page focus
    revalidateOnReconnect: false, // Don't refresh on network reconnect
    revalidateIfStale: false, // Don't refresh if data is stale
    fallbackData: { hasCredits: true }
  });

  const { mutate: mutateDetails } = useSWR('/api/credits/details', fetcher, {
    refreshInterval: 0,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });

  return {
    canPerform: data?.hasCredits && !error,
    isLoading,
    refreshCredits: () => {
      // Refresh both credit endpoints to ensure UI consistency
      mutate();
      mutateDetails();
    }
  };
}
