# Token Tracking Fix - Testing Guide

## Quick Testing Checklist

Use this guide to verify the token tracking fix is working correctly.

## Setup

1. Start your development server:
```bash
npm run dev
```

2. Open your browser console to monitor logs
3. Have access to your database to run verification queries

## Test Scenarios

### ✅ Test 1: Conversational Message (No Diagram)

**Goal:** Verify tokens are tracked even when no diagram is created

**Steps:**
1. Open the chat interface
2. Send message: "What types of diagrams can you create?"
3. Wait for response
4. **DO NOT create a diagram** - just read the response

**Expected Results:**
- Console shows: `✅ RAJA Streaming chat conversation tracked immediately`
- Database query shows new record with `conversation_type = 'chat'`
- Credits deducted from user balance

**Verification Query:**
```sql
SELECT 
  id, user_id, conversation_type,
  input_tokens, output_tokens, total_tokens,
  credits_used, cost_usd,
  prompt, created_at
FROM diagram_conversation
WHERE conversation_type = 'chat'
ORDER BY created_at DESC
LIMIT 5;
```

---

### ✅ Test 2: Successful Diagram Creation

**Goal:** Verify no double-charging when diagram is created

**Steps:**
1. Send message: "Create a simple flowchart showing user login process"
2. Wait for LLM to generate D2 code
3. Verify diagram compiles and displays
4. Diagram is automatically saved

**Expected Results:**
- Console shows: `✅ RAJA Streaming chat conversation tracked immediately`
- Console shows: `✅ RAJA Diagram saved successfully`
- Console shows: `creditsCharged: 0` and note "Streaming response (credits already charged by server)"
- Database shows TWO records:
  1. `conversation_type = 'chat'` with credits charged
  2. `conversation_type = 'text'` with `credits_used = 0`

**Verification Query:**
```sql
-- Check for both records created within last 5 minutes
SELECT 
  id, conversation_type,
  input_tokens, output_tokens, 
  credits_used, diagram_id,
  created_at
FROM diagram_conversation
WHERE user_id = 'YOUR_USER_ID'
  AND created_at >= NOW() - INTERVAL '5 minutes'
ORDER BY created_at DESC;
```

**Expected Output:**
```
Row 1: conversation_type='text', credits_used=0, diagram_id=<id>
Row 2: conversation_type='chat', credits_used=<positive>, diagram_id=NULL
```

---

### ✅ Test 3: Failed Diagram Generation

**Goal:** Verify tokens tracked even when diagram compilation fails

**Steps:**
1. Send message: "Create a diagram with invalid syntax that will fail"
2. Wait for response (may trigger auto-fix attempts)
3. If compilation fails, observe the behavior

**Expected Results:**
- Console shows: `✅ RAJA Streaming chat conversation tracked immediately`
- Even if diagram fails to compile, tokens are tracked
- Each auto-fix attempt creates its own tracking record

**Verification Query:**
```sql
-- Check all recent conversations including failed ones
SELECT 
  id, conversation_type,
  input_tokens, output_tokens, total_tokens,
  credits_used, diagram_id,
  created_at
FROM diagram_conversation
WHERE user_id = 'YOUR_USER_ID'
  AND created_at >= NOW() - INTERVAL '10 minutes'
ORDER BY created_at DESC;
```

---

### ✅ Test 4: Multiple Chat Messages

**Goal:** Verify every message is tracked independently

**Steps:**
1. Send: "What is a flowchart?"
2. Wait for response
3. Send: "What is a sequence diagram?"
4. Wait for response
5. Send: "How do I create an ERD?"
6. Wait for response

**Expected Results:**
- 3 separate tracking log messages
- 3 separate database records with conversation_type='chat'
- All tokens accounted for

