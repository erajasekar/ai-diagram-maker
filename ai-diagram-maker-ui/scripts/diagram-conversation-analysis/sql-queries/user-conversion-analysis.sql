-- =====================================================
-- USER CONVERSION ANALYSIS QUERY
-- =====================================================
-- Purpose: Analyze user behavior to understand why free users aren't converting to paid
-- Focus: User sentiment, pain points, frustrations, feature gaps
-- Output: Minimal data needed for conversion rate optimization
--
-- Excludes: Users with "Raja" in fullName (internal testing)
-- Excludes: Landing-page free-tools user (diagrams not saved; skews analysis)
--   user id: 621da224-e4f9-4b6a-a759-51cafd3a818c
-- =====================================================

-- Main Query: Comprehensive User Conversation Analysis
-- This query joins conversation data with user subscription status and credit balance
-- to identify behavioral patterns that correlate with conversion

SELECT 
    -- User identification & segmentation
    u.id AS user_id,
    u.email AS user_email,
    u."createdAt" AS user_signup_date,
    
    -- User subscription status (FREE vs PAID)
    CASE 
        WHEN up.id IS NULL THEN 'FREE'
        ELSE 'PAID'
    END AS user_type,
    up."lemonPlanName" AS plan_name,
    up.status AS subscription_status,
    up."createdAt" AS subscription_start_date,
    
    -- Onboarding context
    uo.role AS user_role,
    uo.source AS user_source,
    uo.goal AS user_goal,
    uo."isComplete" AS onboarding_complete,
    
    -- Credit status (critical for understanding conversion blockers)
    ucb."planCreditsLimit" AS credits_limit,
    ucb."planCreditsUsed" AS credits_used,
    ROUND((ucb."planCreditsUsed" / NULLIF(ucb."planCreditsLimit", 0) * 100)::numeric, 2) AS credits_usage_percent,
    ucb."totalCreditsLimit" - ucb."totalCreditsUsed" AS credits_remaining,
    CASE 
        WHEN ucb."totalCreditsUsed" >= ucb."totalCreditsLimit" * 0.9 THEN 'NEAR_LIMIT'
        WHEN ucb."totalCreditsUsed" >= ucb."totalCreditsLimit" THEN 'EXCEEDED'
        ELSE 'OK'
    END AS credit_status,
    
    -- Conversation details
    dc.id AS conversation_id,
    dc."createdAt" AS conversation_date,
    dc.prompt AS user_prompt,
    dc."llmResponse" AS llm_response,
    dc."conversationType" AS conversation_type,
    
    -- Performance & quality indicators
    dc."processingTime" AS processing_time_ms,
    dc."errorMessage" AS error_message,
    CASE 
        WHEN dc."errorMessage" IS NOT NULL THEN 'ERROR'
        WHEN dc."llmResponse" IS NULL THEN 'NO_RESPONSE'
        WHEN dc."processingTime" > 10000 THEN 'SLOW'
        ELSE 'SUCCESS'
    END AS conversation_outcome,
    
    -- Token & cost data (for value perception analysis)
    dc."inputTokens",
    dc."outputTokens",
    dc."cachedInputTokens",
    dc."totalTokens",
    dc."creditsUsed",
    dc."costUsd",
    dc."modelUsed",
    
    -- Workspace & diagram context
    w.name AS workspace_name,
    d.title AS diagram_title,
    
    -- User engagement metrics (calculated at query time)
    COUNT(*) OVER (PARTITION BY u.id) AS total_conversations,
    ROW_NUMBER() OVER (PARTITION BY u.id ORDER BY dc."createdAt") AS conversation_sequence_num,
    EXTRACT(EPOCH FROM (dc."createdAt" - u."createdAt")) / 86400 AS days_since_signup,
    
    -- Error pattern detection
    COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END) 
        OVER (PARTITION BY u.id) AS total_errors,
    COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END) 
        OVER (PARTITION BY u.id ORDER BY dc."createdAt" 
              ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS errors_so_far,
    
    -- Attribution data (helps segment by acquisition channel)
    ut."utmSource" AS utm_source,
    ut."utmMedium" AS utm_medium,
    ut."utmCampaign" AS utm_campaign,
    ut."affiliateCode" AS affiliate_code,
    ut."landingPage" AS landing_page

FROM "DiagramConversation" dc

-- Join user data
INNER JOIN "Users" u ON dc."userId" = u.id

-- Left join to identify FREE vs PAID users
LEFT JOIN "UserPlan" up ON u.id = up."userId"

-- Join credit balance to understand credit pressure
LEFT JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"

-- Join onboarding data for user intent
LEFT JOIN "UserOnboarding" uo ON u.id = uo."userId"

-- Join workspace and diagram for context
LEFT JOIN "Workspace" w ON dc."workspaceId" = w.id
LEFT JOIN "Diagram" d ON dc."diagramId" = d.id

-- Join attribution tracking
LEFT JOIN "UserTracking" ut ON u.id = ut."userId"

-- Exclude internal testing users and landing-page free-tools traffic
WHERE (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
    AND dc."userId" <> '621da224-e4f9-4b6a-a759-51cafd3a818c'

-- Order by user and conversation sequence for analysis
ORDER BY 
    u.id,
    dc."createdAt" ASC;


-- =====================================================
-- SUPPLEMENTARY QUERIES FOR DEEPER ANALYSIS
-- =====================================================

-- Query 2: Free User Summary (Aggregated View)
-- Shows patterns for each free user - good for identifying common drop-off points
-- =====================================================
/*
SELECT 
    u.id AS user_id,
    u.email,
    u."createdAt" AS signup_date,
    
    -- Activity metrics
    COUNT(dc.id) AS total_conversations,
    COUNT(DISTINCT dc."diagramId") AS unique_diagrams,
    COUNT(DISTINCT dc."workspaceId") AS unique_workspaces,
    MIN(dc."createdAt") AS first_conversation,
    MAX(dc."createdAt") AS last_conversation,
    EXTRACT(EPOCH FROM (MAX(dc."createdAt") - MIN(dc."createdAt"))) / 86400 AS days_active,
    
    -- Error & quality metrics
    COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END) AS error_count,
    ROUND(AVG(dc."processingTime")::numeric, 0) AS avg_processing_time_ms,
    COUNT(CASE WHEN dc."processingTime" > 10000 THEN 1 END) AS slow_response_count,
    
    -- Credit usage patterns
    SUM(dc."creditsUsed") AS total_credits_used,
    ucb."planCreditsLimit" AS credit_limit,
    ucb."totalCreditsUsed" AS current_credits_used,
    ucb."totalCreditsLimit" - ucb."totalCreditsUsed" AS credits_remaining,
    CASE 
        WHEN ucb."totalCreditsUsed" >= ucb."totalCreditsLimit" THEN TRUE
        ELSE FALSE
    END AS hit_credit_limit,
    
    -- Engagement patterns
    CASE 
        WHEN COUNT(dc.id) = 1 THEN 'ONE_TIME_USER'
        WHEN COUNT(dc.id) BETWEEN 2 AND 5 THEN 'LOW_ENGAGEMENT'
        WHEN COUNT(dc.id) BETWEEN 6 AND 20 THEN 'MEDIUM_ENGAGEMENT'
        ELSE 'HIGH_ENGAGEMENT'
    END AS engagement_level,
    
    -- Drop-off analysis
    EXTRACT(EPOCH FROM (NOW() - MAX(dc."createdAt"))) / 86400 AS days_since_last_activity,
    CASE 
        WHEN MAX(dc."createdAt") > NOW() - INTERVAL '7 days' THEN 'ACTIVE'
        WHEN MAX(dc."createdAt") > NOW() - INTERVAL '30 days' THEN 'DORMANT'
        ELSE 'CHURNED'
    END AS user_status,
    
    -- Onboarding
    uo.role AS user_role,
    uo.goal AS user_goal,
    uo."isComplete" AS onboarding_complete

FROM "Users" u
LEFT JOIN "DiagramConversation" dc ON u.id = dc."userId"
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
LEFT JOIN "UserOnboarding" uo ON u.id = uo."userId"

WHERE 
    -- Only free users
    up.id IS NULL
    -- Exclude internal testing and landing-page free-tools user
    AND (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
    AND u.id <> '621da224-e4f9-4b6a-a759-51cafd3a818c'
    -- Users who have at least tried the product
    AND dc.id IS NOT NULL

GROUP BY 
    u.id, u.email, u."createdAt", ucb."planCreditsLimit", 
    ucb."totalCreditsUsed", ucb."totalCreditsLimit",
    uo.role, uo.goal, uo."isComplete"

ORDER BY total_conversations DESC, signup_date DESC;
*/

-- =====================================================
-- Query 3: Error Pattern Analysis
-- Identifies most common errors and their impact on conversion
-- =====================================================
/*
SELECT 
    dc."errorMessage",
    COUNT(*) AS error_count,
    COUNT(DISTINCT dc."userId") AS affected_users,
    COUNT(DISTINCT CASE WHEN up.id IS NULL THEN dc."userId" END) AS affected_free_users,
    COUNT(DISTINCT CASE WHEN up.id IS NOT NULL THEN dc."userId" END) AS affected_paid_users,
    ROUND(AVG(dc."processingTime")::numeric, 0) AS avg_processing_time_ms,
    MIN(dc."createdAt") AS first_occurrence,
    MAX(dc."createdAt") AS last_occurrence

FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
LEFT JOIN "UserPlan" up ON u.id = up."userId"

WHERE 
    dc."errorMessage" IS NOT NULL
    AND (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
    AND dc."userId" <> '621da224-e4f9-4b6a-a759-51cafd3a818c'

GROUP BY dc."errorMessage"
ORDER BY error_count DESC
LIMIT 50;
*/

-- =====================================================
-- Query 4: Feature Request Detection
-- Extract prompts that might indicate missing features
-- Look for patterns like "can you", "I want to", "how do I", etc.
-- =====================================================
/*
SELECT 
    u.id AS user_id,
    u.email,
    CASE WHEN up.id IS NULL THEN 'FREE' ELSE 'PAID' END AS user_type,
    dc.prompt AS user_prompt,
    dc."llmResponse" AS llm_response,
    dc."errorMessage",
    dc."createdAt",
    
    -- Pattern matching for feature requests
    CASE 
        WHEN dc.prompt ILIKE '%can you%' OR dc.prompt ILIKE '%can i%' THEN 'CAPABILITY_QUESTION'
        WHEN dc.prompt ILIKE '%how do i%' OR dc.prompt ILIKE '%how to%' THEN 'HOW_TO_QUESTION'
        WHEN dc.prompt ILIKE '%i want%' OR dc.prompt ILIKE '%i need%' THEN 'EXPLICIT_NEED'
        WHEN dc.prompt ILIKE '%support%' OR dc.prompt ILIKE '%able to%' THEN 'SUPPORT_QUESTION'
        WHEN dc.prompt ILIKE '%export%' OR dc.prompt ILIKE '%download%' OR dc.prompt ILIKE '%save%' THEN 'EXPORT_REQUEST'
        WHEN dc.prompt ILIKE '%import%' OR dc.prompt ILIKE '%upload%' THEN 'IMPORT_REQUEST'
        WHEN dc.prompt ILIKE '%share%' OR dc.prompt ILIKE '%collaborate%' THEN 'COLLABORATION_REQUEST'
        WHEN dc.prompt ILIKE '%style%' OR dc.prompt ILIKE '%color%' OR dc.prompt ILIKE '%theme%' THEN 'STYLING_REQUEST'
        ELSE 'OTHER'
    END AS request_type

FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
LEFT JOIN "UserPlan" up ON u.id = up."userId"

WHERE 
    (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
    AND dc."userId" <> '621da224-e4f9-4b6a-a759-51cafd3a818c'
    AND (
        dc.prompt ILIKE '%can you%' 
        OR dc.prompt ILIKE '%can i%'
        OR dc.prompt ILIKE '%how do i%'
        OR dc.prompt ILIKE '%how to%'
        OR dc.prompt ILIKE '%i want%'
        OR dc.prompt ILIKE '%i need%'
        OR dc.prompt ILIKE '%support%'
        OR dc.prompt ILIKE '%able to%'
        OR dc.prompt ILIKE '%export%'
        OR dc.prompt ILIKE '%download%'
        OR dc.prompt ILIKE '%import%'
        OR dc.prompt ILIKE '%share%'
        OR dc.prompt ILIKE '%style%'
        OR dc.prompt ILIKE '%color%'
    )

ORDER BY dc."createdAt" DESC;
*/

-- =====================================================
-- Query 5: Conversion Cohort Comparison
-- Compare behavior of users who converted vs didn't convert
-- =====================================================
/*
WITH user_metrics AS (
    SELECT 
        u.id,
        CASE WHEN up.id IS NULL THEN 'FREE' ELSE 'PAID' END AS user_type,
        COUNT(dc.id) AS total_conversations,
        COUNT(DISTINCT dc."diagramId") AS unique_diagrams,
        COUNT(CASE WHEN dc."errorMessage" IS NOT NULL THEN 1 END) AS error_count,
        AVG(dc."processingTime") AS avg_processing_time,
        SUM(dc."creditsUsed") AS total_credits_used,
        MIN(dc."createdAt") AS first_conversation,
        MAX(dc."createdAt") AS last_conversation,
        EXTRACT(EPOCH FROM (MAX(dc."createdAt") - MIN(dc."createdAt"))) / 86400 AS days_active
    FROM "Users" u
    LEFT JOIN "DiagramConversation" dc ON u.id = dc."userId"
    LEFT JOIN "UserPlan" up ON u.id = up."userId"
    WHERE (u."fullName" IS NULL OR u."fullName" NOT ILIKE '%Raja%')
        AND u.id <> '621da224-e4f9-4b6a-a759-51cafd3a818c'
        AND dc.id IS NOT NULL
    GROUP BY u.id, up.id
)

SELECT 
    user_type,
    COUNT(*) AS user_count,
    ROUND(AVG(total_conversations)::numeric, 2) AS avg_conversations,
    ROUND(AVG(unique_diagrams)::numeric, 2) AS avg_diagrams,
    ROUND(AVG(error_count)::numeric, 2) AS avg_errors,
    ROUND(AVG(avg_processing_time)::numeric, 0) AS avg_processing_time_ms,
    ROUND(AVG(total_credits_used)::numeric, 2) AS avg_credits_used,
    ROUND(AVG(days_active)::numeric, 2) AS avg_days_active,
    
    -- Percentiles for deeper insight
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY total_conversations) AS median_conversations,
    PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY error_count) AS median_errors

FROM user_metrics
GROUP BY user_type
ORDER BY user_type;
*/
