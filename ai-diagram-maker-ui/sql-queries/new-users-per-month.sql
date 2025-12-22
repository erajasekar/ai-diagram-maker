-- Query: New User Signups Per Month
-- Description: Count of new users who signed up each month
-- 
-- This query provides:
-- - Month and year of signup
-- - Number of new users in that month
-- - Cumulative total of users
-- - Month-over-month growth rate

WITH monthly_signups AS (
  SELECT 
    DATE_TRUNC('month', "createdAt") AS signup_month,
    COUNT(*) AS new_users
  FROM "Users"
  GROUP BY DATE_TRUNC('month', "createdAt")
),
cumulative_users AS (
  SELECT
    signup_month,
    new_users,
    SUM(new_users) OVER (ORDER BY signup_month) AS total_users
  FROM monthly_signups
)
SELECT
  TO_CHAR(signup_month, 'YYYY-MM') AS month,
  TO_CHAR(signup_month, 'Month YYYY') AS month_name,
  new_users,
  total_users AS cumulative_users,
  ROUND(
    (new_users::DECIMAL - LAG(new_users) OVER (ORDER BY signup_month)) / 
    NULLIF(LAG(new_users) OVER (ORDER BY signup_month), 0) * 100, 
    2
  ) AS growth_rate_percent
FROM cumulative_users
ORDER BY signup_month DESC;

-- Alternative: Simple version for just counts
-- SELECT 
--   TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month,
--   COUNT(*) AS new_users
-- FROM "Users"
-- GROUP BY DATE_TRUNC('month', "createdAt")
-- ORDER BY DATE_TRUNC('month', "createdAt") DESC;
