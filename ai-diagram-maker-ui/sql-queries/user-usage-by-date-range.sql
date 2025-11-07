-- ============================================================================
-- AI Credit, Cost Usage, and Conversation Count Per User for Date Range
-- ============================================================================
-- This SQL file contains queries to analyze per-user usage metrics
-- (credit usage, cost, conversation count) for a specified date range
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Query 1: Basic Per-User Usage for Date Range
-- ----------------------------------------------------------------------------
-- Shows credit usage, cost, and conversation count for all users
-- Replace date parameters with your desired range
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    u."createdAt" AS user_created_at,
    
    -- Conversation metrics
    COUNT(dc.id) AS total_conversations,
    
    -- Token metrics
    SUM(dc."inputTokens") AS total_input_tokens,
    SUM(dc."outputTokens") AS total_output_tokens,
    SUM(dc."cachedInputTokens") AS total_cached_input_tokens,
    SUM(dc."cacheWriteInputTokens") AS total_cache_write_tokens,
    SUM(dc."totalTokens") AS total_tokens,
    
    -- Credit and cost metrics
    SUM(dc."creditsUsed") AS total_credits_used,
    SUM(dc."costUsd") AS total_cost_usd,
    
    -- Averages per conversation
    ROUND(AVG(dc."totalTokens")::numeric, 2) AS avg_tokens_per_conversation,
    ROUND(AVG(dc."creditsUsed")::numeric, 4) AS avg_credits_per_conversation,
    ROUND(AVG(dc."costUsd")::numeric, 6) AS avg_cost_per_conversation,
    
    -- Time range
    MIN(dc."createdAt") AS first_conversation_date,
    MAX(dc."createdAt") AS last_conversation_date

FROM "Users" u
INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"

WHERE 
    -- Replace with your desired date range
    dc."createdAt" >= '2024-11-01'::timestamptz  -- Start date (inclusive)
    AND dc."createdAt" < '2024-11-08'::timestamptz  -- End date (exclusive)

GROUP BY u.id, u.email, u."fullName", u."createdAt"

ORDER BY total_cost_usd DESC;


-- ----------------------------------------------------------------------------
-- Query 2: Per-User Usage with Plan Information
-- ----------------------------------------------------------------------------
-- Includes subscription plan details and status
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    
    -- Plan information
    sp.name AS plan_name,
    sp.price AS plan_price,
    up.status AS subscription_status,
    CASE 
        WHEN up.id IS NOT NULL THEN 'Paid'
        ELSE 'Basic'
    END AS user_type,
    
    -- Conversation metrics
    COUNT(dc.id) AS total_conversations,
    
    -- Token metrics
    SUM(dc."inputTokens") AS total_input_tokens,
    SUM(dc."outputTokens") AS total_output_tokens,
    SUM(dc."totalTokens") AS total_tokens,
    
    -- Credit and cost metrics
    SUM(dc."creditsUsed") AS total_credits_used,
    SUM(dc."costUsd") AS total_cost_usd,
    
    -- Averages
    ROUND(AVG(dc."totalTokens")::numeric, 2) AS avg_tokens_per_conversation,
    ROUND(AVG(dc."creditsUsed")::numeric, 4) AS avg_credits_per_conversation,
    
    -- Models used
    STRING_AGG(DISTINCT dc."modelUsed", ', ') AS models_used,
    
    -- Time range
    MIN(dc."createdAt") AS first_conversation_date,
    MAX(dc."createdAt") AS last_conversation_date

FROM "Users" u
INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id

WHERE 
    -- Replace with your desired date range
    dc."createdAt" >= '2024-11-01'::timestamptz  -- Start date (inclusive)
    AND dc."createdAt" < '2024-11-08'::timestamptz  -- End date (exclusive)

GROUP BY 
    u.id, u.email, u."fullName", sp.name, sp.price, up.status, up.id

ORDER BY total_cost_usd DESC;


