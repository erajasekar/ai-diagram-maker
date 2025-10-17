-- ============================================================================
-- DAILY ACTIVE USERS (DAU) ANALYSIS QUERIES
-- ============================================================================
-- These queries analyze user activity based on DiagramConversation table
-- which tracks all user interactions with the AI diagram maker.
-- An "active user" is defined as someone who created at least one conversation.
-- ============================================================================

-- ============================================================================
-- QUERY 1: Daily Active Users Grouped by User
-- ============================================================================
-- Shows each user's activity with their total conversations per day
-- Useful for: Understanding individual user engagement patterns
-- ============================================================================

SELECT 
    dc."userId",
    u.email,
    u.username,
    u."fullName",
    DATE(dc."createdAt") as activity_date,
    COUNT(dc.id) as conversations_count,
    SUM(dc."creditsUsed") as total_credits_used,
    SUM(dc."costUsd") as total_cost_usd,
    SUM(dc."inputTokens") as total_input_tokens,
    SUM(dc."outputTokens") as total_output_tokens,
    COUNT(DISTINCT dc."diagramId") as unique_diagrams_worked_on,
    COUNT(DISTINCT dc."workspaceId") as unique_workspaces_used,
    ARRAY_AGG(DISTINCT dc."modelUsed") as models_used,
    MIN(dc."createdAt") as first_activity_time,
    MAX(dc."createdAt") as last_activity_time,
    COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END) as error_count
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
WHERE dc."createdAt" >= CURRENT_DATE - INTERVAL '30 days'  -- Last 30 days
  AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja
GROUP BY 
    dc."userId",
    u.email,
    u.username,
    u."fullName",
    DATE(dc."createdAt")
ORDER BY 
    activity_date DESC,
    conversations_count DESC;


-- ============================================================================
-- QUERY 1B: Daily Active Users Grouped by User (PAID PLANS ONLY)
-- ============================================================================
-- Shows each user's activity with their total conversations per day
-- Filters for paid plan users only (excludes Basic and Beta plans)
-- Useful for: Understanding paid user engagement patterns
-- ============================================================================

SELECT 
    dc."userId",
    u.email,
    u.username,
    u."fullName",
    sp.name as plan_name,
    up.status as subscription_status,
    DATE(dc."createdAt") as activity_date,
    COUNT(dc.id) as conversations_count,
    SUM(dc."creditsUsed") as total_credits_used,
    SUM(dc."costUsd") as total_cost_usd,
    SUM(dc."inputTokens") as total_input_tokens,
    SUM(dc."outputTokens") as total_output_tokens,
    COUNT(DISTINCT dc."diagramId") as unique_diagrams_worked_on,
    COUNT(DISTINCT dc."workspaceId") as unique_workspaces_used,
    ARRAY_AGG(DISTINCT dc."modelUsed") as models_used,
    MIN(dc."createdAt") as first_activity_time,
    MAX(dc."createdAt") as last_activity_time,
    COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END) as error_count
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
INNER JOIN "UserPlan" up ON u.id = up."userId"
INNER JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
WHERE dc."createdAt" >= CURRENT_DATE - INTERVAL '30 days'  -- Last 30 days
  AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja
  AND sp.name NOT LIKE 'Basic%'  -- Exclude Basic plans
  AND sp.name NOT LIKE 'Beta%'   -- Exclude Beta plans
GROUP BY 
    dc."userId",
    u.email,
    u.username,
    u."fullName",
    sp.name,
    up.status,
    DATE(dc."createdAt")
ORDER BY 
    activity_date DESC,
    conversations_count DESC;


-- ============================================================================
-- QUERY 2: Daily Active Users Grouped by Date
-- ============================================================================
-- Shows aggregate metrics per day across all users
-- Useful for: Tracking overall platform growth and engagement trends
-- ============================================================================

SELECT 
    DATE(dc."createdAt") as activity_date,
    COUNT(DISTINCT dc."userId") as daily_active_users,
    COUNT(dc.id) as total_conversations,
    ROUND(COUNT(dc.id)::numeric / COUNT(DISTINCT dc."userId"), 2) as avg_conversations_per_user,
    SUM(dc."creditsUsed") as total_credits_used,
    SUM(dc."costUsd") as total_cost_usd,
    ROUND(AVG(dc."creditsUsed"), 4) as avg_credits_per_conversation,
    SUM(dc."inputTokens") as total_input_tokens,
    SUM(dc."outputTokens") as total_output_tokens,
    COUNT(DISTINCT dc."diagramId") as unique_diagrams_created,
    COUNT(DISTINCT dc."workspaceId") as unique_workspaces_used,
    COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END) as total_errors,
    ROUND(
        COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END)::numeric / 
        COUNT(dc.id)::numeric * 100, 
        2
    ) as error_rate_percentage
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
WHERE dc."createdAt" >= CURRENT_DATE - INTERVAL '30 days'  -- Last 30 days
  AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja
