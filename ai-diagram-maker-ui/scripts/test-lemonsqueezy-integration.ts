/**
 * Test script for LemonSqueezy webhook integration
 * Tests the subscription event handling with sample payloads
 */

import { 
  handleLemonSqueezySubscriptionEvent, 
  validateSubscriptionWebhookData,
  getSubscriptionPlanMapping 
} from '../src/prisma/lemonsqueezyFunctions'
import { LemonSqueezySubscriptionAttributes } from '../src/types/lemonsqueezy'

// Sample payload for active subscription (from your example)
const activeSubscriptionPayload: LemonSqueezySubscriptionAttributes = {
  store_id: 222852,
  customer_id: 6805460,
  order_id: 6461434,
  order_item_id: 6405525,
  product_id: 644186,
  variant_id: 1011103,
  product_name: 'AIDiagramMaker-EarlyAccess-Plus-Yearly',
  variant_name: 'Default',
  user_name: 'Rajasekar Elango',
  user_email: 'e.rajasekar@gmail.com',
  status: 'active',
  status_formatted: 'Active',
  card_brand: 'visa',
  card_last_four: '4242',
  payment_processor: 'stripe',
  pause: null,
  cancelled: false,
  trial_ends_at: null,
  billing_anchor: 24,
  first_subscription_item: {
    id: 4353165,
    subscription_id: 1510557,
    price_id: 1605167,
    quantity: 1,
    is_usage_based: false,
    created_at: '2025-09-24T00:09:40.000000Z',
    updated_at: '2025-09-24T00:10:08.000000Z'
  },
  urls: {
    update_payment_method: 'https://aidiagrammaker.lemonsqueezy.com/subscription/1510557/payment-details?expires=1758694209&signature=9779ad03c347a375d8fdc0412f13da9ba52c35742801e1b3d86e5035ad46d74c',
    customer_portal: 'https://aidiagrammaker.lemonsqueezy.com/billing?expires=1758694209&test_mode=1&user=3180558&signature=c5a8359dabda4266e55f388d6722390b75a877b4c9d55d4f4d509a170039b142',
    customer_portal_update_subscription: 'https://aidiagrammaker.lemonsqueezy.com/billing/1510557/update?expires=1758694209&user=3180558&signature=79a4f2bb8306722d15b60c7c0c08d04af981f1259d957c950fb15df0fe937f10'
  },
  renews_at: '2026-09-24T00:09:31.000000Z',
  ends_at: null,
  created_at: '2025-09-24T00:09:32.000000Z',
  updated_at: '2025-09-24T00:09:38.000000Z',
  test_mode: true
}

// Sample payload for cancelled subscription (from your terminal output)
const cancelledSubscriptionPayload: LemonSqueezySubscriptionAttributes = {
  store_id: 222852,
  customer_id: 6805460,
  order_id: 6461387,
  order_item_id: 6405479,
  product_id: 644184,
  variant_id: 1011101,
  product_name: 'AIDiagramMaker-EarlyAccess-Plus-Monthly',
  variant_name: 'Default',
  user_name: 'Rajasekar Elango',
  user_email: 'e.rajasekar@gmail.com',
  status: 'cancelled',
  status_formatted: 'Cancelled',
  card_brand: 'visa',
  card_last_four: '4242',
  payment_processor: 'stripe',
  pause: null,
  cancelled: true,
  trial_ends_at: null,
  billing_anchor: 23,
  first_subscription_item: {
    id: 4353044,
    subscription_id: 1510527,
    price_id: 1605164,
    quantity: 1,
    is_usage_based: false,
    created_at: '2025-09-23T23:56:53.000000Z',
    updated_at: '2025-09-23T23:58:51.000000Z'
  },
  urls: {
    update_payment_method: 'https://aidiagrammaker.lemonsqueezy.com/subscription/1510527/payment-details?expires=1758693531&signature=b2eda51d7b7d865116b01990e748038b3f2e273559b951ddc0dbabcd1ff3254d',
    customer_portal: 'https://aidiagrammaker.lemonsqueezy.com/billing?expires=1758693531&test_mode=1&user=3180558&signature=c1b45573d763242893fbcbf1bde5b58743e106dce89b95b7b88279d755c4dcf0',
    customer_portal_update_subscription: 'https://aidiagrammaker.lemonsqueezy.com/billing/1510527/update?expires=1758693531&user=3180558&signature=f0110d318cdc565d014b816a52ee4558779a5b03bad284a6bc1f447cef904a7c'
  },
  renews_at: '2025-10-23T23:56:45.000000Z',
  ends_at: '2025-10-23T23:56:45.000000Z',
  created_at: '2025-09-23T23:56:46.000000Z',
  updated_at: '2025-09-23T23:58:48.000000Z',
  test_mode: true
}

// Sample payload for expired subscription
const expiredSubscriptionPayload: LemonSqueezySubscriptionAttributes = {
  ...cancelledSubscriptionPayload,
  status: 'expired',
  status_formatted: 'Expired',
  cancelled: true,
  ends_at: '2025-09-23T23:56:45.000000Z', // Past date
}

async function testValidation() {
  console.log('🧪 Testing webhook data validation...')
  
  // Test valid payload
  const validResult = validateSubscriptionWebhookData(activeSubscriptionPayload)
  console.log('✅ Valid payload validation:', validResult)
  
  // Test invalid payload (missing required field)
  const invalidPayload = { ...activeSubscriptionPayload }
  delete (invalidPayload as any).user_email
  const invalidResult = validateSubscriptionWebhookData(invalidPayload)
  console.log('❌ Invalid payload validation:', invalidResult)
}

async function testActiveSubscription() {
  console.log('\n🧪 Testing active subscription event...')
  try {
    await handleLemonSqueezySubscriptionEvent(activeSubscriptionPayload)
    console.log('✅ Active subscription test completed')
  } catch (error) {
    console.error('❌ Active subscription test failed:', error)
  }
}

async function testCancelledSubscription() {
  console.log('\n🧪 Testing cancelled subscription event...')
  try {
    await handleLemonSqueezySubscriptionEvent(cancelledSubscriptionPayload)
    console.log('✅ Cancelled subscription test completed')
  } catch (error) {
    console.error('❌ Cancelled subscription test failed:', error)
  }
}

async function testExpiredSubscription() {
  console.log('\n🧪 Testing expired subscription event...')
  try {
    await handleLemonSqueezySubscriptionEvent(expiredSubscriptionPayload)
    console.log('✅ Expired subscription test completed')
  } catch (error) {
    console.error('❌ Expired subscription test failed:', error)
  }
}

async function showPlanMapping() {
  console.log('\n📋 Current subscription plan mapping...')
  try {
    await getSubscriptionPlanMapping()
  } catch (error) {
    console.error('❌ Failed to get plan mapping:', error)
  }
}

async function runTests() {
  console.log('🚀 Starting LemonSqueezy integration tests...\n')
  
  try {
    await showPlanMapping()
    await testValidation()
    await testActiveSubscription()
    await testCancelledSubscription()
    await testExpiredSubscription()
    
    console.log('\n✅ All tests completed!')
  } catch (error) {
    console.error('\n❌ Test suite failed:', error)
    process.exit(1)
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests()
}
