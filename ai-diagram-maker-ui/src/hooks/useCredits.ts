/**
 * Client-side Credit Hooks using SWR
 * 
 * For UI display and user experience only.
 * Server-side validation is still required for security.
 */

import useSWR from 'swr';

interface CreditStatus {
  hasCredits: boolean;
  remainingCredits: number;
  totalCredits: number;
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
 * Updates automatically with SWR
 */
export function useHasCredits(): { hasCredits: boolean; isLoading: boolean; error?: Error } {
  const { data, error, isLoading } = useSWR('/api/credits/check', fetcher, {
    refreshInterval: 30000, // Refresh every 30 seconds
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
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
 */
export function useCreditDetails(): CreditStatus {
  const { data, error, isLoading } = useSWR('/api/credits/details', fetcher, {
    refreshInterval: 60000, // Refresh every minute
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    fallbackData: { 
      hasCredits: true,
      remainingCredits: 0,
      totalCredits: 0
    }
  });

  return {
    hasCredits: data?.hasCredits ?? true,
    remainingCredits: data?.remainingCredits ?? 0,
    totalCredits: data?.totalCredits ?? 0,
    isLoading,
    error
  };
}

/**
 * Hook for UI components that need to disable features based on credits
 */
export function useCanPerformAction(): { 
  canPerform: boolean; 
  isLoading: boolean; 
  refreshCredits: () => void;
} {
  const { data, error, isLoading, mutate } = useSWR('/api/credits/check', fetcher, {
    refreshInterval: 30000,
    revalidateOnFocus: true,
    fallbackData: { hasCredits: true }
  });

  return {
    canPerform: data?.hasCredits && !error,
    isLoading,
    refreshCredits: () => mutate() // Manual refresh function
  };
}