GROUP BY DATE(dc."createdAt")
ORDER BY activity_date DESC;


-- ============================================================================
-- BONUS QUERY 3: User Retention Analysis
-- ============================================================================
-- Shows new vs returning users per day
-- Useful for: Understanding user retention and growth
-- ============================================================================

WITH user_first_activity AS (
    SELECT 
        "userId",
        DATE(MIN("createdAt")) as first_activity_date
    FROM "DiagramConversation"
    GROUP BY "userId"
)
SELECT 
    DATE(dc."createdAt") as activity_date,
    COUNT(DISTINCT dc."userId") as total_active_users,
    COUNT(DISTINCT CASE 
        WHEN ufa.first_activity_date = DATE(dc."createdAt") THEN dc."userId" 
    END) as new_users,
    COUNT(DISTINCT CASE 
        WHEN ufa.first_activity_date < DATE(dc."createdAt") THEN dc."userId" 
    END) as returning_users,
    ROUND(
        COUNT(DISTINCT CASE WHEN ufa.first_activity_date < DATE(dc."createdAt") THEN dc."userId" END)::numeric /
        NULLIF(COUNT(DISTINCT dc."userId"), 0) * 100,
        2
    ) as retention_rate_percentage
FROM "DiagramConversation" dc
INNER JOIN user_first_activity ufa ON dc."userId" = ufa."userId"
INNER JOIN "Users" u ON dc."userId" = u.id
WHERE dc."createdAt" >= CURRENT_DATE - INTERVAL '30 days'
  AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja
GROUP BY DATE(dc."createdAt")
ORDER BY activity_date DESC;


-- ============================================================================
-- BONUS QUERY 4: Credit Balance Impact on Activity
-- ============================================================================
-- Correlates user activity with credit balance status
-- Useful for: Understanding how credit limits affect usage
-- ============================================================================

SELECT 
    DATE(dc."createdAt") as activity_date,
    COUNT(DISTINCT dc."userId") as total_active_users,
    COUNT(DISTINCT CASE 
        WHEN ucb."totalCreditsUsed" >= ucb."totalCreditsLimit" * 0.9 THEN dc."userId"
    END) as users_near_limit,
    COUNT(DISTINCT CASE 
        WHEN ucb."totalCreditsUsed" >= ucb."totalCreditsLimit" THEN dc."userId"
    END) as users_at_limit,
    COUNT(DISTINCT CASE 
        WHEN ucb."topupCreditsAvailable" > 0 THEN dc."userId"
    END) as users_with_topup_credits,
    ROUND(AVG(ucb."totalCreditsUsed" / NULLIF(ucb."totalCreditsLimit", 0) * 100), 2) as avg_credit_usage_percentage
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
LEFT JOIN "UserCreditBalance" ucb ON dc."userId" = ucb."userId"
WHERE dc."createdAt" >= CURRENT_DATE - INTERVAL '30 days'
  AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja
GROUP BY DATE(dc."createdAt")
ORDER BY activity_date DESC;


-- ============================================================================
-- BONUS QUERY 5: Weekly Active Users (WAU) Summary
-- ============================================================================
-- Shows weekly trends for a broader view
-- Useful for: Weekly reporting and trend analysis
-- ============================================================================

SELECT 
    DATE_TRUNC('week', dc."createdAt")::date as week_start_date,
    COUNT(DISTINCT dc."userId") as weekly_active_users,
    COUNT(dc.id) as total_conversations,
    ROUND(COUNT(dc.id)::numeric / COUNT(DISTINCT dc."userId"), 2) as avg_conversations_per_user,
    SUM(dc."creditsUsed") as total_credits_used,
    SUM(dc."costUsd") as total_cost_usd,
    COUNT(DISTINCT dc."diagramId") as unique_diagrams,
    COUNT(DISTINCT dc."workspaceId") as unique_workspaces
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
WHERE dc."createdAt" >= CURRENT_DATE - INTERVAL '90 days'  -- Last 90 days
  AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja
GROUP BY DATE_TRUNC('week', dc."createdAt")
ORDER BY week_start_date DESC;