**Verification Query:**
```sql
SELECT 
  id, 
  LEFT(prompt, 50) as prompt_preview,
  input_tokens, output_tokens, total_tokens,
  credits_used,
  created_at
FROM diagram_conversation
WHERE user_id = 'YOUR_USER_ID'
  AND conversation_type = 'chat'
  AND created_at >= NOW() - INTERVAL '5 minutes'
ORDER BY created_at DESC;
```

---

### ✅ Test 5: Code2Prompt Flow

**Goal:** Verify code2prompt still works correctly

**Steps:**
1. Upload a GitHub repository or code files
2. Generate diagram prompt using code2prompt
3. Create a diagram from the prompt

**Expected Results:**
- Console shows: `✅ Code2prompt conversation tracked immediately` (existing behavior)
- Console shows: `✅ RAJA Streaming chat conversation tracked immediately` (new)
- Console shows: `✅ RAJA Diagram saved successfully` with note about code2prompt
- Three separate tracking records:
  1. `conversation_type = 'code2prompt'` (code analysis)
  2. `conversation_type = 'chat'` (diagram generation LLM call)
  3. `conversation_type = 'code'` (diagram save with credits=0)

**Verification Query:**
```sql
SELECT 
  id, conversation_type,
  input_tokens, output_tokens,
  credits_used, diagram_id,
  created_at
FROM diagram_conversation
WHERE user_id = 'YOUR_USER_ID'
  AND created_at >= NOW() - INTERVAL '10 minutes'
ORDER BY created_at DESC;
```

---

## Monitoring Queries

### Daily Token Totals

Compare with Claude Console export for the same day:

```sql
SELECT 
  DATE(created_at) as date,
  SUM(input_tokens) as total_input_tokens,
  SUM(output_tokens) as total_output_tokens,
  SUM(cached_input_tokens) as total_cached_tokens,
  SUM(cache_write_input_tokens) as total_cache_write_tokens,
  SUM(total_tokens) as grand_total_tokens,
  SUM(cost_usd) as total_cost_usd,
  COUNT(*) as conversation_count
FROM diagram_conversation
WHERE created_at >= CURRENT_DATE
GROUP BY DATE(created_at);
```

### Conversation Type Breakdown

```sql
SELECT 
  conversation_type,
  COUNT(*) as count,
  SUM(input_tokens) as input_tokens,
  SUM(output_tokens) as output_tokens,
  SUM(total_tokens) as total_tokens,
  SUM(credits_used) as total_credits,
  ROUND(AVG(credits_used), 2) as avg_credits_per_conversation,
  SUM(cost_usd) as total_cost
FROM diagram_conversation
WHERE created_at >= CURRENT_DATE
GROUP BY conversation_type
ORDER BY total_tokens DESC;
```

**Expected Distribution (approximate):**
- `chat`: 40-50% of records (conversations without diagrams)
- `text`: 30-40% of records (regular diagrams)
- `code`: 5-10% of records (code2prompt diagrams)
- `code2prompt`: 5-10% of records (code analysis)
- `image`, `document`: 0-5% of records

### Check for Anomalies

**Zero Token Records (should be rare):**
```sql
SELECT COUNT(*) as zero_token_records
FROM diagram_conversation
WHERE total_tokens = 0
  AND created_at >= CURRENT_DATE;
```

**Duplicate Detection (check for unusual patterns):**
```sql
SELECT 
  user_id,
  DATE_TRUNC('minute', created_at) as minute,
  COUNT(*) as records_per_minute,
  SUM(total_tokens) as total_tokens
FROM diagram_conversation
WHERE created_at >= CURRENT_DATE
GROUP BY user_id, DATE_TRUNC('minute', created_at)
HAVING COUNT(*) > 3
ORDER BY records_per_minute DESC;
```

