# Loops Subscription Integration

## Overview

This document explains how subscription events are tracked and sent to Loops when users purchase, upgrade, downgrade, cancel, or expire subscriptions via LemonSqueezy webhooks.

## Why Events Over Direct Updates?

We use **Loops Events** rather than direct contact property updates for several important reasons:

1. **Email Automation**: Events can trigger automated email workflows in Loops (e.g., "Welcome to Premium" emails, upgrade confirmations, cancellation follow-ups)
2. **Contact Property Updates**: Events can update contact properties simultaneously via the `contactProperties` parameter
3. **Analytics**: Loops tracks events for better insights into user behavior and conversion funnels
4. **Future Flexibility**: You can configure new email workflows in Loops without changing code

## Implementation Details

### Event Names

The following events are sent to Loops for subscription lifecycle:

| Event Name | Trigger | Contact Property Update |
|------------|---------|-------------------------|
| `subscription_purchased` | User purchases their first paid plan | `userPlan` → new plan name |
| `subscription_upgraded` | User upgrades to a higher-tier plan | `userPlan` → new plan name |
| `subscription_downgraded` | User downgrades to a lower-tier plan | `userPlan` → new plan name |
| `subscription_cancelled` | User cancels their subscription | `userPlan` → current plan (kept until expiry) |
| `subscription_expired` | Subscription expires and reverts to Basic | `userPlan` → "Basic" |
| `subscription_resumed` | User resumes a cancelled subscription | `userPlan` → new plan name |

### Event Properties

Each event includes the following properties for segmentation and personalization:

**For Purchase/Upgrade/Downgrade/Resumed:**
- `plan`: New plan name
- `previousPlan`: Previous plan name (if applicable)
- `timestamp`: ISO timestamp of the event
- `productId`: LemonSqueezy product ID
- `variantId`: LemonSqueezy variant ID
- `subscriptionId`: LemonSqueezy subscription ID

**For Cancelled:**
- `plan`: Current plan name
- `timestamp`: ISO timestamp
- `validUntil`: When the subscription expires (if available)

**For Expired:**
- `plan`: "Basic" (fallback plan)
- `previousPlan`: Previous plan name
- `timestamp`: ISO timestamp

### Contact Properties Updated

Each subscription event automatically updates these contact properties:

- `userPlan`: The user's current subscription plan name
- `hasCredits`: Boolean indicating if user has credits (false only for Basic plan)

## Code Structure

### 1. Event Constants (`src/lib/loops.ts`)

```typescript
export const LOOPS_CONSTANTS = {
  EVENT_NAMES: {
    SUBSCRIPTION_PURCHASED: 'subscription_purchased',
    SUBSCRIPTION_UPGRADED: 'subscription_upgraded',
    SUBSCRIPTION_DOWNGRADED: 'subscription_downgraded',
    SUBSCRIPTION_CANCELLED: 'subscription_cancelled',
    SUBSCRIPTION_EXPIRED: 'subscription_expired',
    SUBSCRIPTION_RESUMED: 'subscription_resumed',
  },
}
```

### 2. Subscription Event Function (`src/lib/loops.ts`)

```typescript
export const sendSubscriptionEvent = async ({
  email,
  userId,
  planName,
  eventType,
  previousPlan,
  eventProperties,
}: SubscriptionEventArgs) => { ... }
```

