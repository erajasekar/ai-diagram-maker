import { prismaClient } from './db'
import { 
  LemonSqueezySubscriptionAttributes,
  LemonSqueezySubscriptionStatus,
  SubscriptionUpdateData 
} from '@/types/lemonsqueezy'
import { 
  getBasicSubscriptionPlan
} from './subscriptionFunctions'
import { 
  USER_PLAN_STATUS,
  SUBSCRIPTION_PLAN_CONSTANTS,
  LEMON_SQUEEZY_STATUS_MAPPING 
} from './constants'
import { 
  updateCreditBalanceForActivePlan,
  updateCreditBalanceForBasicPlan,
} from './creditFunctions'
import { sendSubscriptionEvent } from '@/lib/loops'

/**
 * Convert LemonSqueezy attributes to structured update data
 */
function extractSubscriptionUpdateData(
  attributes: LemonSqueezySubscriptionAttributes, 
  subscriptionId?: string
): SubscriptionUpdateData {
  // Determine validUntil date based on subscription status
  // For active subscriptions, use renews_at (when it will renew)
  // For cancelled/expired subscriptions, use ends_at (when access ends)
  const isActiveStatus = (LEMON_SQUEEZY_STATUS_MAPPING.ACTIVE_STATUSES as readonly LemonSqueezySubscriptionStatus[])
    .includes(attributes.status);
  const validUntilDate = isActiveStatus 
    ? (attributes.renews_at ? new Date(attributes.renews_at) : undefined)
    : (attributes.ends_at ? new Date(attributes.ends_at) : undefined);

  return {
    userEmail: attributes.user_email,
    productId: attributes.product_id,
    status: attributes.status,
    lemonSubscriptionId: subscriptionId || attributes.order_id.toString(), // Use subscription ID from webhook data.id
    variantId: attributes.variant_id,
    planName: attributes.product_name,
    planPrice: '0', // We'll get this from our SubscriptionPlan table
    cancelUrl: attributes.urls.customer_portal,
    updateUrl: attributes.urls.customer_portal_update_subscription,
    validUntil: validUntilDate
  }
}

/**
 * Find user by email address
 * Reuses existing database query pattern from userFunctions.ts
 * Uses case-insensitive email lookup by normalizing to lowercase
 */
export async function findUserByEmail(email: string) {
  try {
    // Normalize email to lowercase for case-insensitive comparison
    const normalizedEmail = email.toLowerCase()
  
    
    const user = await prismaClient.users.findUnique({
      where: { email: normalizedEmail },
      include: {
        userPlan: {
          include: {
            plan: true
          }
        }
      }
    })

    if (!user) {
      throw new Error(`User not found with email: ${email}`)
    }

    return user
  } catch (error) {
    console.error('Error finding user by email:', error)
    throw error
  }
}

/**
 * Find subscription plan by LemonSqueezy product ID
 */
export async function findSubscriptionPlanByProductId(productId: number) {
  try {
    const plan = await prismaClient.subscriptionPlan.findFirst({
      where: { 
        productId: productId.toString() 
      },
      include: {
        properties: true
      }
    })

    if (!plan) {
      throw new Error(`Subscription plan not found for product ID: ${productId}`)
    }

    return plan
  } catch (error) {
    console.error('Error finding subscription plan by product ID:', error)
    throw error
  }
}

/**
 * Get the Basic subscription plan (fallback plan)
 * Reuses existing function from subscriptionFunctions.ts
 */
export async function getBasicPlan() {
  try {
    const basicPlan = await getBasicSubscriptionPlan()

    if (!basicPlan) {
      throw new Error(`Basic plan not found with name: ${SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME}`)
    }

    return basicPlan
  } catch (error) {
    console.error('Error getting basic plan:', error)
    throw error
  }
}

/**
 * Update UserPlan for active subscription
 */
export async function updateUserPlanForActiveSubscription(
  userId: string, 
  subscriptionPlan: Awaited<ReturnType<typeof findSubscriptionPlanByProductId>>,
  updateData: SubscriptionUpdateData
) {
  try {
    // Use transaction to ensure both UserPlan and UserCreditBalance are updated atomically
    const result = await prismaClient.$transaction(async (tx) => {
      // Update UserPlan
      const updatedUserPlan = await tx.userPlan.update({
        where: { userId },
        data: {
          planId: subscriptionPlan.id,
          lemonOrderId: updateData.lemonSubscriptionId,
          lemonProductId: updateData.productId.toString(),
          lemonVariantId: updateData.variantId.toString(),
          lemonPlanName: updateData.planName,
          lemonPlanPrice: subscriptionPlan.price,
          lemonSubscriptionId: updateData.lemonSubscriptionId,
          status: USER_PLAN_STATUS.ACTIVE,
          validUntil: updateData.validUntil,
          cancelUrl: updateData.cancelUrl,
          updateUrl: updateData.updateUrl,
          updatedAt: new Date()
        }
      })

      // Update UserCreditBalance with new plan limits (inside transaction for atomicity)
      await updateCreditBalanceForActivePlan(userId, subscriptionPlan.id, 0, tx)

      return updatedUserPlan
    })

    console.log(`✅ Updated UserPlan and UserCreditBalance for active subscription for user ${userId}:`, {
      planName: subscriptionPlan.name,
      lemonSubscriptionId: updateData.lemonSubscriptionId
    })

    return result
  } catch (error) {
    console.error('Error updating user plan for active subscription:', error)
    throw error
  }
}

