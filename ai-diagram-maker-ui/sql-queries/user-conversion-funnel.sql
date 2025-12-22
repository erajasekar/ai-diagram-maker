-- Query: User Conversion Funnel & Metrics
-- Description: Comprehensive monthly metrics showing the complete user journey
-- 
-- This query provides a complete view of:
-- - User signups
-- - Paid conversions (excludes Basic/Beta plans)
-- - Credit usage patterns
-- - Conversion rates and trends
--
-- Note: Paid users are identified as those with plans that do NOT contain 'basic' or 'beta' in the plan name

WITH monthly_signups AS (
  SELECT 
    DATE_TRUNC('month', "createdAt") AS month,
    COUNT(*) AS new_users,
    COUNT(DISTINCT id) AS unique_users
  FROM "Users"
  GROUP BY DATE_TRUNC('month', "createdAt")
),
monthly_paid_conversions AS (
  SELECT 
    DATE_TRUNC('month', up."createdAt") AS month,
    COUNT(DISTINCT up."userId") AS new_paid_users,
    COUNT(DISTINCT CASE WHEN up.status = 'active' THEN up."userId" END) AS active_paid_users,
    COUNT(DISTINCT CASE WHEN up.status = 'cancelled' THEN up."userId" END) AS cancelled_paid_users
  FROM "UserPlan" up
  JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
  WHERE LOWER(sp.name) NOT LIKE '%basic%' 
    AND LOWER(sp.name) NOT LIKE '%beta%'
  GROUP BY DATE_TRUNC('month', up."createdAt")
),
monthly_engagement AS (
  SELECT
    DATE_TRUNC('month', dc."createdAt") AS month,
    COUNT(DISTINCT dc."userId") AS active_users,
    COUNT(*) AS total_conversations,
    SUM(dc."creditsUsed") AS total_credits_used,
    AVG(dc."creditsUsed") AS avg_credits_per_conversation
  FROM "DiagramConversation" dc
  GROUP BY DATE_TRUNC('month', dc."createdAt")
),
monthly_topups AS (
  SELECT
    DATE_TRUNC('month', ct."createdAt") AS month,
    COUNT(DISTINCT ct."userId") AS users_with_topups,
    COUNT(*) AS total_topups,
    SUM(ct."priceUsd") AS topup_revenue
  FROM "CreditTopup" ct
  WHERE ct.status = 'completed'
  GROUP BY DATE_TRUNC('month', ct."createdAt")
)
SELECT
  TO_CHAR(COALESCE(ms.month, mpc.month, me.month, mt.month), 'YYYY-MM') AS month,
  TO_CHAR(COALESCE(ms.month, mpc.month, me.month, mt.month), 'Month YYYY') AS month_name,
  
  -- User acquisition
  COALESCE(ms.new_users, 0) AS new_signups,
  SUM(COALESCE(ms.new_users, 0)) OVER (ORDER BY COALESCE(ms.month, mpc.month, me.month, mt.month)) AS total_users,
  
  -- Paid conversions
  COALESCE(mpc.new_paid_users, 0) AS new_paid_conversions,
  COALESCE(mpc.active_paid_users, 0) AS active_subscriptions,
  COALESCE(mpc.cancelled_paid_users, 0) AS cancelled_subscriptions,
  SUM(COALESCE(mpc.new_paid_users, 0)) OVER (ORDER BY COALESCE(ms.month, mpc.month, me.month, mt.month)) AS total_paid_users,
  
  -- Engagement metrics
  COALESCE(me.active_users, 0) AS active_users_this_month,
  COALESCE(me.total_conversations, 0) AS total_conversations,
  ROUND(COALESCE(me.avg_credits_per_conversation, 0), 2) AS avg_credits_per_conversation,
  
  -- Topup metrics
  COALESCE(mt.users_with_topups, 0) AS users_purchasing_topups,
  COALESCE(mt.total_topups, 0) AS total_topup_purchases,
  ROUND(COALESCE(mt.topup_revenue, 0), 2) AS topup_revenue_usd,
  
  -- Conversion rates
  CASE 
    WHEN COALESCE(ms.new_users, 0) > 0 
    THEN ROUND((COALESCE(mpc.new_paid_users, 0)::DECIMAL / ms.new_users::DECIMAL) * 100, 2)
    ELSE 0 
  END AS signup_to_paid_conversion_rate,
  
  CASE 
    WHEN COALESCE(mpc.new_paid_users, 0) > 0
    THEN ROUND((COALESCE(mpc.cancelled_paid_users, 0)::DECIMAL / mpc.new_paid_users::DECIMAL) * 100, 2)
    ELSE 0
  END AS churn_rate_percent,
  
  CASE 
    WHEN COALESCE(ms.new_users, 0) > 0
    THEN ROUND((COALESCE(me.active_users, 0)::DECIMAL / ms.new_users::DECIMAL) * 100, 2)
    ELSE 0
  END AS activation_rate_percent

FROM monthly_signups ms
FULL OUTER JOIN monthly_paid_conversions mpc ON ms.month = mpc.month
FULL OUTER JOIN monthly_engagement me ON ms.month = me.month
FULL OUTER JOIN monthly_topups mt ON ms.month = mt.month
WHERE COALESCE(ms.month, mpc.month, me.month, mt.month) IS NOT NULL
ORDER BY COALESCE(ms.month, mpc.month, me.month, mt.month) DESC;
