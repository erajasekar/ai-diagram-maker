import { SUBSCRIPTION_PLAN_CONSTANTS, USER_PLAN_STATUS } from '@/prisma/constants'

/**
 * Formats subscription status message based on plan status and validity date
 * @param status - The subscription status from UserPlan table
 * @param validUntil - The validity date from UserPlan table
 * @param planName - The name of the subscription plan
 * @returns User-friendly status message
 */
export function getSubscriptionStatusMessage(
  status: string | null, 
  validUntil: Date | null, 
  planName: string
): string {
  if (planName === SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME) {
    return 'Free plan - no expiration'
  }

  if (!status || !validUntil) {
    return 'Subscription details unavailable'
  }

  const now = new Date()
  const isValid = validUntil > now

  switch (status) {
    case USER_PLAN_STATUS.ACTIVE:
      return isValid 
        ? `Renews on ${validUntil.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}`
        : 'Subscription expired'
    
    case USER_PLAN_STATUS.CANCELLED:
      return `Cancels on ${validUntil.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })}`
    
    case USER_PLAN_STATUS.EXPIRED:
      return `Expired on ${validUntil.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })}`
    
    case USER_PLAN_STATUS.PAUSED:
      return `Paused until ${validUntil.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })}`
    
    case USER_PLAN_STATUS.ON_TRIAL:
      return `Trial ends on ${validUntil.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })}`
    
    case USER_PLAN_STATUS.PAST_DUE:
      return `Payment overdue - expires on ${validUntil.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })}`
    
    case USER_PLAN_STATUS.UNPAID:
      return 'Payment required'
    
    default:
      return 'Subscription status unknown'
  }
}
