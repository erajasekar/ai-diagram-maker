-- Query to get details of all subscribed users (excluding Basic plan)
-- This query returns users who have any subscription plan other than the free Basic plan

-- Option 1: All users with non-Basic plans (regardless of status)
SELECT 
  u.id as user_id,
  u.email,
  u.username,
  u."fullName" as full_name,
  u."createdAt" as user_created_at,
  up.id as user_plan_id,
  sp.name as plan_name,
  sp."productId" as product_id,
  sp.price as plan_price,
  up."lemonPlanName" as lemon_plan_name,
  up."lemonPlanPrice" as lemon_plan_price,
  up.status as subscription_status,
  up."validUntil" as valid_until,
  up."createdAt" as subscription_created_at,
  up."updatedAt" as subscription_updated_at
FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
WHERE sp.name != 'Basic'
ORDER BY u."createdAt" DESC;

-- Option 2: Only ACTIVE subscribed users (excluding Basic plan)
-- Uncomment the query below if you only want active subscriptions
/*
SELECT 
  u.id as user_id,
  u.email,
  u.username,
  u."fullName" as full_name,
  u."createdAt" as user_created_at,
  up.id as user_plan_id,
  sp.name as plan_name,
  sp."productId" as product_id,
  sp.price as plan_price,
  up."lemonPlanName" as lemon_plan_name,
  up."lemonPlanPrice" as lemon_plan_price,
  up.status as subscription_status,
  up."validUntil" as valid_until,
  up."createdAt" as subscription_created_at,
  up."updatedAt" as subscription_updated_at
FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
WHERE sp.name != 'Basic'
  AND up.status IN ('active', 'on_trial')
ORDER BY u."createdAt" DESC;
*/

-- Option 3: Subscribed users with credit balance information
-- Uncomment the query below if you want to include credit usage details
/*
SELECT 
  u.id as user_id,
  u.email,
  u.username,
  u."fullName" as full_name,
  u."createdAt" as user_created_at,
  sp.name as plan_name,
  sp.price as plan_price,
  up.status as subscription_status,
  up."validUntil" as valid_until,
  ucb."billingCycleStartDate" as current_cycle_start,
  ucb."billingCycleEndDate" as current_cycle_end,
  ucb."planCreditsLimit" as plan_credits_limit,
  ucb."planCreditsUsed" as plan_credits_used,
  ucb."totalCreditsLimit" as total_credits_limit,
  ucb."totalCreditsUsed" as total_credits_used,
  (ucb."totalCreditsLimit" - ucb."totalCreditsUsed") as credits_remaining
FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
LEFT JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
WHERE sp.name != 'Basic'
  AND up.status IN ('active', 'on_trial')
ORDER BY u."createdAt" DESC;
*/

-- Option 4: Count of subscribed users by plan
-- Uncomment to get a summary count
/*
SELECT 
  sp.name as plan_name,
  up.status,
  COUNT(DISTINCT u.id) as user_count
FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
WHERE sp.name != 'Basic'
GROUP BY sp.name, up.status
ORDER BY sp.name, up.status;
*/

