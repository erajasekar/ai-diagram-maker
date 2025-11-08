# Token Tracking Monitoring Guide

## Quick Reference for Daily Monitoring

### 1. Daily Token Comparison (Most Important)

Compare your database with Claude Console:

**Supabase Query:**
```sql
-- Get yesterday's total token usage from database
SELECT 
  SUM(inputTokens) as db_input_tokens,
  SUM(outputTokens) as db_output_tokens,
  SUM(cachedInputTokens) as db_cached_input,
  SUM(cacheWriteInputTokens) as db_cache_write,
  SUM(totalTokens) as db_total_tokens,
  SUM(CAST(costUsd AS DECIMAL)) as db_total_cost
FROM "DiagramConversation"
WHERE createdAt >= CURRENT_DATE - INTERVAL '1 day'
  AND createdAt < CURRENT_DATE;
```

**Claude Console:**
1. Go to https://console.anthropic.com/usage
2. Select yesterday's date
3. Note down:
   - Input tokens (all types combined)
   - Output tokens
   - Total cost

**Comparison:**
- Database total should be within **2%** of Claude Console total
- If gap is >5%, investigate immediately

### 2. Conversation Type Breakdown

```sql
SELECT 
  conversationType,
  COUNT(*) as count,
  SUM(CAST(creditsUsed AS DECIMAL)) as total_credits,
  SUM(CAST(costUsd AS DECIMAL)) as total_cost
FROM "DiagramConversation"
WHERE createdAt >= CURRENT_DATE
GROUP BY conversationType
ORDER BY count DESC;
```

**Expected Distribution:**
- `text`: 70-80% (regular chat diagrams)
- `code2prompt`: 5-15% (code repository diagrams)
- `image`: 3-8% (image-based diagrams)
- `document`: 1-5% (document-based diagrams)

### 3. Code2Prompt Abandoned Sessions

```sql
-- Sessions where user generated code2prompt but didn't create diagram
SELECT 
  COUNT(*) as abandoned_count,
  SUM(CAST(creditsUsed AS DECIMAL)) as abandoned_credits,
  SUM(CAST(costUsd AS DECIMAL)) as abandoned_cost
FROM "DiagramConversation"
WHERE conversationType = 'code2prompt'
  AND diagramId IS NULL
  AND createdAt >= CURRENT_DATE;
```

**What This Tells You:**
- How many code2prompt calls didn't result in diagrams
- Cost of abandoned sessions (now tracked, previously lost)
- Typical: 30-50% of code2prompt sessions are abandoned

### 4. Weekly Trend Analysis

```sql
SELECT 
  DATE(createdAt) as date,
  COUNT(*) as total_conversations,
  SUM(totalTokens) as total_tokens,
  SUM(CAST(costUsd AS DECIMAL)) as total_cost,
  SUM(CASE WHEN conversationType = 'code2prompt' THEN 1 ELSE 0 END) as code2prompt_count
FROM "DiagramConversation"
WHERE createdAt >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY DATE(createdAt)
ORDER BY date DESC;
```

### 5. High Usage Users (Optional)

```sql
-- Top 10 users by token usage today
SELECT 
  userId,
  COUNT(*) as conversation_count,
  SUM(totalTokens) as total_tokens,
  SUM(CAST(creditsUsed AS DECIMAL)) as total_credits,
  SUM(CAST(costUsd AS DECIMAL)) as total_cost
FROM "DiagramConversation"
WHERE createdAt >= CURRENT_DATE
GROUP BY userId
ORDER BY total_tokens DESC
LIMIT 10;
```

## Logs to Monitor

### Successful Code2Prompt Tracking

Look for these logs in your application:

```
=== RAJA Code2Prompt Token Usage ===
Input tokens: XXXXX
Output tokens: XXXX
Cached input tokens: XXXXX
Cache write tokens: XXXXX
Total tokens: XXXXX
Credits: XX
Cost USD: $X.XX
======================================

✅ RAJA Code2prompt conversation tracked immediately:
{
  userId: "xxx",
  credits: XX,
  costUsd: X.XX,
  tokens: XXXXX
}
```