/**
 * Update UserPlan for cancelled subscription
 */
export async function updateUserPlanForCancelledSubscription(
  userId: string, 
  updateData: SubscriptionUpdateData
) {
  try {
    const updatedUserPlan = await prismaClient.userPlan.update({
      where: { userId },
      data: {
        status: USER_PLAN_STATUS.CANCELLED,
        validUntil: updateData.validUntil,
        cancelUrl: updateData.cancelUrl,
        updateUrl: updateData.updateUrl,
        updatedAt: new Date()
      }
    })

    console.log(`✅ Updated UserPlan to cancelled status for user ${userId}`)

    return updatedUserPlan
  } catch (error) {
    console.error('Error updating user plan for cancelled subscription:', error)
    throw error
  }
}

/**
 * Update UserPlan back to Basic plan for expired subscription
 */
export async function updateUserPlanForExpiredSubscription(
  userId: string
) {
  try {
    const basicPlan = await getBasicPlan()

    // Use transaction to ensure both UserPlan and UserCreditBalance are updated atomically
    const result = await prismaClient.$transaction(async (tx) => {
      // Update UserPlan back to Basic plan
      const updatedUserPlan = await tx.userPlan.update({
        where: { userId },
        data: {
          planId: basicPlan.id,
          lemonOrderId: SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_LEMON_ORDER_ID, // Reset to basic plan constant
          lemonProductId: basicPlan.productId,
          lemonVariantId: null,
          lemonPlanName: SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME,
          lemonPlanPrice: basicPlan.price,
          lemonSubscriptionId: null,
          status: USER_PLAN_STATUS.EXPIRED,
          validUntil: null,
          cancelUrl: null,
          updateUrl: null,
          updatedAt: new Date()
        }
      })

      // Update UserCreditBalance back to Basic plan limits (inside transaction for atomicity)
      await updateCreditBalanceForBasicPlan(userId, basicPlan.id, tx)

      return updatedUserPlan
    })

    console.log(`✅ Updated UserPlan and UserCreditBalance back to Basic plan for expired subscription for user ${userId}`)

    return result
  } catch (error) {
    console.error('Error updating user plan for expired subscription:', error)
    throw error
  }
}

/**
 * Helper function to determine subscription event type
 */
function determineSubscriptionEventType(
  previousPlan: string,
  newPlan: string,
  status: string,
  userHasPreviousPaidSubscription?: boolean
): 'purchased' | 'upgraded' | 'downgraded' | 'resumed' {
  // Define plan hierarchy (Basic = 0, paid plans = 1+)
  const planHierarchy: Record<string, number> = {
    [SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME]: 0,
    // Add your other plan names and their hierarchy levels here
    // Example: 'Pro': 1, 'Premium': 2, 'Enterprise': 3
  };
  
  const previousPlanLevel = planHierarchy[previousPlan] ?? 0;
  const newPlanLevel = planHierarchy[newPlan] ?? 1;
  
  // Determine event type based on plan transitions
  if (previousPlanLevel === 0 && newPlanLevel > 0) {
    // Going from Basic to paid plan
    // Check if user had a paid subscription before (resume vs new purchase)
    if (userHasPreviousPaidSubscription) {
      return 'resumed';
    } else {
      return 'purchased';
    }
  } else if (newPlanLevel > previousPlanLevel && previousPlanLevel > 0) {
    // Upgrading from one paid plan to another
    return 'upgraded';
  } else if (newPlanLevel < previousPlanLevel && previousPlanLevel > 0) {
    // Downgrading from one paid plan to another
    return 'downgraded';
  } else if (previousPlanLevel > 0 && newPlanLevel > 0 && previousPlan === newPlan) {
    // Same plan, but status changed (likely a resume after cancellation)
    return 'resumed';
  }
  
  // Default fallback - treat as new purchase if unclear
  return 'purchased';
}

/**
 * Main function to handle LemonSqueezy subscription webhook events
 * Processes the webhook payload and updates UserPlan accordingly
 */
