-- ============================================================================
-- AI Credit, Token, and Cost Usage Analysis for Paid Users by Billing Cycle
-- ============================================================================
-- This SQL file contains queries to analyze usage patterns for paid users
-- (non-basic plan users) across their billing cycles.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Query 1: Current Billing Cycle Usage for All Paid Users
-- ----------------------------------------------------------------------------
-- Shows current billing cycle usage for all paid users with plan details
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    sp.name AS plan_name,
    up."lemonPlanPrice" AS plan_price,
    up.status AS subscription_status,
    
    -- Billing cycle information
    ucb."billingCycleStartDate" AS cycle_start,
    ucb."billingCycleEndDate" AS cycle_end,
    
    -- Plan credits
    ucb."planCreditsLimit" AS plan_credits_limit,
    ucb."planCreditsUsed" AS plan_credits_used,
    (ucb."planCreditsLimit" - ucb."planCreditsUsed") AS plan_credits_remaining,
    ucb."planCostUsd" AS plan_cost_usd,
    
    -- Top-up credits
    ucb."topupCreditsAvailable" AS topup_credits_available,
    ucb."topupCreditsUsed" AS topup_credits_used,
    ucb."topupCostUsd" AS topup_cost_usd,
    
    -- Total usage
    ucb."totalCreditsLimit" AS total_credits_limit,
    ucb."totalCreditsUsed" AS total_credits_used,
    (ucb."totalCreditsLimit" - ucb."totalCreditsUsed") AS total_credits_remaining,
    ucb."totalCostUsd" AS total_cost_usd,
    
    -- Usage percentage
    ROUND((ucb."totalCreditsUsed" / NULLIF(ucb."totalCreditsLimit", 0) * 100)::numeric, 2) AS usage_percentage,
    
    -- Credit availability
    CASE 
        WHEN (ucb."totalCreditsLimit" - ucb."totalCreditsUsed") > 0 THEN true
        ELSE false
    END AS has_credits,
    
    -- Token usage from conversations
    COALESCE(SUM(dc."inputTokens"), 0) AS total_input_tokens,
    COALESCE(SUM(dc."outputTokens"), 0) AS total_output_tokens,
    COALESCE(SUM(dc."cachedInputTokens"), 0) AS total_cached_input_tokens,
    COALESCE(SUM(dc."cacheWriteInputTokens"), 0) AS total_cache_write_tokens,
    COALESCE(SUM(dc."totalTokens"), 0) AS total_tokens,
    
    -- Conversation counts
    COUNT(dc.id) AS conversation_count,
    
    ucb."updatedAt" AS last_updated

FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
INNER JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
LEFT JOIN "DiagramConversation" dc ON u.id = dc."userId" 
    AND dc."createdAt" >= ucb."billingCycleStartDate"
    AND dc."createdAt" < ucb."billingCycleEndDate"

WHERE 
    -- Exclude basic plan users (adjust plan name as needed)
    LOWER(sp.name) NOT LIKE '%basic%'
    AND LOWER(sp.name) NOT LIKE '%free%'


GROUP BY 
    u.id, u.email, u."fullName", sp.name, up."lemonPlanPrice", up.status,
    ucb."billingCycleStartDate", ucb."billingCycleEndDate",
    ucb."planCreditsLimit", ucb."planCreditsUsed", ucb."planCostUsd",
    ucb."topupCreditsAvailable", ucb."topupCreditsUsed", ucb."topupCostUsd",
    ucb."totalCreditsLimit", ucb."totalCreditsUsed", ucb."totalCostUsd",
    ucb."updatedAt"

ORDER BY ucb."totalCreditsUsed" DESC;