### Failed Code2Prompt Tracking (Alert!)

```
❌ RAJA Failed to track code2prompt conversation: [error details]
```

**Action:** If you see this error, investigate immediately. Tokens are being consumed but not tracked.

### Diagram Save Confirmation

```
✅ RAJA Diagram saved successfully: {
  diagramId: "xxx",
  latestRevisionId: "xxx",
  isNewDiagram: true/false,
  conversationType: "text" | "image" | "document",
  credits: XX,
  note: "Code2prompt tokens tracked separately"
}
```

## Alerting Setup

### Critical Alerts (Immediate Action Required)

1. **Token Gap >10%**
   - Compare database vs Claude Console
   - If gap exceeds 10%, something is broken

2. **Failed Tracking Errors**
   - Any "Failed to track code2prompt conversation" errors
   - Indicates tokens being consumed but not recorded

### Warning Alerts (Review Daily)

1. **Token Gap 5-10%**
   - Acceptable range but worth investigating
   - Could indicate timing issues or other edge cases

2. **Zero Code2Prompt Records**
   - If no code2prompt records for 24+ hours
   - Might indicate code2prompt feature is broken

### Info Alerts (Weekly Review)

1. **High Abandonment Rate**
   - If >70% of code2prompt sessions abandoned
   - Could indicate UX issues with code2prompt flow

2. **Unusual Cost Spike**
   - If daily cost increases >50% without explanation
   - Worth investigating for abuse or bugs

## Dashboard Metrics

### Key Metrics to Track

1. **Token Tracking Accuracy**
   - Formula: (Database Total / Claude Console Total) × 100%
   - Target: >98%
   - Alert if: <95%

2. **Code2Prompt Usage**
   - Daily code2prompt conversation count
   - Abandonment rate (NULL diagramId)
   - Average tokens per code2prompt call

3. **Cost Attribution**
   - Cost by conversation type
   - Cost by user
   - Cost trend over time

4. **Credit Usage**
   - Credits consumed per conversation type
   - Top credit consumers
   - Daily credit consumption trend

## Troubleshooting

### Issue: Token Gap Still High (>5%)

**Possible Causes:**
1. Code2prompt tracking not working
2. Other features consuming tokens without tracking
3. Timing differences (Claude Console vs database timestamps)

**Investigation Steps:**
1. Check logs for "Failed to track" errors
2. Verify conversation records exist for all LLM calls
3. Compare timestamps (Claude Console may use different timezone)

### Issue: No Code2Prompt Records

**Possible Causes:**
1. Code2prompt feature not being used
2. Database insert failing silently
3. Code path not being executed

**Investigation Steps:**
1. Test code2prompt feature manually
2. Check application logs for errors
3. Verify database connection and permissions

### Issue: Double-Counting Suspected

**Symptoms:**
- Database total >105% of Claude Console total
- Credits charged seem high

**Investigation:**
1. Check if combining logic still exists in `useD2CodeProcessor.ts`
2. Verify conversation records don't duplicate tokens
3. Review recent code changes

## Monthly Reporting Query

For monthly reporting and trend analysis:

```sql
SELECT 
  TO_CHAR(DATE_TRUNC('month', createdAt), 'YYYY-MM') as month,
  conversationType,
  COUNT(*) as total_conversations,
  SUM(totalTokens) as total_tokens,
  SUM(CAST(costUsd AS DECIMAL)) as total_cost,
  SUM(CAST(creditsUsed AS DECIMAL)) as total_credits,
  AVG(totalTokens) as avg_tokens_per_conversation
FROM "DiagramConversation"
WHERE createdAt >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '3 months')
GROUP BY TO_CHAR(DATE_TRUNC('month', createdAt), 'YYYY-MM'), conversationType
ORDER BY month DESC, total_cost DESC;
```

## Success Criteria

Fix is successful if:
- ✅ Token gap consistently <2%
- ✅ No "Failed to track" errors
- ✅ Code2prompt records appearing in database
- ✅ Abandoned sessions tracked (diagramId = NULL)
- ✅ No user reports of incorrect credit charges