export async function handleLemonSqueezySubscriptionEvent(
  attributes: LemonSqueezySubscriptionAttributes,
  subscriptionId?: string
): Promise<void> {
  try {
    console.log(`🔄 Processing LemonSqueezy subscription event:`, {
      userEmail: attributes.user_email,
      productId: attributes.product_id,
      status: attributes.status,
      subscriptionId,
      eventTime: new Date().toISOString()
    })

    // Extract structured data from attributes
    const updateData = extractSubscriptionUpdateData(attributes, subscriptionId)

    // Find the user by email
    const user = await findUserByEmail(updateData.userEmail)
    
    // Get previous plan name for comparison
    const previousPlanName = user.userPlan?.plan?.name || SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME;
    
    // Handle different subscription statuses
    // Handle different subscription statuses using constants
    switch (updateData.status) {
      case LEMON_SQUEEZY_STATUS_MAPPING.ACTIVE_STATUSES[0]:
      case LEMON_SQUEEZY_STATUS_MAPPING.ACTIVE_STATUSES[1]: {
        // Find the subscription plan by product ID
        const subscriptionPlan = await findSubscriptionPlanByProductId(updateData.productId)
        
        // Update user plan to the purchased subscription
        await updateUserPlanForActiveSubscription(user.id, subscriptionPlan, updateData)
        
        // Check if user had a previous paid subscription
        // This helps distinguish between new purchases and resumes
        const userHasPreviousPaidSubscription = user.userPlan?.lemonSubscriptionId !== null && 
                                               user.userPlan?.lemonSubscriptionId !== SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_LEMON_ORDER_ID;
        
        // Send Loops event for subscription purchase/upgrade/downgrade
        const eventType = determineSubscriptionEventType(
          previousPlanName,
          subscriptionPlan.name,
          updateData.status,
          userHasPreviousPaidSubscription
        );
        
        await sendSubscriptionEvent({
          email: user.email,
          userId: user.id,
          planName: subscriptionPlan.name,
          eventType,
          previousPlan: previousPlanName !== subscriptionPlan.name ? previousPlanName : undefined,
          eventProperties: {
            productId: updateData.productId.toString(),
            variantId: updateData.variantId.toString(),
            subscriptionId: updateData.lemonSubscriptionId,
          },
        });
        
        break
      }

      case LEMON_SQUEEZY_STATUS_MAPPING.CANCELLED_STATUSES[0]:
      case LEMON_SQUEEZY_STATUS_MAPPING.CANCELLED_STATUSES[1]: {
        // Update status to cancelled but keep the plan until expiry
        await updateUserPlanForCancelledSubscription(user.id, updateData)
        
        // Send Loops event for subscription cancellation
        await sendSubscriptionEvent({
          email: user.email,
          userId: user.id,
          planName: previousPlanName,
          eventType: 'cancelled',
          eventProperties: {
            ...(updateData.validUntil && { validUntil: updateData.validUntil.toISOString() }),
          },
        });
        
        break
      }

      case LEMON_SQUEEZY_STATUS_MAPPING.EXPIRED_STATUSES[0]:
      case LEMON_SQUEEZY_STATUS_MAPPING.EXPIRED_STATUSES[1]:
      case LEMON_SQUEEZY_STATUS_MAPPING.EXPIRED_STATUSES[2]: {
        // Revert back to Basic plan
        await updateUserPlanForExpiredSubscription(user.id)
        
        // Send Loops event for subscription expiration
        await sendSubscriptionEvent({
          email: user.email,
          userId: user.id,
          planName: SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME,
          eventType: 'expired',
          previousPlan: previousPlanName,
        });
        
        break
      }

      default: {
        console.warn(`⚠️ Unhandled subscription status: ${updateData.status} for user ${user.id}`)
        // For unknown statuses, log but don't throw - webhook should still return 200
        break
      }
    }

    console.log(`✅ Successfully processed LemonSqueezy subscription event for ${updateData.userEmail}`)

  } catch (error) {
    console.error('❌ Error handling LemonSqueezy subscription event:', error)
    throw error
  }
}

/**
 * Validate that required data exists for subscription processing
 */
export function validateSubscriptionWebhookData(attributes: LemonSqueezySubscriptionAttributes): boolean {
  const requiredFields = [
    'user_email',
    'product_id', 
    'status',
    'order_id'
  ]

  for (const field of requiredFields) {
    if (!attributes[field as keyof LemonSqueezySubscriptionAttributes]) {
      console.error(`❌ Missing required field in webhook payload: ${field}`)
      return false
    }
  }

  return true
}

/**
 * Get subscription plan mapping for debugging/logging
 */
export async function getSubscriptionPlanMapping() {
  try {
    const plans = await prismaClient.subscriptionPlan.findMany({
      select: {
        id: true,
        name: true,
        productId: true,
        price: true
      }
    })

    console.log('📋 Available subscription plans:')
    plans.forEach(plan => {
      console.log(`  - ${plan.name} (Product ID: ${plan.productId}, Price: ${plan.price})`)
    })

    return plans
  } catch (error) {
    console.error('Error getting subscription plan mapping:', error)
    throw error
  }
}