-- ----------------------------------------------------------------------------
-- Query 3: Per-User Usage with Daily Breakdown
-- ----------------------------------------------------------------------------
-- Shows day-by-day usage for each user within the date range
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    DATE(dc."createdAt") AS usage_date,
    
    -- Daily metrics
    COUNT(dc.id) AS conversations,
    SUM(dc."inputTokens") AS input_tokens,
    SUM(dc."outputTokens") AS output_tokens,
    SUM(dc."totalTokens") AS total_tokens,
    SUM(dc."creditsUsed") AS credits_used,
    SUM(dc."costUsd") AS cost_usd,
    
    -- Models used on this day
    STRING_AGG(DISTINCT dc."modelUsed", ', ') AS models_used,
    
    -- Running totals for the user
    SUM(SUM(dc."totalTokens")) OVER (
        PARTITION BY u.id 
        ORDER BY DATE(dc."createdAt")
    ) AS cumulative_tokens,
    SUM(SUM(dc."creditsUsed")) OVER (
        PARTITION BY u.id 
        ORDER BY DATE(dc."createdAt")
    ) AS cumulative_credits,
    SUM(SUM(dc."costUsd")) OVER (
        PARTITION BY u.id 
        ORDER BY DATE(dc."createdAt")
    ) AS cumulative_cost_usd

FROM "Users" u
INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"

WHERE 
    -- Replace with your desired date range
    dc."createdAt" >= '2024-11-01'::timestamptz  -- Start date (inclusive)
    AND dc."createdAt" < '2024-11-08'::timestamptz  -- End date (exclusive)

GROUP BY 
    u.id, u.email, DATE(dc."createdAt")

ORDER BY 
    u.email, usage_date DESC;


-- ----------------------------------------------------------------------------
-- Query 4: Per-User Usage by Model
-- ----------------------------------------------------------------------------
-- Breaks down usage by AI model for each user
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    dc."modelUsed" AS model,
    dc."conversationType" AS conversation_type,
    
    -- Metrics by model
    COUNT(dc.id) AS conversations,
    SUM(dc."inputTokens") AS input_tokens,
    SUM(dc."outputTokens") AS output_tokens,
    SUM(dc."cachedInputTokens") AS cached_input_tokens,
    SUM(dc."cacheWriteInputTokens") AS cache_write_tokens,
    SUM(dc."totalTokens") AS total_tokens,
    SUM(dc."creditsUsed") AS credits_used,
    SUM(dc."costUsd") AS cost_usd,
    
    -- Averages
    ROUND(AVG(dc."totalTokens")::numeric, 2) AS avg_tokens,
    ROUND(AVG(dc."creditsUsed")::numeric, 4) AS avg_credits,
    ROUND(AVG(dc."costUsd")::numeric, 6) AS avg_cost,
    ROUND(AVG(dc."processingTime")::numeric, 2) AS avg_processing_time_ms

FROM "Users" u
INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"

WHERE 
    -- Replace with your desired date range
    dc."createdAt" >= '2024-11-01'::timestamptz  -- Start date (inclusive)
    AND dc."createdAt" < '2024-11-08'::timestamptz  -- End date (exclusive)

GROUP BY 
    u.id, u.email, u."fullName", dc."modelUsed", dc."conversationType"

ORDER BY 
    u.email, cost_usd DESC;


