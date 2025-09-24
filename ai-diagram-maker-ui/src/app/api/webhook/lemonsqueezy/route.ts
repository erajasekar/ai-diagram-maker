import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import crypto from 'crypto';
import { Readable } from 'stream';
import rawBody from 'raw-body';
import { config } from '@/lib/config';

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

    // Log the received payload for debugging
    console.log('✅ LemonSqueezy webhook received:', {
      event_name: payload.meta?.event_name,
      webhook_id: payload.meta?.webhook_id,
      custom_data: payload.meta?.custom_data,
      data_type: payload.data?.type,
      data_id: payload.data?.id,
      attributes: payload.data?.attributes,
      timestamp: new Date().toISOString()
    });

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
