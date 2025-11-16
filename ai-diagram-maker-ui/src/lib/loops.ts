import 'server-only';
import { LoopsClient } from 'loops';
import { config } from '@/lib/config';
import { SUBSCRIPTION_PLAN_CONSTANTS } from '@/prisma/constants';

/**
 * Loops.so Integration Constants
 * Centralized location for all Loops-related IDs and configuration
 */
export const LOOPS_CONSTANTS = {
  MAILING_LIST_IDS: {
    NEW_USER_SIGNUP: 'cmgaq3j1y601m0i2m47sgdgzy',
  },
  EVENT_NAMES: {
    NEW_USER_SIGNUP: 'new_user_signup',
    SUBSCRIPTION_PURCHASED: 'subscription_purchased',
    SUBSCRIPTION_UPGRADED: 'subscription_upgraded',
    SUBSCRIPTION_DOWNGRADED: 'subscription_downgraded',
    SUBSCRIPTION_CANCELLED: 'subscription_cancelled',
    SUBSCRIPTION_EXPIRED: 'subscription_expired',
    SUBSCRIPTION_RESUMED: 'subscription_resumed',
  },
  TRANSACTIONAL_EMAIL_IDS: {
    MISSING_USER_GUIDANCE: 'cmi14stvn8mqjye0i958svuev',
  },
  BCC_ADDRESSES: {
    ADMIN: 'raja@aidiagramaker.com',
  },
} as const;

/**
 * Get initialized Loops client
 * @throws Error if LOOPS_API_KEY is not configured
 */
const getLoopsClient = () => {
  const apiKey = config.loops.apiKey;
  if (!apiKey) {
    throw new Error('LOOPS_API_KEY is not configured');
  }
  return new LoopsClient(apiKey);
};

/**
 * Arguments for creating a new Loops contact
 */
type CreateUserArgs = {
  email: string;
  firstName: string;
  lastName: string;
  userId: string;
};

/**
 * Create a new contact in Loops and subscribe them to the new user mailing list
 * This is called when a new user signs up
 * 
 * @param email - User's email address
 * @param firstName - User's first name
 * @param lastName - User's last name
 * @param userId - User's database ID
 */
export const createLoopsContact = async ({
  email,
  firstName,
  lastName,
  userId,
}: CreateUserArgs) => {
  try {
    console.log('[Loops] Creating contact for new user signup', { email, userId });
    
    await sendLoopsEvent({
      emailId: email,
      eventName: LOOPS_CONSTANTS.EVENT_NAMES.NEW_USER_SIGNUP,
      userId,
      contactProperties: {
        firstName,
        lastName,
        hasCredits: true, // New users start with credits
        userPlan: SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME,
        source: 'Website',
      },
      mailingListId: LOOPS_CONSTANTS.MAILING_LIST_IDS.NEW_USER_SIGNUP,
      subscribed: true, // Users are subscribed by default
    });
    
    console.log('[Loops] Successfully created contact and added to mailing list', { email, userId });
  } catch (err) {
    console.error('[Loops] Error creating contact:', err);
    // Don't throw - we don't want to block user signup if Loops fails
  }
};

/**
 * Arguments for updating a contact
 */
type UpdateContactArgs = {
  email: string;
  firstName?: string;
  lastName?: string;
  hasCredits?: boolean;
  userPlan?: string;
};

/**
 * Update an existing contact in Loops
 * 
 * @param email - User's email address
 * @param contactProperties - Properties to update
 */
export const updateLoopsContact = async ({
  email,
  ...contactProperties
}: UpdateContactArgs) => {
  try {
    console.log('[Loops] Updating contact', { email, contactProperties });
    
    const loops = getLoopsClient();
    const response = await loops.updateContact({
      email,
      ...contactProperties
    });
    
    console.log('[Loops] Successfully updated contact', { email });
    return response;
  } catch (err) {
    console.error('[Loops] Error updating contact:', err);
    throw err;
  }
};

/**
 * Arguments for sending a transactional email
 */
type SendTransactionalEmail = {
  transactionalId: string;
  email: string;
  dataVariables: Record<string, string>;
};

/**
 * Send a transactional email via Loops
 * 
 * @param transactionalId - The transactional email template ID
 * @param email - Recipient email address
 * @param dataVariables - Variables to use in the email template
 */
export const sendTransactionalEmail = async ({
  transactionalId,
  email,
  dataVariables,
}: SendTransactionalEmail) => {
  try {
    console.log('[Loops] Sending transactional email', { transactionalId, email });
    
    const loops = getLoopsClient();
    const response = await loops.sendTransactionalEmail({
      transactionalId,
      email,
      dataVariables,
    });
    
    console.log('[Loops] Successfully sent transactional email', { transactionalId, email });
    return response;
  } catch (err) {
    console.error('[Loops] Error sending transactional email:', err);
    throw err;
  }
};

