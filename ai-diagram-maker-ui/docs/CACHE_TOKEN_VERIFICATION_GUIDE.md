# Cache Token Tracking Verification Guide

## Quick Reference: Verifying the Fix

This guide provides step-by-step instructions to verify that cache write tokens are being correctly tracked and that costs match Anthropic's console.

---

## Step 1: Test Diagram Generation

### Generate a Test Diagram

1. Start the application in development mode:
```bash
npm run dev
```

2. Navigate to the diagram chat interface
3. Generate a new diagram with a simple prompt: "Create a flowchart for user login"
4. Wait for the diagram to generate

---

## Step 2: Check Server Logs

### Look for RAJA Debug Logs

The enhanced logging will show detailed token tracking:

```
RAJA === Prompt Caching Configuration ===
RAJA System prompts with cache control:
RAJA   1. DIAGRAM_SYSTEM_PROMPT (~680 tokens)
RAJA   2. D2_LANGUAGE_INSTRUCTIONS (~5570 tokens)
RAJA Cache type: ephemeral (5-minute TTL)
RAJA ========================================

RAJA === Token Usage from Streaming Response ===
RAJA Model: claude-sonnet-4.5
RAJA Input tokens (no cache): 347
RAJA Cache READ tokens (hits): 0
RAJA Cache WRITE tokens (creation): 21442
RAJA Output tokens: 623
RAJA Total tokens: 22412

RAJA === Cost Breakdown ===
RAJA Input cost: $0.001041
RAJA Cache READ cost: $0.000000
RAJA Cache WRITE cost: $0.080407
RAJA Output cost: $0.009345
RAJA Total cost: $0.090793
RAJA ==========================================

RAJA === Saving to DiagramConversation ===
RAJA Input tokens: 347
RAJA Cache READ tokens: 0
RAJA Cache WRITE tokens: 21442
RAJA Output tokens: 623
RAJA Total tokens: 22412
RAJA Cost USD: 0.090793
RAJA Credits used: 31
RAJA =========================================
```

### What to Look For

✅ **Cache WRITE tokens** should be non-zero on first request (~21,000+)
✅ **Cache READ tokens** should be zero on first request
✅ **Total cost** should match the calculation below
✅ **All token types** are being logged

### Cost Calculation Verification

Manual calculation:
```
Input cost:      347 × $3.00 / 1M = $0.001041
Cache write:  21,442 × $3.75 / 1M = $0.080407
Cache read:        0 × $0.30 / 1M = $0.000000
Output cost:     623 × $15.00 / 1M = $0.009345
                                     ─────────
Total cost:                          $0.090793 ✅
```

---

## Step 3: Verify Database Records

### Query the Latest Conversation

```sql
-- Get the most recent conversation record
SELECT 
  id,
  "userId",
  "inputTokens",
  "cachedInputTokens",
  "cacheWriteInputTokens",
  "outputTokens",
  "totalTokens",
  "costUsd",
  "creditsUsed",
  "modelUsed",
  "createdAt"
FROM "DiagramConversation"
ORDER BY "createdAt" DESC
LIMIT 1;
```

### Expected Results (First Request)

| Field | Expected Value | Notes |
|-------|---------------|-------|
| inputTokens | ~300-500 | Non-cached input |
| cachedInputTokens | 0 | No cache reads yet |
| **cacheWriteInputTokens** | **~21,000-22,000** | **This should be populated!** |
| outputTokens | ~500-800 | Response tokens |
| totalTokens | ~22,000-23,000 | Sum of all above |
| costUsd | ~$0.08-$0.10 | Includes cache write cost |
| creditsUsed | ~27-34 | Cost-based credits |

### Verify All Columns Are Populated

```sql
-- Check that cacheWriteInputTokens column exists and has data
SELECT 
  COUNT(*) as total_records,
  COUNT(CASE WHEN "cacheWriteInputTokens" > 0 THEN 1 END) as records_with_cache_writes,
  SUM("cacheWriteInputTokens") as total_cache_write_tokens,
  ROUND(AVG("cacheWriteInputTokens"), 0) as avg_cache_write_tokens,
  SUM("cacheWriteInputTokens") * 3.75 / 1000000 as cache_write_cost_usd
FROM "DiagramConversation"
WHERE "createdAt" > NOW() - INTERVAL '24 hours';
```

---

## Step 4: Compare with Anthropic Console

### Export Token Usage from Anthropic

