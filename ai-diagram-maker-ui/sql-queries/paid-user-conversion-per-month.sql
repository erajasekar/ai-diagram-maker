-- Query: Paid User Conversions Per Month
-- Description: Track when users convert to paid plans each month
-- 
-- This query provides:
-- - Month and year of conversion
-- - Number of new paid conversions (excludes Basic/Beta plans)
-- - Conversion rate compared to new signups in the same month
-- - Cumulative paid users
-- - Revenue metrics (if applicable)
--
-- Note: Paid users are identified as those with plans that do NOT contain 'basic' or 'beta' in the plan name

WITH monthly_conversions AS (
  SELECT 
    DATE_TRUNC('month', up."createdAt") AS conversion_month,
    COUNT(DISTINCT up."userId") AS new_paid_users,
    COUNT(DISTINCT CASE WHEN up.status = 'active' THEN up."userId" END) AS active_paid_users
  FROM "UserPlan" up
  JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
  WHERE LOWER(sp.name) NOT LIKE '%basic%' 
    AND LOWER(sp.name) NOT LIKE '%beta%'
  GROUP BY DATE_TRUNC('month', up."createdAt")
),
monthly_signups AS (
  SELECT 
    DATE_TRUNC('month', "createdAt") AS signup_month,
    COUNT(*) AS new_users
  FROM "Users"
  GROUP BY DATE_TRUNC('month', "createdAt")
),
combined_metrics AS (
  SELECT
    COALESCE(mc.conversion_month, ms.signup_month) AS month,
    COALESCE(ms.new_users, 0) AS new_signups,
    COALESCE(mc.new_paid_users, 0) AS new_paid_users,
    COALESCE(mc.active_paid_users, 0) AS active_paid_users,
    SUM(COALESCE(mc.new_paid_users, 0)) OVER (ORDER BY COALESCE(mc.conversion_month, ms.signup_month)) AS cumulative_paid_users
  FROM monthly_conversions mc
  FULL OUTER JOIN monthly_signups ms 
    ON mc.conversion_month = ms.signup_month
)
SELECT
  TO_CHAR(month, 'YYYY-MM') AS month,
  TO_CHAR(month, 'Month YYYY') AS month_name,
  new_signups,
  new_paid_users,
  active_paid_users,
  cumulative_paid_users,
  CASE 
    WHEN new_signups > 0 
    THEN ROUND((new_paid_users::DECIMAL / new_signups::DECIMAL) * 100, 2)
    ELSE 0 
  END AS conversion_rate_percent,
  ROUND(
    (new_paid_users::DECIMAL - LAG(new_paid_users) OVER (ORDER BY month)) / 
    NULLIF(LAG(new_paid_users) OVER (ORDER BY month), 0) * 100, 
    2
  ) AS growth_rate_percent
FROM combined_metrics
WHERE month IS NOT NULL
ORDER BY month DESC;

-- Alternative: Detailed conversion with plan breakdown
-- SELECT 
--   TO_CHAR(DATE_TRUNC('month', up."createdAt"), 'YYYY-MM') AS month,
--   sp.name AS plan_name,
--   COUNT(*) AS conversions,
--   COUNT(CASE WHEN up.status = 'active' THEN 1 END) AS active_subscriptions,
--   SUM(CAST(up."lemonPlanPrice" AS DECIMAL)) AS total_mrr
-- FROM "UserPlan" up
-- JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
-- WHERE LOWER(sp.name) NOT LIKE '%basic%' 
--   AND LOWER(sp.name) NOT LIKE '%beta%'
-- GROUP BY DATE_TRUNC('month', up."createdAt"), sp.name
-- ORDER BY DATE_TRUNC('month', up."createdAt") DESC, sp.name;
