/**
 * LemonSqueezy Webhook Types
 * Based on https://docs.lemonsqueezy.com/api/subscriptions/the-subscription-object
 */

// Subscription status values from LemonSqueezy
export type LemonSqueezySubscriptionStatus = 
  | 'on_trial'
  | 'active' 
  | 'paused'
  | 'past_due'
  | 'unpaid'
  | 'cancelled'
  | 'expired';

// Webhook event names
export type LemonSqueezyEventName = 
  | 'order_created'
  | 'subscription_created'
  | 'subscription_updated'
  | 'subscription_cancelled'
  | 'subscription_resumed'
  | 'subscription_expired'
  | 'subscription_paused'
  | 'subscription_unpaused'
  | 'subscription_payment_failed'
  | 'subscription_payment_success'
  | 'subscription_payment_recovered';

// First subscription item details
export interface LemonSqueezySubscriptionItem {
  id: number;
  subscription_id: number;
  price_id: number;
  quantity: number;
  is_usage_based: boolean;
  created_at: string;
  updated_at: string;
}

// Subscription URLs for customer management
export interface LemonSqueezySubscriptionUrls {
  update_payment_method: string;
  customer_portal: string;
  customer_portal_update_subscription: string;
}

// Main subscription attributes from webhook payload
export interface LemonSqueezySubscriptionAttributes {
  store_id: number;
  customer_id: number;
  order_id: number;
  order_item_id: number;
  product_id: number;
  variant_id: number;
  product_name: string;
  variant_name: string;
  user_name: string;
  user_email: string;
  status: LemonSqueezySubscriptionStatus;
  status_formatted: string;
  card_brand: string;
  card_last_four: string;
  payment_processor: string;
  pause: Record<string, unknown> | null; // Can be null or object
  cancelled: boolean;
  trial_ends_at: string | null;
  billing_anchor: number;
  first_subscription_item: LemonSqueezySubscriptionItem;
  urls: LemonSqueezySubscriptionUrls;
  renews_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
  test_mode: boolean;
}

// Webhook metadata
export interface LemonSqueezyWebhookMeta {
  event_name: LemonSqueezyEventName;
  webhook_id: string;
  custom_data?: Record<string, unknown>;
}

// Webhook data structure
export interface LemonSqueezyWebhookData {
  type: 'subscriptions';
  id: string;
  attributes: LemonSqueezySubscriptionAttributes;
}

// Complete webhook payload structure
export interface LemonSqueezyWebhookPayload {
  meta: LemonSqueezyWebhookMeta;
  data: LemonSqueezyWebhookData;
}

/** first_order_item on order webhooks (see Lemon Squeezy example payloads) */
export interface LemonSqueezyFirstOrderItem {
  order_id?: number;
  product_id: number;
  variant_id: number;
  product_name?: string;
  variant_name?: string;
  price?: number;
}

/** Order object attributes on order_created webhooks */
export interface LemonSqueezyOrderAttributes {
  store_id: number;
  customer_id: number;
  user_email: string;
  user_name?: string;
  status: string;
  first_order_item: LemonSqueezyFirstOrderItem;
  total_usd?: number;
  test_mode?: boolean;
}

// Simplified payload for logging (matches the format in your terminal output)
export interface LemonSqueezyLogPayload {
  event_name: LemonSqueezyEventName;
  webhook_id: string;
  custom_data?: Record<string, unknown>;
  data_type: string;
  data_id: string;
  attributes: LemonSqueezySubscriptionAttributes;
  timestamp: string;
}

// Type for subscription update operations
export interface SubscriptionUpdateData {
  userEmail: string;
  productId: number;
  status: LemonSqueezySubscriptionStatus;
  lemonSubscriptionId: string;
  variantId: number;
  planName: string;
  planPrice: string;
  cancelUrl?: string;
  updateUrl?: string;
  validUntil?: Date;
}
