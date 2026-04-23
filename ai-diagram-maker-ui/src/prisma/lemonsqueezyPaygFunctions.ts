import { getPaygPackByVariantId } from '@/lib/pricing/pricing-constants'
import type { LemonSqueezyOrderAttributes } from '@/types/lemonsqueezy'
import { addPaygTopupCreditsFromOrder } from './creditFunctions'
import { findUserByEmail } from './lemonsqueezyFunctions'

/**
 * Fulfill pay-as-you-go credit packs from Lemon Squeezy order_created (one-time products).
 */
export async function handlePaygOrderCreated(
  orderId: string,
  attributes: LemonSqueezyOrderAttributes
): Promise<void> {
  if (!orderId) {
    console.warn('RAJA payg: missing order id, skipping')
    return
  }

  const status = (attributes.status || '').toLowerCase()
  if (status !== 'paid') {
    console.log('RAJA payg: order not paid, skipping', { orderId, status: attributes.status })
    return
  }

  const firstItem = attributes.first_order_item
  if (!firstItem || firstItem.variant_id === undefined || firstItem.variant_id === null) {
    console.warn('RAJA payg: order missing first_order_item.variant_id', { orderId })
    return
  }

  const variantKey = firstItem.variant_id
  const pack = getPaygPackByVariantId(variantKey)
  if (!pack) {
    console.log('RAJA payg: variant not a PAYG pack, ignoring', {
      orderId,
      variant_id: variantKey,
      product_id: firstItem.product_id,
    })
    return
  }

  const email = attributes.user_email?.trim()
  if (!email) {
    console.warn('RAJA payg: order missing user_email', { orderId })
    return
  }

  const user = await findUserByEmail(email)

  await addPaygTopupCreditsFromOrder({
    userId: user.id,
    creditsAmount: pack.credits,
    priceUsd: pack.priceUsd,
    externalOrderId: orderId,
  })
}
