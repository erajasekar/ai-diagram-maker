-- =============================================================================
-- Diagram Conversations Statistics by Conversation Type
-- =============================================================================
-- Purpose: Analyze diagram conversations grouped by conversationType
-- Author: Generated for project analysis
-- Date: 2025-12-04
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Query 1: Basic Count by Conversation Type
-- -----------------------------------------------------------------------------
-- Simple count of conversations by type
SELECT 
    COALESCE("conversationType", 'null') as conversation_type,
    COUNT(*) as total_conversations,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage_of_total
FROM "DiagramConversation"
GROUP BY "conversationType"
ORDER BY total_conversations DESC;


-- -----------------------------------------------------------------------------
-- Query 2: Comprehensive Statistics by Conversation Type
-- -----------------------------------------------------------------------------
-- Detailed stats including tokens, credits, cost, and processing time
SELECT 
    COALESCE("conversationType", 'null') as conversation_type,
    COUNT(*) as total_conversations,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage_of_total,
    
    -- Token statistics
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("cachedInputTokens") as total_cached_input_tokens,
    SUM("cacheWriteInputTokens") as total_cache_write_tokens,
    SUM("totalTokens") as total_tokens,
    ROUND(AVG("inputTokens"), 0) as avg_input_tokens,
    ROUND(AVG("outputTokens"), 0) as avg_output_tokens,
    ROUND(AVG("totalTokens"), 0) as avg_total_tokens,
    
    -- Credit and cost statistics
    SUM("creditsUsed") as total_credits_used,
    ROUND(AVG("creditsUsed")::numeric, 4) as avg_credits_per_conversation,
    SUM("costUsd") as total_cost_usd,
    ROUND(AVG("costUsd")::numeric, 6) as avg_cost_usd_per_conversation,
    
    -- Performance statistics
    ROUND(AVG("processingTime"), 0) as avg_processing_time_ms,
    MIN("processingTime") as min_processing_time_ms,
    MAX("processingTime") as max_processing_time_ms,
    
    -- Error statistics
    COUNT(*) FILTER (WHERE "errorMessage" IS NOT NULL) as conversations_with_errors,
    ROUND(COUNT(*) FILTER (WHERE "errorMessage" IS NOT NULL) * 100.0 / COUNT(*), 2) as error_rate_percentage,
    
    -- Date range
    MIN("createdAt") as first_conversation_date,
    MAX("createdAt") as last_conversation_date
FROM "DiagramConversation"
GROUP BY "conversationType"
ORDER BY total_conversations DESC;


-- -----------------------------------------------------------------------------
-- Query 3: Monthly Trend by Conversation Type
-- -----------------------------------------------------------------------------
-- Track how conversation types have evolved over time
SELECT 
    DATE_TRUNC('month', "createdAt") as month,
    COALESCE("conversationType", 'null') as conversation_type,
    COUNT(*) as total_conversations,
    SUM("creditsUsed") as total_credits_used,
    SUM("costUsd") as total_cost_usd
FROM "DiagramConversation"
GROUP BY DATE_TRUNC('month', "createdAt"), "conversationType"
ORDER BY month DESC, total_conversations DESC;


-- -----------------------------------------------------------------------------
-- Query 4: Daily Trend (Last 30 Days) by Conversation Type
-- -----------------------------------------------------------------------------
-- Recent daily activity by conversation type
SELECT 
    DATE("createdAt") as date,
    COALESCE("conversationType", 'null') as conversation_type,
    COUNT(*) as total_conversations,
    SUM("creditsUsed") as total_credits_used,
    ROUND(AVG("creditsUsed")::numeric, 4) as avg_credits_per_conversation
FROM "DiagramConversation"
WHERE "createdAt" >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY DATE("createdAt"), "conversationType"
ORDER BY date DESC, total_conversations DESC;


-- -----------------------------------------------------------------------------
-- Query 5: Conversation Type Distribution by Model Used
-- -----------------------------------------------------------------------------
-- See which models are used for which conversation types
SELECT 
    COALESCE("conversationType", 'null') as conversation_type,
    "modelUsed" as model_used,
    COUNT(*) as total_conversations,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (PARTITION BY "conversationType"), 2) as percentage_within_type,
    SUM("creditsUsed") as total_credits_used,
    ROUND(AVG("creditsUsed")::numeric, 4) as avg_credits_per_conversation
FROM "DiagramConversation"
GROUP BY "conversationType", "modelUsed"
ORDER BY conversation_type, total_conversations DESC;