-- ----------------------------------------------------------------------------
-- Query 5: Per-User Usage with Error Analysis
-- ----------------------------------------------------------------------------
-- Includes error tracking and success rate metrics
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    
    -- Conversation counts
    COUNT(dc.id) AS total_conversations,
    SUM(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 ELSE 0 END) AS failed_conversations,
    SUM(CASE WHEN dc."errorMessage" IS NULL THEN 1 ELSE 0 END) AS successful_conversations,
    
    -- Success rate
    ROUND(
        (SUM(CASE WHEN dc."errorMessage" IS NULL THEN 1 ELSE 0 END)::numeric / 
         NULLIF(COUNT(dc.id)::numeric, 0) * 100), 
        2
    ) AS success_rate_percentage,
    
    -- Token metrics (only for successful conversations)
    SUM(CASE WHEN dc."errorMessage" IS NULL THEN dc."totalTokens" ELSE 0 END) AS total_tokens,
    
    -- Credit and cost metrics
    SUM(dc."creditsUsed") AS total_credits_used,
    SUM(dc."costUsd") AS total_cost_usd,
    
    -- Averages (successful only)
    ROUND(
        AVG(CASE WHEN dc."errorMessage" IS NULL THEN dc."totalTokens" ELSE NULL END)::numeric, 
        2
    ) AS avg_tokens_per_success,
    ROUND(
        AVG(CASE WHEN dc."errorMessage" IS NULL THEN dc."creditsUsed" ELSE NULL END)::numeric, 
        4
    ) AS avg_credits_per_success,
    
    -- Time range
    MIN(dc."createdAt") AS first_conversation_date,
    MAX(dc."createdAt") AS last_conversation_date

FROM "Users" u
INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"

WHERE 
    -- Replace with your desired date range
    dc."createdAt" >= '2024-11-01'::timestamptz  -- Start date (inclusive)
    AND dc."createdAt" < '2024-11-08'::timestamptz  -- End date (exclusive)

GROUP BY u.id, u.email, u."fullName"

ORDER BY total_cost_usd DESC;


-- ----------------------------------------------------------------------------
-- Query 6: High-Usage Users (Top Spenders)
-- ----------------------------------------------------------------------------
-- Identifies users with highest credit/cost usage in the date range
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    sp.name AS plan_name,
    
    -- Usage metrics
    COUNT(dc.id) AS total_conversations,
    SUM(dc."totalTokens") AS total_tokens,
    SUM(dc."creditsUsed") AS total_credits_used,
    SUM(dc."costUsd") AS total_cost_usd,
    
    -- Cost per conversation
    ROUND((SUM(dc."costUsd") / NULLIF(COUNT(dc.id), 0))::numeric, 6) AS avg_cost_per_conversation,
    
    -- Percentage of date range active
    ROUND(
        (DATE_PART('day', MAX(dc."createdAt") - MIN(dc."createdAt")) / 
         NULLIF(DATE_PART('day', '2024-11-08'::timestamptz - '2024-11-01'::timestamptz), 0) * 100)::numeric,
        2
    ) AS active_days_percentage,
    
    -- Activity dates
    MIN(dc."createdAt") AS first_activity,
    MAX(dc."createdAt") AS last_activity,
    
    -- User type
    CASE 
        WHEN up.id IS NOT NULL THEN 'Paid'
        ELSE 'Basic'
    END AS user_type

FROM "Users" u
INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id

WHERE 
    -- Replace with your desired date range
    dc."createdAt" >= '2024-11-01'::timestamptz  -- Start date (inclusive)
    AND dc."createdAt" < '2024-11-08'::timestamptz  -- End date (exclusive)

GROUP BY 
    u.id, u.email, u."fullName", sp.name, up.id

HAVING 
    -- Filter for high usage (adjust threshold as needed)
    SUM(dc."creditsUsed") > 0.1  -- Users who used more than 0.1 credits

ORDER BY total_cost_usd DESC
LIMIT 100;


