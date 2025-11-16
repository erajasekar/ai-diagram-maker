import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import crypto from 'crypto';
import { Readable } from 'stream';
import rawBody from 'raw-body';
import { config } from '@/lib/config';
import { 
  handleLemonSqueezySubscriptionEvent, 
  validateSubscriptionWebhookData 
} from '@/prisma/lemonsqueezyFunctions';
import { 
  LemonSqueezyWebhookPayload, 
  LemonSqueezyEventName 
} from '@/types/lemonsqueezy';
import { sendTransactionalEmail, LOOPS_CONSTANTS } from '@/lib/loops';

/**
 * Send guidance email when payment email doesn't match an existing user
 */
async function sendMissingUserGuidanceEmail(paymentEmail: string) {
  console.log('RAJA: Preparing to send missing-user guidance email via Loops.', {
    payment_email: paymentEmail,
    transactionalId: LOOPS_CONSTANTS.TRANSACTIONAL_EMAIL_IDS.MISSING_USER_GUIDANCE
  });
  await sendTransactionalEmail({
    transactionalId: LOOPS_CONSTANTS.TRANSACTIONAL_EMAIL_IDS.MISSING_USER_GUIDANCE,
    email: paymentEmail,
    dataVariables: {
      payment_email: paymentEmail,
      bccAddress: LOOPS_CONSTANTS.BCC_ADDRESSES.ADMIN
    }
  });
  console.log('RAJA: Missing-user guidance email sent via Loops.', {
    payment_email: paymentEmail
  });
}

/**
 * Check if the event is subscription-related
 */
function isSubscriptionEvent(eventName: LemonSqueezyEventName): boolean {
  const subscriptionEvents: LemonSqueezyEventName[] = [
    'subscription_created',
    'subscription_updated', 
    'subscription_cancelled',
    'subscription_resumed',
    'subscription_expired',
    'subscription_paused',
    'subscription_unpaused',
    'subscription_payment_failed',
    'subscription_payment_success',
    'subscription_payment_recovered'
  ];
  
  return subscriptionEvents.includes(eventName);
}

/**
 * LemonSqueezy webhook handler
 * Receives and validates subscription events from LemonSqueezy
 */
export async function POST(request: Request) {
  try {
    // Get the raw body for signature validation
    const body = await rawBody(Readable.from(Buffer.from(await request.text())));
    const headersList = await headers();
    const payload = JSON.parse(body.toString());
    const sigString = headersList.get("x-signature");
    
    // Get webhook secret from config
    const secret = config.lemonSqueezy.webhookSecret;
    
    if (!secret) {
      console.error('LemonSqueezy webhook secret not configured');
      return NextResponse.json(
        { message: "Webhook secret not configured" }, 
        { status: 500 }
      );
    }

    // Create HMAC signature
    const hmac = crypto.createHmac("sha256", secret);
    const digest = Buffer.from(hmac.update(body).digest("hex"), "utf8");
    const signature = Buffer.from(
      Array.isArray(sigString) ? sigString.join("") : sigString || "",
      "utf8"
    );

    // Validate signature using timing-safe comparison
    if (!crypto.timingSafeEqual(digest, signature)) {
      console.error('Invalid webhook signature');
      return NextResponse.json(
        { message: "Invalid signature" }, 
        { status: 403 }
      );
    }

    // Validate payload structure
    if (!payload || !payload.data || !payload.data.attributes) {
      console.error("Invalid payload structure:", payload);
      return NextResponse.json(
        { message: "Invalid payload" }, 
        { status: 400 }
      );
    }

    // Type the payload
    const webhookPayload = payload as LemonSqueezyWebhookPayload;
    const eventName = webhookPayload.meta?.event_name;
    const attributes = webhookPayload.data?.attributes;

    // Log the received payload for debugging
    console.log('✅ LemonSqueezy webhook received:', {
      event_name: eventName
    });

    // Process subscription-related events
    if (eventName && isSubscriptionEvent(eventName)) {
      try {
        // Validate required subscription data
        if (!validateSubscriptionWebhookData(attributes)) {
          console.error('❌ Invalid subscription webhook data');
          return NextResponse.json(
            { message: "Invalid subscription data" }, 
            { status: 400 }
          );
        }

        // Process the subscription event - pass both subscription ID and attributes
        const subscriptionId = webhookPayload.data?.id;
        await handleLemonSqueezySubscriptionEvent(attributes, subscriptionId);
        
        console.log(`✅ Successfully processed ${eventName} event`);
        
      } catch (error) {
        console.error(`❌ Error processing ${eventName} event:`, error);
        // If user not found, send guidance email via Loops and return 200 to avoid retries
        if (
          error instanceof Error &&
          /User not found/i.test(error.message) &&
          attributes?.user_email
        ) {
          try {
            console.log('RAJA: User not found for subscription webhook. Triggering guidance email.');
            await sendMissingUserGuidanceEmail(attributes.user_email);
          } catch (loopsErr) {
            console.error('RAJA: Failed to send Loops guidance email for missing user:', loopsErr);
            // fallthrough: still respond 200 to prevent repeated retries for this condition
          }
          
          return NextResponse.json(
            { 
              message: "No user found; sent guidance email to payment address.",
              note: "Acknowledged to prevent retries."
            },
            { status: 200 }
          );
        }

        // Return 500 for other processing errors so LemonSqueezy retries
        return NextResponse.json(
          { 
            message: "Error processing subscription event", 
            error: error instanceof Error ? error.message : 'Unknown error'
          }, 
          { status: 500 }
        );
      }
    } else {
      console.log(`ℹ️ Ignoring non-subscription event: ${eventName}`);
    }

    // Return success response
    return NextResponse.json(
      { message: "Webhook received successfully" }, 
      { status: 200 }
    );

  } catch (error) {
    console.error('Error processing LemonSqueezy webhook:', error);
    return NextResponse.json(
      { message: "Internal server error" }, 
      { status: 500 }
    );
  }
}
