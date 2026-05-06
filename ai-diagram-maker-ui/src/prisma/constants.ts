/**
 * Database and business logic constants
 * Centralized location for all constants used across the application
 */

// User Plan Status Constants
export const USER_PLAN_STATUS = {
  ACTIVE: 'active',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
  PAUSED: 'paused',
  ON_TRIAL: 'on_trial',
  PAST_DUE: 'past_due',
  UNPAID: 'unpaid'
} as const

// Subscription Plan Constants
export const SUBSCRIPTION_PLAN_CONSTANTS = {
  BASIC_PLAN_NAME: 'Basic',
  BASIC_PLAN_LEMON_ORDER_ID: 'basic-plan-free',
  BASIC_PLAN_PRODUCT_ID: 'basic-plan'
} as const

// LemonSqueezy Status Mappings
export const LEMON_SQUEEZY_STATUS_MAPPING = {
  ACTIVE_STATUSES: ['active', 'on_trial'] as const,
  CANCELLED_STATUSES: ['cancelled', 'paused'] as const,
  EXPIRED_STATUSES: ['expired', 'unpaid', 'past_due'] as const
} as const

// Plan Property Names
export const PLAN_PROPERTY_NAMES = {
  AI_CREDIT_LIMIT: 'AI_CREDIT_LIMIT',
  DIAGRAM_REVISION_HISTORY: 'DIAGRAM_REVISION_HISTORY',
  CAN_EXPORT_PNG: 'CAN_EXPORT_PNG',
  CAN_EXPORT_PDF: 'CAN_EXPORT_PDF',
  CAN_EXPORT_MERMAID: 'CAN_EXPORT_MERMAID',
  CAN_EXPORT_DRAWIO: 'CAN_EXPORT_DRAWIO',
  CAN_PUBLISH_IMAGE: 'CAN_PUBLISH_IMAGE',
} as const

// Type exports for TypeScript
export type UserPlanStatus = typeof USER_PLAN_STATUS[keyof typeof USER_PLAN_STATUS]
export type LemonSqueezyActiveStatus = typeof LEMON_SQUEEZY_STATUS_MAPPING.ACTIVE_STATUSES[number]
export type LemonSqueezyCancelledStatus = typeof LEMON_SQUEEZY_STATUS_MAPPING.CANCELLED_STATUSES[number]
export type LemonSqueezyExpiredStatus = typeof LEMON_SQUEEZY_STATUS_MAPPING.EXPIRED_STATUSES[number]