-- ----------------------------------------------------------------------------
-- Query 2: Historical Usage Across All Billing Cycles for Paid Users
-- ----------------------------------------------------------------------------
-- Shows usage history for all billing cycles from UserCreditHistory
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    sp.name AS plan_name,
    
    -- Billing cycle information
    uch."billingCycleStartDate" AS cycle_start,
    uch."billingCycleEndDate" AS cycle_end,
    DATE_PART('day', uch."billingCycleEndDate" - uch."billingCycleStartDate") AS cycle_days,
    
    -- Plan credits
    uch."planCreditsLimit" AS plan_credits_limit,
    uch."planCreditsUsed" AS plan_credits_used,
    uch."planCostUsd" AS plan_cost_usd,
    
    -- Top-up credits
    uch."topupCreditsAvailable" AS topup_credits_available,
    uch."topupCreditsUsed" AS topup_credits_used,
    uch."topupCostUsd" AS topup_cost_usd,
    uch."topupCreditsCarried" AS topup_credits_carried,
    
    -- Total usage
    uch."totalCreditsLimit" AS total_credits_limit,
    uch."totalCreditsUsed" AS total_credits_used,
    uch."totalCostUsd" AS total_cost_usd,
    
    -- Usage metrics
    ROUND((uch."totalCreditsUsed" / NULLIF(uch."totalCreditsLimit", 0) * 100)::numeric, 2) AS usage_percentage,
    ROUND((uch."totalCostUsd" / NULLIF(DATE_PART('day', uch."billingCycleEndDate" - uch."billingCycleStartDate"), 0))::numeric, 6) AS avg_daily_cost,
    
    uch."createdAt" AS recorded_at

FROM "UserCreditHistory" uch
INNER JOIN "Users" u ON uch."userId" = u.id
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id

WHERE 
    -- Exclude basic plan users
    LOWER(sp.name) NOT LIKE '%basic%'
    AND LOWER(sp.name) NOT LIKE '%free%'

ORDER BY 
    u.email,
    uch."billingCycleStartDate" DESC;


-- ----------------------------------------------------------------------------
-- Query 3: Detailed Token Usage by Model and Conversation Type
-- ----------------------------------------------------------------------------
-- Breaks down token usage by AI model and conversation type for current cycle
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    sp.name AS plan_name,
    dc."modelUsed" AS model,
    dc."conversationType" AS conversation_type,
    
    -- Billing cycle
    ucb."billingCycleStartDate" AS cycle_start,
    ucb."billingCycleEndDate" AS cycle_end,
    
    -- Aggregated token metrics
    COUNT(dc.id) AS conversation_count,
    SUM(dc."inputTokens") AS total_input_tokens,
    SUM(dc."outputTokens") AS total_output_tokens,
    SUM(dc."cachedInputTokens") AS total_cached_input_tokens,
    SUM(dc."cacheWriteInputTokens") AS total_cache_write_tokens,
    SUM(dc."totalTokens") AS total_tokens,
    
    -- Cost metrics
    SUM(dc."creditsUsed") AS total_credits_used,
    SUM(dc."costUsd") AS total_cost_usd,
    
    -- Averages
    ROUND(AVG(dc."inputTokens")::numeric, 2) AS avg_input_tokens,
    ROUND(AVG(dc."outputTokens")::numeric, 2) AS avg_output_tokens,
    ROUND(AVG(dc."totalTokens")::numeric, 2) AS avg_total_tokens,
    ROUND(AVG(dc."creditsUsed")::numeric, 4) AS avg_credits_per_conversation,
    ROUND(AVG(dc."costUsd")::numeric, 6) AS avg_cost_per_conversation,
    
    -- Processing time
    ROUND(AVG(dc."processingTime")::numeric, 2) AS avg_processing_time_ms

FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
INNER JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"
    AND dc."createdAt" >= ucb."billingCycleStartDate"
    AND dc."createdAt" < ucb."billingCycleEndDate"

WHERE 
    -- Exclude basic plan users
    LOWER(sp.name) NOT LIKE '%basic%'
    AND LOWER(sp.name) NOT LIKE '%free%'
    AND up.status IN ('active', 'on_trial')

GROUP BY 
    u.id, u.email, sp.name, dc."modelUsed", dc."conversationType",
    ucb."billingCycleStartDate", ucb."billingCycleEndDate"

ORDER BY 
    u.email,
    total_cost_usd DESC;


