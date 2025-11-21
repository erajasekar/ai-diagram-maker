-- Query to find acquisition source of users who upgraded to paid subscription plans
-- and calculate time from user creation to upgrade
--
-- Excludes "Basic" and "BetaUsers" plans (free/beta plans)
-- Includes all paid plans like "Plus", "Max", etc.

SELECT 
    u.id AS user_id,
    u.email,
    u."createdAt" AS user_created_at,
    up."createdAt" AS upgrade_date,
    sp.name AS plan_name,
    sp."productId" AS plan_product_id,
    sp.price AS plan_price,
    
    -- Calculate time to upgrade
    EXTRACT(EPOCH FROM (up."createdAt" - u."createdAt")) / 86400 AS days_to_upgrade,
    EXTRACT(EPOCH FROM (up."createdAt" - u."createdAt")) / 3600 AS hours_to_upgrade,
    EXTRACT(EPOCH FROM (up."createdAt" - u."createdAt")) / 60 AS minutes_to_upgrade,
    
    -- Acquisition source information
    ut."utmSource",
    ut."utmMedium",
    ut."utmCampaign",
    ut.referrer,
    ut."affiliateCode",
    ut."landingPage",
    ut."firstVisitTimestamp",
    
    -- Additional user plan details
    up.status AS subscription_status,
    up."lemonPlanName" AS lemon_plan_name,
    up."validUntil" AS subscription_valid_until
    
FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
LEFT JOIN "UserTracking" ut ON u.id = ut."userId"

WHERE 
    -- Exclude Basic and BetaUsers plans (case-insensitive)
    LOWER(sp.name) NOT IN ('basic', 'betausers')
    
    -- Optional: Filter for active subscriptions only
    -- AND up.status = 'active'
    
ORDER BY 
    up."createdAt" DESC;

-- Summary statistics by acquisition source
-- Uncomment to see aggregated data by UTM source
/*
SELECT 
    ut."utmSource",
    ut."utmMedium",
    ut."utmCampaign",
    COUNT(DISTINCT u.id) AS total_upgraded_users,
    AVG(EXTRACT(EPOCH FROM (up."createdAt" - u."createdAt")) / 86400) AS avg_days_to_upgrade,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (up."createdAt" - u."createdAt")) / 86400) AS median_days_to_upgrade,
    MIN(EXTRACT(EPOCH FROM (up."createdAt" - u."createdAt")) / 86400) AS min_days_to_upgrade,
    MAX(EXTRACT(EPOCH FROM (up."createdAt" - u."createdAt")) / 86400) AS max_days_to_upgrade
FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
LEFT JOIN "UserTracking" ut ON u.id = ut."userId"
WHERE LOWER(sp.name) NOT IN ('basic', 'betausers')
GROUP BY ut."utmSource", ut."utmMedium", ut."utmCampaign"
ORDER BY total_upgraded_users DESC;
*/