This function:
- Maps event type to the appropriate event name
- Enriches event properties with plan info and timestamp
- Updates contact properties (`userPlan` and `hasCredits`)
- Handles errors gracefully (doesn't throw to avoid failing webhook processing)

### 3. Webhook Integration (`src/prisma/lemonsqueezyFunctions.ts`)

The `handleLemonSqueezySubscriptionEvent` function now:
1. Gets the user's previous plan before updating
2. Updates the database with the new subscription status
3. Sends the appropriate Loops event based on the subscription status change

### 4. Event Type Detection

The `determineSubscriptionEventType` helper function intelligently determines whether a subscription change is:
- A new **purchase** (from Basic to a paid plan)
- An **upgrade** (to a higher-tier plan)
- A **downgrade** (to a lower-tier plan)
- A **resume** (reactivating from cancelled/expired)

**Note**: You may want to customize the `planHierarchy` object in this function to match your specific plan structure.

## Setting Up Email Workflows in Loops

### 1. Create Event-Triggered Loops

In your Loops dashboard, you can create automated email loops triggered by these events:

#### Welcome to Premium Email
- **Trigger**: `subscription_purchased` event
- **Purpose**: Welcome new paying customers, highlight premium features
- **Personalization**: Use `{{eventProperties.plan}}` to show the plan name

#### Upgrade Confirmation
- **Trigger**: `subscription_upgraded` event
- **Purpose**: Confirm upgrade, explain new features/benefits
- **Personalization**: 
  - `{{eventProperties.plan}}` - new plan
  - `{{eventProperties.previousPlan}}` - old plan

#### Cancellation Win-Back
- **Trigger**: `subscription_cancelled` event
- **Purpose**: Re-engage user, offer help, provide incentives
- **Timing**: Send immediately or schedule follow-ups
- **Personalization**: `{{eventProperties.validUntil}}` - when access ends

#### Subscription Expired
- **Trigger**: `subscription_expired` event
- **Purpose**: Remind users of what they're missing, offer reactivation
- **Personalization**: `{{eventProperties.previousPlan}}` - what they had

### 2. Example Loop Setup (Subscription Purchased)

1. Go to Loops → Create New Loop
2. Set trigger: "Event: subscription_purchased"
3. Add conditions (optional):
   - If `eventProperties.plan` equals "Pro" → Send email A
   - If `eventProperties.plan` equals "Enterprise" → Send email B
4. Add email step with personalization:
   ```
   Hi {{contactProperties.firstName}},
   
   Welcome to {{eventProperties.plan}}! 🎉
   
   Your account has been upgraded and you now have access to:
   - Feature 1
   - Feature 2
   - Feature 3
   ```

### 3. Contact Properties for Segmentation

You can segment your audience based on these updated properties:

- `userPlan` - Filter by current plan ("Basic", "Pro", "Enterprise", etc.)
- `hasCredits` - Target users with/without credits

Example segments:
- **Active Premium Users**: `userPlan` is not "Basic"
- **Churned Users**: `userPlan` is "Basic" AND `previousPlan` is not empty
- **Users Running Low on Credits**: `hasCredits` is false

## Plan Hierarchy Configuration

To ensure accurate upgrade/downgrade detection, update the `planHierarchy` object in `determineSubscriptionEventType`:

```typescript
const planHierarchy: Record<string, number> = {
  [SUBSCRIPTION_PLAN_CONSTANTS.BASIC_PLAN_NAME]: 0,
  'Starter': 1,
  'Pro': 2,
  'Premium': 3,
  'Enterprise': 4,
};
```

Higher numbers = higher-tier plans.

## Testing the Integration

### 1. Test Event Sending

You can test the integration by:

1. Using LemonSqueezy's webhook testing feature in sandbox mode
2. Checking your server logs for `[Loops]` prefixed messages
3. Verifying events appear in Loops dashboard (Activity → Events)

### 2. Expected Log Output

When a subscription is purchased, you should see:

```
🔄 Processing LemonSqueezy subscription event: { userEmail, productId, status }
[Loops] Sending subscription purchased event { email, userId, planName }
[Loops] Sending event "subscription_purchased" { userId, eventProperties, contactProperties }
[Loops] Successfully sent event "subscription_purchased"
✅ Successfully processed LemonSqueezy subscription event
```

### 3. Verify in Loops

1. Go to Loops dashboard → Contacts
2. Search for the test user's email
3. Check the "Events" tab to see the `subscription_purchased` event
4. Verify contact properties are updated:
   - `userPlan` should show the new plan name
   - `hasCredits` should be true

## Error Handling

The integration is designed to be resilient:

- **Loops API failures don't break webhook processing**: If Loops is down, the subscription update still succeeds
- **Errors are logged but not thrown**: Check logs for `[Loops] Error sending subscription` messages
- **Graceful degradation**: Your core subscription functionality continues to work even if Loops integration fails

## API Reference

### Loops API Endpoint Used

According to the [Loops API documentation](https://loops.so/docs/api-reference/intro), we use:

- **Endpoint**: `POST /api/v1/events/send`
- **Authentication**: Bearer token (API key)
- **Rate Limit**: 10 requests per second per team

### Event Payload Structure

```typescript
{
  email: string,           // User's email
  eventName: string,       // Event name (e.g., "subscription_purchased")
  userId?: string,         // Optional user ID
  eventProperties?: {      // Custom event data
    plan: string,
    previousPlan?: string,
    timestamp: string,
    productId?: string,
    variantId?: string,
    subscriptionId?: string,
  },
  contactProperties?: {    // Properties to update on contact
    userPlan: string,
    hasCredits: boolean,
    subscribed: boolean,
  }
}
```

## Best Practices

1. **Monitor Event Delivery**: Regularly check Loops dashboard to ensure events are being received
2. **Set Up Alerts**: Create Slack/email alerts for Loops API errors in your error tracking system
3. **Test Email Workflows**: Use test mode to verify email content and timing before going live
4. **A/B Test Email Content**: Use Loops' A/B testing to optimize conversion rates
5. **Respect User Preferences**: Always include unsubscribe links and honor opt-out preferences

## Troubleshooting

### Events Not Appearing in Loops

1. **Check API key**: Verify `LOOPS_API_KEY` environment variable is set
2. **Check logs**: Look for `[Loops] Error` messages
3. **Verify contact exists**: Contact must exist in Loops before events can be sent
4. **Check rate limits**: Look for 429 errors in response headers

### Contact Properties Not Updating

1. **Check event payload**: Verify `contactProperties` is included in the event
2. **Property name mismatch**: Ensure property names match exactly in Loops dashboard
3. **Create properties first**: Create contact properties in Loops before sending events

### Wrong Event Type Detected

1. **Review plan hierarchy**: Update `planHierarchy` object to match your plans
2. **Check previous plan**: Ensure `user.userPlan.plan.name` is being retrieved correctly
3. **Add logging**: Temporarily add console.logs to see what's being compared

## Next Steps

1. ✅ **Complete**: Event tracking implementation
2. 📋 **TODO**: Create email templates in Loops for each event
3. 📋 **TODO**: Set up automated loops (workflows) in Loops dashboard
4. 📋 **TODO**: Configure plan hierarchy in `determineSubscriptionEventType`
5. 📋 **TODO**: Test with sandbox webhooks
6. 📋 **TODO**: Set up monitoring/alerts for Loops integration

## Resources

- [Loops API Documentation](https://loops.so/docs/api-reference/intro)
- [Loops Events Guide](https://loops.so/docs/events/intro)
- [LemonSqueezy Webhooks](https://docs.lemonsqueezy.com/api/webhooks)