-- ----------------------------------------------------------------------------
-- Query 4: Top-Up Credits Analysis for Paid Users
-- ----------------------------------------------------------------------------
-- Shows top-up purchase history and usage for paid users
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    sp.name AS plan_name,
    
    -- Top-up details
    ct.id AS topup_id,
    ct."creditsAmount" AS topup_credits,
    ct."priceUsd" AS topup_price_usd,
    ct."paymentProvider" AS payment_provider,
    ct."externalOrderId" AS order_id,
    ct.status AS topup_status,
    ct."expiresAt" AS expires_at,
    ct."createdAt" AS purchased_at,
    
    -- Current balance info
    ucb."topupCreditsAvailable" AS current_topup_available,
    ucb."topupCreditsUsed" AS current_topup_used,
    
    -- Expiration status
    CASE 
        WHEN ct."expiresAt" IS NULL THEN 'No Expiration'
        WHEN ct."expiresAt" > NOW() THEN 'Active'
        ELSE 'Expired'
    END AS expiration_status,
    
    -- Days until expiration
    CASE 
        WHEN ct."expiresAt" IS NULL THEN NULL
        ELSE DATE_PART('day', ct."expiresAt" - NOW())
    END AS days_until_expiration

FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
INNER JOIN "CreditTopup" ct ON u.id = ct."userId"
LEFT JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"

WHERE 
    -- Exclude basic plan users
    LOWER(sp.name) NOT LIKE '%basic%'
    AND LOWER(sp.name) NOT LIKE '%free%'
    -- Only completed top-ups
    AND ct.status = 'completed'

ORDER BY 
    u.email,
    ct."createdAt" DESC;


-- ----------------------------------------------------------------------------
-- Query 5: Usage Summary by Plan Type
-- ----------------------------------------------------------------------------
-- Aggregated statistics grouped by subscription plan
-- ----------------------------------------------------------------------------

SELECT 
    sp.name AS plan_name,
    sp."productId" AS product_id,
    sp.price AS plan_price,
    
    -- User counts
    COUNT(DISTINCT u.id) AS total_users,
    COUNT(DISTINCT CASE WHEN up.status = 'active' THEN u.id END) AS active_users,
    
    -- Credit usage aggregates
    SUM(ucb."planCreditsLimit") AS total_plan_credits_limit,
    SUM(ucb."planCreditsUsed") AS total_plan_credits_used,
    SUM(ucb."topupCreditsUsed") AS total_topup_credits_used,
    SUM(ucb."totalCreditsUsed") AS total_credits_used,
    
    -- Cost aggregates
    SUM(ucb."planCostUsd") AS total_plan_cost_usd,
    SUM(ucb."topupCostUsd") AS total_topup_cost_usd,
    SUM(ucb."totalCostUsd") AS total_cost_usd,
    
    -- Averages per user
    ROUND(AVG(ucb."planCreditsUsed")::numeric, 4) AS avg_plan_credits_per_user,
    ROUND(AVG(ucb."totalCreditsUsed")::numeric, 4) AS avg_total_credits_per_user,
    ROUND(AVG(ucb."totalCostUsd")::numeric, 6) AS avg_cost_per_user,
    
    -- Token usage
    SUM(COALESCE(token_stats.total_tokens, 0)) AS total_tokens_all_users,
    ROUND(AVG(COALESCE(token_stats.total_tokens, 0))::numeric, 2) AS avg_tokens_per_user,
    
    -- Conversation counts
    SUM(COALESCE(token_stats.conversation_count, 0)) AS total_conversations,
    ROUND(AVG(COALESCE(token_stats.conversation_count, 0))::numeric, 2) AS avg_conversations_per_user

FROM "SubscriptionPlan" sp
INNER JOIN "UserPlan" up ON sp.id = up."planId"
INNER JOIN "Users" u ON up."userId" = u.id
LEFT JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
LEFT JOIN (
    SELECT 
        dc."userId",
        SUM(dc."totalTokens") AS total_tokens,
        COUNT(dc.id) AS conversation_count
    FROM "DiagramConversation" dc
    INNER JOIN "UserCreditBalance" ucb ON dc."userId" = ucb."userId"
        AND dc."createdAt" >= ucb."billingCycleStartDate"
        AND dc."createdAt" < ucb."billingCycleEndDate"
    GROUP BY dc."userId"
) token_stats ON u.id = token_stats."userId"

WHERE 
    -- Exclude basic plan users
    LOWER(sp.name) NOT LIKE '%basic%'
    AND LOWER(sp.name) NOT LIKE '%free%'

GROUP BY 
    sp.name, sp."productId", sp.price

ORDER BY 
    total_cost_usd DESC;


