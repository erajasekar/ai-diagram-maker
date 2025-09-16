/**
 * Credit Utilities
 * 
 * Lightweight utilities for credit-related operations that don't require
 * the full validation service overhead.
 */

import { CreditValidationService } from "./credit-validation-service";

/**
 * Quick check if user has any credits remaining
 * Useful for UI state management
 */
export async function hasCreditsRemaining(userId: string): Promise<boolean> {
  const validation = await CreditValidationService.validateCreditsForUser(userId, 1);
  return validation.isValid;
}

/**
 * Get remaining credits count for display purposes
 */
export async function getRemainingCreditsCount(userId: string): Promise<number> {
  const summary = await CreditValidationService.getUserCreditSummary(userId);
  return summary?.remainingCredits || 0;
}

/**
 * Check if user can perform a specific operation based on estimated cost
 */
export async function canPerformOperation(
  userId: string, 
  operationType: 'chat' | 'diagram_generation' | 'code_analysis',
  messageCount: number = 1
): Promise<{ canPerform: boolean; estimatedCost: number; remainingCredits: number }> {
  
  // Different operations have different base costs
  const baseCosts = {
    chat: 1,
    diagram_generation: 2,
    code_analysis: 1.5
  };
  
  const estimatedCost = Math.ceil(baseCosts[operationType] * messageCount);
  const validation = await CreditValidationService.validateCreditsForUser(userId, estimatedCost);
  
  return {
    canPerform: validation.isValid,
    estimatedCost,
    remainingCredits: validation.remainingCredits
  };
}

/**
 * Format credits for display (e.g., "150 / 1000 credits")
 */
export function formatCreditsDisplay(used: number, total: number): string {
  const remaining = Math.max(0, total - used);
  return `${remaining.toLocaleString()} / ${total.toLocaleString()} credits`;
}

/**
 * Calculate percentage of credits used
 */
export function calculateCreditsUsedPercentage(used: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.round((used / total) * 100));
}