/**
 * Arguments for sending a Loops event
 */
type SendEventArgs = {
  emailId: string;
  eventName: string;
  userId?: string;
  eventProperties?: Record<string, string | number | boolean>;
  mailingListId?: string;
  contactProperties?: Record<string, string | number | boolean>;
  subscribed?: boolean;
};

/**
 * Send an event to Loops
 * This is the core function for all Loops event tracking
 * 
 * @param emailId - User's email address
 * @param eventName - Name of the event
 * @param userId - Optional user ID
 * @param eventProperties - Optional event properties
 * @param mailingListId - Optional mailing list ID to add user to
 * @param contactProperties - Optional contact properties to set/update
 * @param subscribed - Whether to subscribe the user to the mailing list (default: true)
 */
export const sendLoopsEvent = async ({
  emailId,
  eventName,
  userId,
  eventProperties,
  mailingListId,
  contactProperties,
  subscribed = true,
}: SendEventArgs) => {
  try {
    console.log(`[Loops] Sending event "${eventName}"`, {
      userId,
      eventProperties,
      mailingListId,
      contactProperties,
      subscribed,
    });

    const eventData = {
      email: emailId,
      eventName,
      ...(userId && { userId }),
      ...(eventProperties && { eventProperties }),
      ...(mailingListId && { mailingLists: { [mailingListId]: subscribed } }),
      ...(contactProperties && { 
        contactProperties: { 
          ...contactProperties, 
          subscribed 
        } 
      }),
    };

    const loops = getLoopsClient();
    await loops.sendEvent(eventData);
    
    console.log(`[Loops] Successfully sent event "${eventName}" with subscribed: ${subscribed}`);
  } catch (err) {
    console.error(`[Loops] Error sending event "${eventName}":`, err);
    throw err;
  }
};

/**
 * Arguments for sending a subscription event
 */
type SubscriptionEventArgs = {
  email: string;
  userId: string;
  planName: string;
  eventType: 'purchased' | 'upgraded' | 'downgraded' | 'cancelled' | 'expired' | 'resumed';
  previousPlan?: string;
  eventProperties?: Record<string, string | number | boolean>;
};

/**
 * Send a subscription-related event to Loops
 * This updates the user's plan in Loops and triggers appropriate email workflows
 * 
 * @param email - User's email address
 * @param userId - User's database ID
 * @param planName - New plan name
 * @param eventType - Type of subscription event
 * @param previousPlan - Previous plan name (for upgrades/downgrades)
 * @param eventProperties - Additional event properties
 */
export const sendSubscriptionEvent = async ({
  email,
  userId,
  planName,
  eventType,
  previousPlan,
  eventProperties,
}: SubscriptionEventArgs) => {
  try {
    // Map event type to event name
    const eventNameMap = {
      purchased: LOOPS_CONSTANTS.EVENT_NAMES.SUBSCRIPTION_PURCHASED,
      upgraded: LOOPS_CONSTANTS.EVENT_NAMES.SUBSCRIPTION_UPGRADED,
      downgraded: LOOPS_CONSTANTS.EVENT_NAMES.SUBSCRIPTION_DOWNGRADED,
      cancelled: LOOPS_CONSTANTS.EVENT_NAMES.SUBSCRIPTION_CANCELLED,
      expired: LOOPS_CONSTANTS.EVENT_NAMES.SUBSCRIPTION_EXPIRED,
      resumed: LOOPS_CONSTANTS.EVENT_NAMES.SUBSCRIPTION_RESUMED,
    };

    console.log(`[Loops] Sending subscription ${eventType} event`, {
      email,
      userId,
      planName,
      previousPlan,
    });

    // Prepare event properties
    const enrichedEventProperties = {
      plan: planName,
      ...(previousPlan && { previousPlan }),
      timestamp: new Date().toISOString(),
      ...eventProperties,
    };

    // Send event with contact property update
    await sendLoopsEvent({
      emailId: email,
      eventName: eventNameMap[eventType],
      userId,
      eventProperties: enrichedEventProperties,
      contactProperties: {
        userPlan: planName,
        // Update hasCredits based on plan (Basic users might run out)
        hasCredits: planName !== SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME,
      },
    });

    console.log(`[Loops] Successfully sent subscription ${eventType} event`);
  } catch (err) {
    console.error(`[Loops] Error sending subscription ${eventType} event:`, err);
    // Don't throw - we don't want to fail webhook processing if Loops fails
  }
};