-- ----------------------------------------------------------------------------
-- Query 6: Users Approaching Credit Limits
-- ----------------------------------------------------------------------------
-- Identifies paid users who have used >80% of their credits in current cycle
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    sp.name AS plan_name,
    
    -- Billing cycle
    ucb."billingCycleStartDate" AS cycle_start,
    ucb."billingCycleEndDate" AS cycle_end,
    DATE_PART('day', ucb."billingCycleEndDate" - NOW()) AS days_remaining,
    
    -- Credit usage
    ucb."totalCreditsLimit" AS total_credits_limit,
    ucb."totalCreditsUsed" AS total_credits_used,
    (ucb."totalCreditsLimit" - ucb."totalCreditsUsed") AS credits_remaining,
    
    -- Usage percentage
    ROUND((ucb."totalCreditsUsed" / NULLIF(ucb."totalCreditsLimit", 0) * 100)::numeric, 2) AS usage_percentage,
    
    -- Cost
    ucb."totalCostUsd" AS total_cost_usd,
    
    -- Top-up status
    ucb."topupCreditsAvailable" AS topup_available,
    
    -- Alert level
    CASE 
        WHEN (ucb."totalCreditsUsed" / NULLIF(ucb."totalCreditsLimit", 0) * 100) >= 95 THEN 'CRITICAL'
        WHEN (ucb."totalCreditsUsed" / NULLIF(ucb."totalCreditsLimit", 0) * 100) >= 90 THEN 'HIGH'
        WHEN (ucb."totalCreditsUsed" / NULLIF(ucb."totalCreditsLimit", 0) * 100) >= 80 THEN 'MEDIUM'
        ELSE 'LOW'
    END AS alert_level

FROM "Users" u
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
INNER JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"

WHERE 
    -- Exclude basic plan users
    LOWER(sp.name) NOT LIKE '%basic%'
    AND LOWER(sp.name) NOT LIKE '%free%'
    AND up.status IN ('active', 'on_trial')
    -- Only users who have used >80% of credits
    AND (ucb."totalCreditsUsed" / NULLIF(ucb."totalCreditsLimit", 0) * 100) >= 80

ORDER BY 
    usage_percentage DESC,
    days_remaining ASC;


-- ----------------------------------------------------------------------------
-- Query 7: Daily Usage Trend for Specific User
-- ----------------------------------------------------------------------------
-- Shows daily breakdown of usage for a specific user (replace USER_ID)
-- ----------------------------------------------------------------------------

SELECT 
    DATE(dc."createdAt") AS usage_date,
    u.email,
    sp.name AS plan_name,
    
    -- Daily metrics
    COUNT(dc.id) AS conversations,
    SUM(dc."inputTokens") AS input_tokens,
    SUM(dc."outputTokens") AS output_tokens,
    SUM(dc."totalTokens") AS total_tokens,
    SUM(dc."creditsUsed") AS credits_used,
    SUM(dc."costUsd") AS cost_usd,
    
    -- Model breakdown
    STRING_AGG(DISTINCT dc."modelUsed", ', ') AS models_used,
    
    -- Running total within billing cycle
    SUM(SUM(dc."creditsUsed")) OVER (
        PARTITION BY u.id, ucb."billingCycleStartDate" 
        ORDER BY DATE(dc."createdAt")
    ) AS cumulative_credits_used

FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
INNER JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
    AND dc."createdAt" >= ucb."billingCycleStartDate"
    AND dc."createdAt" < ucb."billingCycleEndDate"

WHERE 
    -- Replace with actual user ID
    u.id = 'USER_ID_HERE'
    -- Exclude basic plan
    AND LOWER(sp.name) NOT LIKE '%basic%'
    AND LOWER(sp.name) NOT LIKE '%free%'

GROUP BY 
    DATE(dc."createdAt"),
    u.id,
    u.email,
    sp.name,
    ucb."billingCycleStartDate"

ORDER BY 
    usage_date DESC;


-- ============================================================================
-- Notes:
-- ============================================================================
-- 1. Adjust plan name filters (LOWER(sp.name) NOT LIKE '%basic%') based on 
--    your actual plan naming conventions
-- 2. Replace 'USER_ID_HERE' in Query 7 with actual user ID for individual analysis
-- 3. All queries use proper indexes defined in the schema for optimal performance
-- 4. Cost calculations use Decimal types to maintain precision
-- 5. Billing cycle dates use Timestamptz for timezone awareness
-- ============================================================================