-- ----------------------------------------------------------------------------
-- Query 7: Specific User Detail Report
-- ----------------------------------------------------------------------------
-- Comprehensive report for a single user (replace USER_ID)
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    u."createdAt" AS user_created_at,
    
    -- Plan details
    sp.name AS plan_name,
    sp.price AS plan_price,
    up.status AS subscription_status,
    
    -- Credit balance info (current cycle)
    ucb."billingCycleStartDate" AS current_cycle_start,
    ucb."billingCycleEndDate" AS current_cycle_end,
    ucb."totalCreditsLimit" AS total_credits_limit,
    ucb."totalCreditsUsed" AS cycle_credits_used,
    ucb."totalCostUsd" AS cycle_cost_usd,
    
    -- Usage in specified date range
    COUNT(dc.id) AS conversations_in_range,
    SUM(dc."totalTokens") AS tokens_in_range,
    SUM(dc."creditsUsed") AS credits_used_in_range,
    SUM(dc."costUsd") AS cost_usd_in_range,
    
    -- Breakdown by model
    STRING_AGG(
        DISTINCT dc."modelUsed" || ' (' || 
        COUNT(dc.id) OVER (PARTITION BY dc."modelUsed") || ')', 
        ', '
    ) AS models_breakdown,
    
    -- Time range
    MIN(dc."createdAt") AS first_conversation_in_range,
    MAX(dc."createdAt") AS last_conversation_in_range

FROM "Users" u
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
LEFT JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
LEFT JOIN "DiagramConversation" dc ON u.id = dc."userId"
    AND dc."createdAt" >= '2024-11-01'::timestamptz
    AND dc."createdAt" < '2024-11-08'::timestamptz

WHERE 
    u.id = 'USER_ID_HERE'  -- Replace with actual user ID

GROUP BY 
    u.id, u.email, u."fullName", u."createdAt",
    sp.name, sp.price, up.status,
    ucb."billingCycleStartDate", ucb."billingCycleEndDate",
    ucb."totalCreditsLimit", ucb."totalCreditsUsed", ucb."totalCostUsd";


-- ----------------------------------------------------------------------------
-- Query 8: Summary Statistics for Date Range
-- ----------------------------------------------------------------------------
-- Provides overview statistics across all users for the date range
-- ----------------------------------------------------------------------------

WITH user_stats AS (
    SELECT 
        u.id AS user_id,
        COUNT(dc.id) AS conversations,
        SUM(dc."creditsUsed") AS credits_used,
        SUM(dc."costUsd") AS cost_usd,
        SUM(dc."totalTokens") AS total_tokens
    FROM "Users" u
    INNER JOIN "DiagramConversation" dc ON u.id = dc."userId"
    WHERE 
        dc."createdAt" >= '2024-11-01'::timestamptz
        AND dc."createdAt" < '2024-11-08'::timestamptz
    GROUP BY u.id
)
SELECT 
    -- Overall totals
    COUNT(DISTINCT user_id) AS total_active_users,
    SUM(conversations) AS total_conversations,
    SUM(total_tokens) AS total_tokens,
    SUM(credits_used) AS total_credits,
    SUM(cost_usd) AS total_cost_usd,
    
    -- Averages per user
    ROUND(AVG(conversations)::numeric, 2) AS avg_conversations_per_user,
    ROUND(AVG(total_tokens)::numeric, 2) AS avg_tokens_per_user,
    ROUND(AVG(credits_used)::numeric, 4) AS avg_credits_per_user,
    ROUND(AVG(cost_usd)::numeric, 6) AS avg_cost_per_user,
    
    -- Medians
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY conversations) AS median_conversations,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY credits_used) AS median_credits,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY cost_usd) AS median_cost,
    
    -- Top users
    MAX(conversations) AS max_conversations_by_user,
    MAX(credits_used) AS max_credits_by_user,
    MAX(cost_usd) AS max_cost_by_user

FROM user_stats;


-- ============================================================================
-- Usage Instructions:
-- ============================================================================
-- 1. Replace date range in WHERE clauses:
--    - Start date: '2024-11-01'::timestamptz
--    - End date: '2024-11-08'::timestamptz (exclusive)
--
-- 2. For Query 7 (specific user), replace 'USER_ID_HERE' with actual user ID
--
-- 3. Adjust HAVING clause thresholds in Query 6 based on your needs
--
-- 4. All timestamps use timestamptz for timezone awareness
--
-- 5. Results are ordered by total_cost_usd DESC for easy identification
--    of high-usage users
--
-- 6. Use Query 8 for a quick summary before diving into per-user details
-- ============================================================================

