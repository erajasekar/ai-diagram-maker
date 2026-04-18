export const SUBSCRIPTION_CANCEL_REASON_OPTIONS = [
  { key: 'too_expensive', label: 'Too expensive for what I need' },
  { key: 'not_using_enough', label: "I'm not using it enough" },
  { key: 'missing_features', label: 'Missing features I need' },
  { key: 'found_alternative', label: 'Found a better alternative' },
  { key: 'technical_issues', label: 'Technical issues or reliability' },
  { key: 'other', label: 'Other (please describe below)' },
] as const

export type SubscriptionCancelReasonKey =
  (typeof SUBSCRIPTION_CANCEL_REASON_OPTIONS)[number]['key']

export const SUBSCRIPTION_CANCEL_REASON_KEYS: SubscriptionCancelReasonKey[] =
  SUBSCRIPTION_CANCEL_REASON_OPTIONS.map((o) => o.key)

export function getCancelReasonLabel(key: SubscriptionCancelReasonKey): string {
  const row = SUBSCRIPTION_CANCEL_REASON_OPTIONS.find((o) => o.key === key)
  return row?.label ?? key
}
