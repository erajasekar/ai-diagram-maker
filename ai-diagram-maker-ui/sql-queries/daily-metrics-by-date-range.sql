-- Query to calculate daily metrics from DiagramConversation table for a given date range
-- Metrics: total tokens, total credits, total cost in USD, and number of unique user conversations per day

-- Replace the date range parameters as needed
-- Example: '2024-01-01'::timestamptz to '2024-01-31'::timestamptz

SELECT 
    DATE("createdAt") as date,
    SUM("totalTokens") as total_tokens,
    SUM("creditsUsed") as total_credits,
    SUM("costUsd") as total_cost_usd,
    COUNT(DISTINCT "userId") as unique_user_conversations,
    COUNT(*) as total_conversations
FROM "DiagramConversation"
WHERE 
    "createdAt" >= '2024-01-01'::timestamptz  -- Replace with start date
    AND "createdAt" < '2024-02-01'::timestamptz   -- Replace with end date (exclusive, use day after the last day you want to include)
GROUP BY DATE("createdAt")
ORDER BY date ASC;


-- Alternative query with more detailed breakdown including input/output tokens separately
SELECT 
    DATE("createdAt") as date,
    SUM("totalTokens") as total_tokens,
    SUM("inputTokens") as total_input_tokens,
    SUM("outputTokens") as total_output_tokens,
    SUM("creditsUsed") as total_credits,
    SUM("costUsd") as total_cost_usd,
    COUNT(DISTINCT "userId") as unique_user_conversations,
    COUNT(*) as total_conversations,
    ROUND(AVG("totalTokens")::numeric, 2) as avg_tokens_per_conversation,
    ROUND(AVG("creditsUsed")::numeric, 4) as avg_credits_per_conversation,
    ROUND(AVG("costUsd")::numeric, 6) as avg_cost_usd_per_conversation
FROM "DiagramConversation"
WHERE 
    "createdAt" >= '2024-01-01'::timestamptz  -- Replace with start date
    AND "createdAt" < '2024-02-01'::timestamptz   -- Replace with end date (exclusive, use day after the last day you want to include)
GROUP BY DATE("createdAt")
ORDER BY date ASC;


-- Query with summary totals across the entire date range
WITH daily_metrics AS (
    SELECT 
        DATE("createdAt") as date,
        SUM("totalTokens") as total_tokens,
        SUM("creditsUsed") as total_credits,
        SUM("costUsd") as total_cost_usd,
        COUNT(DISTINCT "userId") as unique_user_conversations,
        COUNT(*) as total_conversations
    FROM "DiagramConversation"
    WHERE 
        "createdAt" >= '2024-01-01'::timestamptz  -- Replace with start date
        AND "createdAt" < '2024-01-32'::timestamptz   -- Replace with end date (exclusive)
    GROUP BY DATE("createdAt")
)
SELECT 
    date,
    total_tokens,
    total_credits,
    total_cost_usd,
    unique_user_conversations,
    total_conversations,
    -- Running totals
    SUM(total_tokens) OVER (ORDER BY date) as cumulative_tokens,
    SUM(total_credits) OVER (ORDER BY date) as cumulative_credits,
    SUM(total_cost_usd) OVER (ORDER BY date) as cumulative_cost_usd
FROM daily_metrics
ORDER BY date ASC;