1. Go to [Anthropic Console](https://console.anthropic.com)
2. Navigate to **Usage** tab
3. Select **Today's date**
4. Export token usage report (CSV)

### Compare Key Metrics

The CSV will have columns like:
- `usage_input_tokens_no_cache`
- `usage_input_tokens_cache_write_5m`
- `usage_input_tokens_cache_read`
- `usage_output_tokens`

### Verification Query

```sql
-- Get today's token usage from database
SELECT 
  DATE("createdAt") as date,
  SUM("inputTokens") as db_input_tokens,
  SUM("cacheWriteInputTokens") as db_cache_write_tokens,
  SUM("cachedInputTokens") as db_cache_read_tokens,
  SUM("outputTokens") as db_output_tokens,
  SUM("costUsd") as db_total_cost
FROM "DiagramConversation"
WHERE DATE("createdAt") = CURRENT_DATE
GROUP BY DATE("createdAt");
```

### Calculate Discrepancy

```
Anthropic Console:
  input_tokens_no_cache:     X
  input_tokens_cache_write:  Y
  input_tokens_cache_read:   Z
  output_tokens:             W

Database:
  inputTokens:              X'
  cacheWriteInputTokens:    Y'
  cachedInputTokens:        Z'
  outputTokens:             W'

Discrepancy:
  Input:       (X - X') / X × 100%  → should be < 2%
  Cache Write: (Y - Y') / Y × 100%  → should be < 2%
  Cache Read:  (Z - Z') / Z × 100%  → should be < 2%
  Output:      (W - W') / W × 100%  → should be < 2%
```

---

## Step 5: Test Cache Read Behavior

### Generate a Follow-Up Request

Within 5 minutes of the first request:

1. In the same conversation, send another message: "Add a database to the diagram"
2. Wait for the response
3. Check the logs again

### Expected Second Request Logs

```
RAJA === Token Usage from Streaming Response ===
RAJA Input tokens (no cache): 425
RAJA Cache READ tokens (hits): 21442      ← Should be non-zero now!
RAJA Cache WRITE tokens (creation): 0      ← Should be zero now!
RAJA Output tokens: 543
RAJA Total tokens: 22410

RAJA === Cost Breakdown ===
RAJA Input cost: $0.001275
RAJA Cache READ cost: $0.006433           ← 90% cheaper!
RAJA Cache WRITE cost: $0.000000
RAJA Output cost: $0.008145
RAJA Total cost: $0.015853                ← Much lower!
```

### Cost Savings Verification

```
First request cost:    $0.090793
Second request cost:   $0.015853
Savings:              $0.074940 (82% reduction) ✅
```

---

## Step 6: Analyze Usage Patterns

### Check Request Frequency

```sql
-- Analyze requests per 5-minute window
WITH user_windows AS (
  SELECT 
    "userId",
    date_trunc('hour', "createdAt") as hour,
    floor(extract(minute from "createdAt") / 5) as five_min_block,
    COUNT(*) as requests_in_window,
    SUM("cacheWriteInputTokens") as cache_writes,
    SUM("cachedInputTokens") as cache_reads
  FROM "DiagramConversation"
  WHERE "createdAt" > NOW() - INTERVAL '7 days'
  GROUP BY "userId", hour, five_min_block
)
SELECT 
  requests_in_window,
  COUNT(*) as num_windows,
  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage,
  SUM(cache_writes) as total_cache_writes,
  SUM(cache_reads) as total_cache_reads,
  CASE 
    WHEN SUM(cache_writes) > 0 
    THEN ROUND(SUM(cache_reads)::numeric / SUM(cache_writes), 2) 
    ELSE 0 
  END as read_write_ratio
FROM user_windows
GROUP BY requests_in_window
ORDER BY requests_in_window;
```

### Interpret Results

| requests_in_window | Interpretation | Action |
|--------------------|---------------|--------|
| 1 | Most users make single requests | Consider removing caching |
| 2-3 | Marginal benefit from caching | Optimize prompt size |
| 4+ | Clear benefit from caching | Keep caching enabled |

---

## Step 7: Monitor Cost Trends

### Daily Cost Tracking

```sql
-- Compare costs before and after the fix
SELECT 
  DATE("createdAt") as date,
  COUNT(*) as total_requests,
  COUNT(DISTINCT "userId") as unique_users,
  
  -- Token breakdown
  SUM("inputTokens") as input_tokens,
  SUM("cacheWriteInputTokens") as cache_write_tokens,
  SUM("cachedInputTokens") as cache_read_tokens,
  SUM("outputTokens") as output_tokens,
  SUM("totalTokens") as total_tokens,
  
  -- Cost breakdown
  ROUND(SUM("costUsd")::numeric, 2) as total_cost,
  ROUND(AVG("costUsd")::numeric, 4) as avg_cost_per_request,
  
  -- Cache effectiveness
  CASE 
    WHEN SUM("cacheWriteInputTokens") > 0 
    THEN ROUND(SUM("cachedInputTokens")::numeric / SUM("cacheWriteInputTokens"), 2) 
    ELSE 0 
  END as cache_read_write_ratio
  
FROM "DiagramConversation"
WHERE "createdAt" > NOW() - INTERVAL '30 days'
GROUP BY DATE("createdAt")
ORDER BY date DESC;
```

### What to Monitor

- **Total cost** should align with Anthropic console (< 2% difference)
- **Cache write tokens** should be ~21,000 per first request
- **Cache read/write ratio** indicates cache effectiveness:
  - Ratio < 1.0 → Cache not cost-effective
  - Ratio 1.0-2.0 → Marginal benefit
  - Ratio > 2.0 → Clear benefit

---

## Troubleshooting

### Issue: cacheWriteInputTokens is always 0

**Possible causes:**
1. Prompt caching not enabled in the API call
2. providerMetadata not being extracted correctly
3. Using a model that doesn't support caching

**Check:**
```typescript
// Verify cacheControl is set in chat-request-processor.ts
providerOptions: this.ANTHROPIC_CACHE_CONTROL
```

### Issue: Costs still don't match console

**Possible causes:**
1. Database records from before the fix
2. Multiple API keys being used
3. Rate limiting affecting token counts
4. Time zone differences in reporting

**Check:**
```sql
-- Filter to only recent records
SELECT * FROM "DiagramConversation"
WHERE "createdAt" > '2025-11-05 00:00:00'  -- After fix date
ORDER BY "createdAt" DESC;
```

### Issue: RAJA logs not appearing

**Possible causes:**
1. Application not restarted after code changes
2. Logs filtered out
3. Different code path being used

**Solution:**
```bash
# Restart the application
npm run dev

# Check that changes were applied
grep -n "RAJA ===" src/lib/server/message-metadata-handler.ts
```

---

## Success Criteria

### ✅ Fix is Working If:

1. **RAJA logs appear** in server console showing all token types
2. **cacheWriteInputTokens column** has data in database
3. **Database totals** match Anthropic console within 2%
4. **Cost calculations** include cache write costs
5. **Second requests** show cache reads instead of writes
6. **Total costs** are higher but more accurate

### ❌ Issues If:

1. cacheWriteInputTokens is always 0
2. Database costs are still 30-50% lower than console
3. RAJA logs don't appear
4. No cache read tokens on follow-up requests
5. Costs match old (incorrect) calculations

---

## Cleanup After Verification

Once verified, remove RAJA debug logs:

```bash
# Find all RAJA logs
grep -r "RAJA" src/

# Remove them (be careful!)
# Option 1: Manual removal (recommended)
# Edit each file and remove the RAJA console.log lines

# Option 2: Automated removal (advanced)
find src/ -type f -name "*.ts" -exec sed -i '' '/RAJA/d' {} \;
```

---

## Quick Verification Checklist

- [ ] Generated test diagram
- [ ] Checked server logs for RAJA output
- [ ] Verified cache WRITE tokens are non-zero (first request)
- [ ] Verified cache READ tokens are non-zero (second request)
- [ ] Queried database and found populated cacheWriteInputTokens
- [ ] Exported Anthropic console data
- [ ] Compared database vs console (< 2% difference)
- [ ] Analyzed usage patterns
- [ ] Documented findings
- [ ] Decided on optimization strategy
- [ ] Cleaned up RAJA logs (after verification)

---

## Support Queries

### Get Specific Conversation Details

```sql
SELECT 
  id,
  "prompt",
  "inputTokens",
  "cachedInputTokens",
  "cacheWriteInputTokens",
  "outputTokens",
  "costUsd",
  "creditsUsed",
  "createdAt"
FROM "DiagramConversation"
WHERE id = 'YOUR_CONVERSATION_ID';
```

### Find High-Cost Conversations

```sql
SELECT 
  id,
  "userId",
  "prompt",
  "cacheWriteInputTokens",
  "costUsd",
  "createdAt"
FROM "DiagramConversation"
WHERE "costUsd" > 0.05
ORDER BY "costUsd" DESC
LIMIT 20;
```

### Check Cache Effectiveness by User

```sql
SELECT 
  "userId",
  COUNT(*) as total_requests,
  SUM("cacheWriteInputTokens") as total_cache_writes,
  SUM("cachedInputTokens") as total_cache_reads,
  CASE 
    WHEN SUM("cacheWriteInputTokens") > 0 
    THEN ROUND(SUM("cachedInputTokens")::numeric / SUM("cacheWriteInputTokens"), 2) 
    ELSE 0 
  END as read_write_ratio,
  SUM("costUsd") as total_cost
FROM "DiagramConversation"
WHERE "createdAt" > NOW() - INTERVAL '7 days'
GROUP BY "userId"
HAVING COUNT(*) > 5  -- Only users with 5+ requests
ORDER BY total_cost DESC
LIMIT 20;
```

---

**Last Updated:** November 5, 2025  
**Status:** Ready for testing