-- -----------------------------------------------------------------------------
-- Query 6: Cache Efficiency by Conversation Type
-- -----------------------------------------------------------------------------
-- Analyze cache hit rates and efficiency by conversation type
SELECT 
    COALESCE("conversationType", 'null') as conversation_type,
    COUNT(*) as total_conversations,
    
    -- Cache statistics
    SUM("cachedInputTokens") as total_cache_reads,
    SUM("cacheWriteInputTokens") as total_cache_writes,
    SUM("inputTokens") as total_input_tokens,
    
    -- Cache efficiency metrics
    CASE 
        WHEN SUM("inputTokens" + "cachedInputTokens") > 0 
        THEN ROUND(SUM("cachedInputTokens") * 100.0 / SUM("inputTokens" + "cachedInputTokens"), 2)
        ELSE 0
    END as cache_hit_rate_percentage,
    
    ROUND(AVG("cachedInputTokens")::numeric, 0) as avg_cache_reads_per_conversation,
    ROUND(AVG("cacheWriteInputTokens")::numeric, 0) as avg_cache_writes_per_conversation
FROM "DiagramConversation"
GROUP BY "conversationType"
ORDER BY cache_hit_rate_percentage DESC;


-- -----------------------------------------------------------------------------
-- Query 7: Top Users by Conversation Type
-- -----------------------------------------------------------------------------
-- Identify most active users for each conversation type
SELECT 
    COALESCE(dc."conversationType", 'null') as conversation_type,
    u."email" as user_email,
    COUNT(*) as total_conversations,
    SUM(dc."creditsUsed") as total_credits_used,
    SUM(dc."costUsd") as total_cost_usd,
    ROUND(AVG(dc."creditsUsed")::numeric, 4) as avg_credits_per_conversation
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
GROUP BY dc."conversationType", u."email"
ORDER BY conversation_type, total_conversations DESC;


-- -----------------------------------------------------------------------------
-- Query 8: Conversation Type Statistics with User Plan Context
-- -----------------------------------------------------------------------------
-- See how conversation types correlate with subscription plans
SELECT 
    COALESCE(dc."conversationType", 'null') as conversation_type,
    COALESCE(sp."name", 'No Plan') as plan_name,
    COUNT(*) as total_conversations,
    SUM(dc."creditsUsed") as total_credits_used,
    ROUND(AVG(dc."creditsUsed")::numeric, 4) as avg_credits_per_conversation
FROM "DiagramConversation" dc
INNER JOIN "Users" u ON dc."userId" = u.id
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
GROUP BY dc."conversationType", sp."name"
ORDER BY conversation_type, total_conversations DESC;


-- -----------------------------------------------------------------------------
-- Query 9: Conversation Type Summary with All Key Metrics (Pivot Style)
-- -----------------------------------------------------------------------------
-- Comprehensive summary showing all conversation types side by side
WITH conversation_stats AS (
    SELECT 
        "conversationType",
        COUNT(*) as conversations,
        SUM("creditsUsed") as credits,
        SUM("costUsd") as cost,
        SUM("totalTokens") as tokens,
        ROUND(AVG("processingTime"), 0) as avg_time_ms
    FROM "DiagramConversation"
    GROUP BY "conversationType"
)
SELECT 
    -- Text conversations
    MAX(CASE WHEN "conversationType" = 'text' THEN conversations ELSE 0 END) as text_conversations,
    MAX(CASE WHEN "conversationType" = 'text' THEN credits ELSE 0 END) as text_credits,
    MAX(CASE WHEN "conversationType" = 'text' THEN cost ELSE 0 END) as text_cost_usd,
    
    -- Image conversations
    MAX(CASE WHEN "conversationType" = 'image' THEN conversations ELSE 0 END) as image_conversations,
    MAX(CASE WHEN "conversationType" = 'image' THEN credits ELSE 0 END) as image_credits,
    MAX(CASE WHEN "conversationType" = 'image' THEN cost ELSE 0 END) as image_cost_usd,
    
    -- Code conversations
    MAX(CASE WHEN "conversationType" = 'code' THEN conversations ELSE 0 END) as code_conversations,
    MAX(CASE WHEN "conversationType" = 'code' THEN credits ELSE 0 END) as code_credits,
    MAX(CASE WHEN "conversationType" = 'code' THEN cost ELSE 0 END) as code_cost_usd,
    
    -- Null/unknown conversations
    MAX(CASE WHEN "conversationType" IS NULL THEN conversations ELSE 0 END) as null_conversations,
    MAX(CASE WHEN "conversationType" IS NULL THEN credits ELSE 0 END) as null_credits,
    MAX(CASE WHEN "conversationType" IS NULL THEN cost ELSE 0 END) as null_cost_usd,
    
    -- Totals
    SUM(conversations) as total_conversations,
    SUM(credits) as total_credits,
    SUM(cost) as total_cost_usd
FROM conversation_stats;

