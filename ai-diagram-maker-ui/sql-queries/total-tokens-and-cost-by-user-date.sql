-- Query to find total tokens and cost in USD from DiagramConversation table
-- Filtered by userId and date range

-- Example 1: Total tokens and cost for a specific user and date range
SELECT 
    "userId",
    COUNT(*) as total_conversations,
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("totalTokens") as total_tokens,
    SUM("creditsUsed") as total_credits_used,
    SUM("costUsd") as total_cost_usd,
    MIN("createdAt") as first_conversation,
    MAX("createdAt") as last_conversation
FROM "DiagramConversation"
WHERE 
    "userId" = 'user_id_here'  -- Replace with actual user ID
    AND "createdAt" >= '2024-01-01'::timestamptz  -- Replace with start date
    AND "createdAt" < '2024-02-01'::timestamptz   -- Replace with end date
GROUP BY "userId";


-- Example 2: Total tokens and cost for a specific user on a specific date
SELECT 
    "userId",
    DATE("createdAt") as conversation_date,
    COUNT(*) as total_conversations,
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("totalTokens") as total_tokens,
    SUM("creditsUsed") as total_credits_used,
    SUM("costUsd") as total_cost_usd
FROM "DiagramConversation"
WHERE 
    "userId" = 'user_id_here'  -- Replace with actual user ID
    AND DATE("createdAt") = '2024-01-15'::date  -- Replace with specific date
GROUP BY "userId", DATE("createdAt");


-- Example 3: Daily breakdown for a user over a date range
SELECT 
    "userId",
    DATE("createdAt") as conversation_date,
    COUNT(*) as total_conversations,
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("totalTokens") as total_tokens,
    SUM("creditsUsed") as total_credits_used,
    SUM("costUsd") as total_cost_usd,
    STRING_AGG(DISTINCT "modelUsed", ', ') as models_used
FROM "DiagramConversation"
WHERE 
    "userId" = 'user_id_here'  -- Replace with actual user ID
    AND "createdAt" >= '2024-01-01'::timestamptz  -- Replace with start date
    AND "createdAt" < '2024-02-01'::timestamptz   -- Replace with end date
GROUP BY "userId", DATE("createdAt")
ORDER BY conversation_date DESC;


-- Example 4: Breakdown by model used for a specific user and date range
SELECT 
    "userId",
    "modelUsed",
    COUNT(*) as total_conversations,
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("totalTokens") as total_tokens,
    SUM("creditsUsed") as total_credits_used,
    SUM("costUsd") as total_cost_usd,
    AVG("processingTime") as avg_processing_time_ms
FROM "DiagramConversation"
WHERE 
    "userId" = 'user_id_here'  -- Replace with actual user ID
    AND "createdAt" >= '2024-01-01'::timestamptz  -- Replace with start date
    AND "createdAt" < '2024-02-01'::timestamptz   -- Replace with end date
GROUP BY "userId", "modelUsed"
ORDER BY total_cost_usd DESC;


-- Example 5: Include error tracking - conversations with errors
SELECT 
    "userId",
    COUNT(*) as total_conversations,
    SUM(CASE WHEN "errorMessage" IS NOT NULL THEN 1 ELSE 0 END) as failed_conversations,
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("totalTokens") as total_tokens,
    SUM("creditsUsed") as total_credits_used,
    SUM("costUsd") as total_cost_usd,
    ROUND(
        (SUM(CASE WHEN "errorMessage" IS NOT NULL THEN 1 ELSE 0 END)::numeric / COUNT(*)::numeric) * 100, 
        2
    ) as error_rate_percentage
FROM "DiagramConversation"
WHERE 
    "userId" = 'user_id_here'  -- Replace with actual user ID
    AND "createdAt" >= '2024-01-01'::timestamptz  -- Replace with start date
    AND "createdAt" < '2024-02-01'::timestamptz   -- Replace with end date
GROUP BY "userId";


-- Example 6: Hourly breakdown for detailed analysis
SELECT 
    "userId",
    DATE_TRUNC('hour', "createdAt") as conversation_hour,
    COUNT(*) as total_conversations,
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("totalTokens") as total_tokens,
    SUM("creditsUsed") as total_credits_used,
    SUM("costUsd") as total_cost_usd
FROM "DiagramConversation"
WHERE 
    "userId" = 'user_id_here'  -- Replace with actual user ID
    AND "createdAt" >= '2024-01-15 00:00:00'::timestamptz  -- Replace with start datetime
    AND "createdAt" < '2024-01-16 00:00:00'::timestamptz   -- Replace with end datetime
GROUP BY "userId", DATE_TRUNC('hour', "createdAt")
ORDER BY conversation_hour DESC;
