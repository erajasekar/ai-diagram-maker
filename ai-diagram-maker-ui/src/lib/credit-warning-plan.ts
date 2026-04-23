import { SUBSCRIPTION_PLAN_CONSTANTS } from '@/prisma/constants';

/**
 * Subscription plans that share Basic-style monthly AI credits UX
 * (show ≥80% usage warning above chat). Keep in sync with product rules.
 */
export function subscriptionPlanQualifiesForBasicCreditWarnings(planName: string): boolean {
  const n = planName.trim();
  if (n === SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME) return true;
  if (n.toLowerCase() === 'basic plan') return true;
  if (n === 'BetaUsers') return true;
  return false;
}