**Credits Charged Check:**
```sql
-- Should see most 'chat' records with credits > 0
-- Should see most 'text' records (recent ones) with credits = 0
SELECT 
  conversation_type,
  SUM(CASE WHEN credits_used > 0 THEN 1 ELSE 0 END) as records_with_credits,
  SUM(CASE WHEN credits_used = 0 THEN 1 ELSE 0 END) as records_without_credits,
  COUNT(*) as total_records
FROM diagram_conversation
WHERE created_at >= CURRENT_DATE
GROUP BY conversation_type;
```

---

## Log Monitoring

### Search for RAJA Logs

**Development:**
```bash
npm run dev 2>&1 | grep "RAJA"
```

**Production:**
Check your deployment platform's log viewer and search for "RAJA"

### Key Log Messages to Look For

✅ **Success Messages:**
```
=== RAJA Streaming Chat Token Tracking ===
User ID: user_xxx
Input tokens: 1234
Output tokens: 567
Total tokens: 1801
Credits: 3
✅ RAJA Streaming chat conversation tracked immediately
```

```
✅ RAJA Diagram saved successfully:
{
  creditsCharged: 0,
  creditsCalculated: 3,
  isStreamingResponse: true,
  note: 'Streaming response (credits already charged by server)'
}
```

❌ **Error Messages to Investigate:**
```
❌ RAJA Failed to track streaming chat conversation: <error>
```

```
⚠️ RAJA No tokens consumed, skipping tracking
```

---

## Success Criteria

After running all tests, verify:

- ✅ All chat messages tracked in database (even without diagrams)
- ✅ No double-charging (streaming responses have credits=0 on client save)
- ✅ Token totals match Claude Console within 5%
- ✅ All "RAJA" log messages show successful tracking
- ✅ No unexpected errors in logs
- ✅ User credit balance decreases appropriately

## Troubleshooting

### Issue: No "RAJA" logs appearing

**Check:**
1. Server is running in development mode
2. You're sending messages through the chat interface
3. Console log level isn't filtered

**Solution:**
```bash
# Restart server with explicit logging
npm run dev
```

### Issue: Tokens not appearing in database

**Check:**
1. Database connection is working
2. Check for error messages in logs
3. Verify user authentication is working

**Debug Query:**
```sql
-- Check recent activity
SELECT * FROM diagram_conversation
ORDER BY created_at DESC
LIMIT 10;
```

### Issue: Double-charging detected

**Symptoms:**
- User sees credits deducted twice
- Two records with same tokens AND both have credits > 0

**Check:**
```sql
-- Find potential double charges
SELECT 
  user_id,
  input_tokens,
  output_tokens,
  COUNT(*) as duplicate_count,
  SUM(credits_used) as total_credits
FROM diagram_conversation
WHERE created_at >= NOW() - INTERVAL '1 hour'
GROUP BY user_id, input_tokens, output_tokens
HAVING COUNT(*) > 1 AND SUM(credits_used) > 0;
```

**If found:** Check logs for `isStreamingResponse` value and `creditsCharged` vs `creditsCalculated`

---

## Rollback Instructions

If critical issues are found:

1. **Immediate:** Revert the changes:
```bash
git log --oneline -5  # Find the commit hash
git revert <commit-hash>
git push
```

2. **Database:** No cleanup needed - existing records are valid

3. **Communication:** Notify users if credits were affected

---

## Performance Monitoring

### Database Performance

Monitor query performance on `diagram_conversation` table:

```sql
-- Check index usage
EXPLAIN ANALYZE
SELECT * FROM diagram_conversation
WHERE user_id = 'user_xxx'
  AND created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;
```

### Expected Impact

- Database writes increase by ~2x (tracking all conversations now)
- No significant performance degradation expected
- Index on `(user_id, created_at)` should remain efficient

---

## Next Steps After Validation

Once testing is complete and results are positive:

1. ✅ Deploy to staging environment
2. Monitor staging for 24 hours
3. Deploy to production
4. Monitor production for 3 days
5. Compare weekly totals with Claude Console
6. Document any findings or adjustments needed

---

**Last Updated:** November 11, 2025
**Status:** Ready for testing

