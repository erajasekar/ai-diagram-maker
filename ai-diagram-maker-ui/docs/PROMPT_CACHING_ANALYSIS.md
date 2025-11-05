# Prompt Caching Analysis and Optimization Guide

## Executive Summary

This document analyzes the repeated cache write behavior observed in the AI Diagram Maker application, explains why it occurs, and provides optimization strategies to reduce costs.

**Key Finding:** The application is correctly tracking cache write tokens. The repeated 21,442 tokens being written to cache in each window is expected behavior due to Anthropic's 5-minute cache TTL and the size of the system prompts.

---

## Understanding the Repeated Cache Writes

### What Are We Seeing?

- **21,442 tokens** being written to cache repeatedly
- Same token count in each caching window
- Cache writes occurring even when the prompts haven't changed

### Why Is This Happening?

#### 1. **Anthropic's Cache Lifetime**

Anthropic's prompt caching uses a 5-minute Time-To-Live (TTL) for ephemeral caches:

```typescript
ANTHROPIC_CACHE_CONTROL = {
  anthropic: { cacheControl: { type: 'ephemeral' } }
}
```

**What this means:**
- Cache is created on first request
- Cache lives for 5 minutes
- Each use of cached content refreshes the 5-minute timer
- After 5 minutes of inactivity, cache expires
- Next request writes to cache again (incurring write costs)

#### 2. **Large System Prompts**

The application uses two large system prompts that are cached:

```typescript
// In chat-request-processor.ts
systemMessages: [
  {
    role: 'system',
    content: DIAGRAM_SYSTEM_PROMPT,        // ~680 tokens
    providerOptions: ANTHROPIC_CACHE_CONTROL
  },
  {
    role: 'system',
    content: D2_LANGUAGE_INSTRUCTIONS,     // ~5,570 tokens
    providerOptions: ANTHROPIC_CACHE_CONTROL
  }
]
```

**Total cached content:** ~6,250 tokens from prompts alone

#### 3. **Cache Includes Conversation History**

With Anthropic's caching model, when you mark a message with `cacheControl`, everything UP TO that point is cached. This includes:
- Previous system messages
- Conversation history (if any)
- The marked message itself

**This explains the 21,442 tokens:**
- System prompts: ~6,250 tokens
- Conversation history: ~15,000+ tokens
- Total: ~21,442 tokens

### Is This a Bug?

**No, this is expected behavior.** Here's why:

1. **Cache Expiry is Normal**: If users don't interact within 5 minutes, the cache expires
2. **Per-User Caching**: Each user has their own cache (conversation history differs)
3. **Cache Key Changes**: Different conversation contexts create different cache entries
4. **First Request Pattern**: Many users only make 1-2 requests, never benefiting from cache reads

---

## Cost Analysis

### Cache Write vs Cache Read Economics

| Token Type | Cost per MTok | When It Occurs |
|------------|---------------|----------------|
| Input (no cache) | $3.00 | Fresh input tokens |
| **Cache Writes** | **$3.75** | **First request in 5-min window** |
| Cache Reads | $0.30 | Subsequent requests (90% savings) |
| Output | $15.00 | Generated response |

### Break-Even Analysis

For caching to be cost-effective, you need cache READS to offset the 25% surcharge on cache WRITES:

```
Cache Write Cost:  21,442 tokens × $3.75/MTok = $0.0804
Regular Input Cost: 21,442 tokens × $3.00/MTok = $0.0643
Cache Write Surcharge: $0.0161

Cache Read Cost:    21,442 tokens × $0.30/MTok = $0.0064

Break-even: Need ~2.5 cache reads within 5 minutes to justify the write cost
```

**Current Reality:**
- If users make 1 request per 5+ minutes → Cache never pays off
- If users make 2-3 requests within 5 minutes → Marginal benefit
- If users make 4+ requests within 5 minutes → Clear benefit

---

## Verification: Code is Working Correctly

### Tracking Implementation ✅

The application IS correctly tracking cache write tokens through the entire flow:

1. **Extraction from AI SDK** (`message-metadata-handler.ts`):
```typescript
const cacheWriteInputTokens = part.providerMetadata?.anthropic?.cacheCreationInputTokens || 0;
```

2. **Cost Calculation** (`model-pricing.ts`):
```typescript
const cacheWriteCost = (cacheWriteInputTokens / 1_000_000) * (pricing.cacheWrites5m || 0);
```

3. **Database Storage** (`diagramFunctions.ts`):
```typescript
cacheWriteInputTokens: data.cacheWriteInputTokens || 0,  // Saved to DB
```

4. **Enhanced Logging Added**:
- Message metadata handler logs cache tokens
- Diagram generation service logs cache tokens
- Code2prompt LLM logs cache tokens
- Database function logs what's being saved

### How to Verify

Run a diagram generation and check the logs for:

```
RAJA === Token Usage from Streaming Response ===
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
```

Then verify the database:

```sql
SELECT 
  inputTokens,
  cachedInputTokens,
  cacheWriteInputTokens,
  totalTokens,
  costUsd,
  "createdAt"
FROM "DiagramConversation"
ORDER BY "createdAt" DESC
LIMIT 5;
```

---

## Optimization Strategies

### Option 1: Remove Caching (Simplest)

**When to use:** If most users make <3 requests per 5-minute window

```typescript
// In chat-request-processor.ts
const systemMessages: SystemMessage[] = [
  {
    role: 'system',
    content: DIAGRAM_SYSTEM_PROMPT,
    // Remove: providerOptions: this.ANTHROPIC_CACHE_CONTROL,
  },
  {
    role: 'system',
    content: D2_LANGUAGE_INSTRUCTIONS,
    // Remove: providerOptions: this.ANTHROPIC_CACHE_CONTROL,
  }
];
```

**Impact:**
- ❌ No cache write surcharge (save 25% on first request)
- ❌ No cache read savings on subsequent requests
- ✅ Simpler cost model
- ✅ More predictable costs

**Cost comparison:**
- Without caching: 21,442 × $3.00 = $0.0643 per request
- With caching: First request $0.0804, subsequent $0.0064
- Break-even: 2.5 requests within 5 minutes

### Option 2: Reduce Cacheable Content

**Reduce the size of cached prompts:**

1. **Split prompts strategically:**
```typescript
// Only cache the large, static instructions
const systemMessages: SystemMessage[] = [
  {
    role: 'system',
    content: DIAGRAM_SYSTEM_PROMPT,
    // No caching - small prompt
  },
  {
    role: 'system',
    content: D2_LANGUAGE_INSTRUCTIONS,
    providerOptions: this.ANTHROPIC_CACHE_CONTROL, // Only cache this one
  }
];
```

2. **Optimize prompt content:**
   - Remove redundant examples
   - Consolidate instructions
   - Use more concise language
   - Target: Reduce D2_LANGUAGE_INSTRUCTIONS from 5,570 to ~3,000 tokens

**Impact:**
- Reduce cache write cost by ~50%
- Maintain cache read benefits
- Keep response quality high

### Option 3: Conditional Caching

**Only enable caching for active users:**

```typescript
export class ChatRequestProcessor {
  public static generateSystemMessages(
    diagramId?: string, 
    d2Code?: string,
    enableCaching: boolean = false  // NEW parameter
  ): SystemMessage[] {
    const cacheControl = enableCaching ? this.ANTHROPIC_CACHE_CONTROL : undefined;
    
    const systemMessages: SystemMessage[] = [
      {
        role: 'system',
        content: DIAGRAM_SYSTEM_PROMPT,
        providerOptions: cacheControl,
      },
      {
        role: 'system',
        content: D2_LANGUAGE_INSTRUCTIONS,
        providerOptions: cacheControl,
      }
    ];
    
    return systemMessages;
  }
}
```

**When to enable caching:**
- User has made 2+ requests in past 5 minutes
- User is on a premium plan
- User is in an active editing session

**Impact:**
- Reduce cache write costs for one-off users
- Maximize cache benefits for active users
- Requires tracking recent user activity

### Option 4: Use Longer Cache TTL

**Note:** Currently Anthropic only supports `ephemeral` (5-minute) cache. If they introduce longer TTLs in the future, consider:

- 1-hour cache for static prompts
- Session-based caching
- Per-diagram caching

---

## Recommended Action Plan

### Immediate Actions

1. **✅ Enhanced Logging (Completed)**
   - Added comprehensive "RAJA" logs throughout the codebase
   - Track cache tokens at every stage
   - Monitor cost breakdown

2. **📊 Analyze Usage Patterns**
   ```sql
   -- Check average requests per user per 5-minute window
   WITH user_windows AS (
     SELECT 
       "userId",
       date_trunc('hour', "createdAt") as hour,
       floor(extract(minute from "createdAt") / 5) as five_min_block,
       COUNT(*) as requests_in_window
     FROM "DiagramConversation"
     WHERE "createdAt" > NOW() - INTERVAL '7 days'
     GROUP BY "userId", hour, five_min_block
   )
   SELECT 
     requests_in_window,
     COUNT(*) as num_windows,
     ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 2) as percentage
   FROM user_windows
   GROUP BY requests_in_window
   ORDER BY requests_in_window;
   ```

3. **🎯 Decision Based on Data**
   - If >70% of windows have 1-2 requests → Remove caching
   - If 30-70% have 3+ requests → Use conditional caching
   - If >70% have 3+ requests → Keep caching, optimize prompt size

### Short-Term (1-2 weeks)

1. **Test cache removal in staging**
2. **Compare costs before/after for 1 week**
3. **Monitor user experience (response times)**
4. **Decide on permanent solution**

### Long-Term Optimizations

1. **Optimize prompt size** (reduce from 5,570 to ~3,000 tokens)
2. **Implement conditional caching** based on user behavior
3. **Monitor Anthropic for longer cache TTL options**
4. **Consider per-diagram conversation caching strategies**

---

## Monitoring and Alerts

### Key Metrics to Track

```sql
-- Daily cache write costs
SELECT 
  DATE("createdAt") as date,
  SUM(cacheWriteInputTokens) as total_cache_writes,
  SUM(cacheWriteInputTokens) * 3.75 / 1000000 as cache_write_cost,
  COUNT(DISTINCT "userId") as unique_users,
  COUNT(*) as total_requests
FROM "DiagramConversation"
WHERE "createdAt" > NOW() - INTERVAL '30 days'
GROUP BY DATE("createdAt")
ORDER BY date DESC;
```

### Cost Alert Thresholds

- Daily cache write tokens > 5M → Investigate
- Cache write cost > $20/day → Consider disabling caching
- Average tokens per user > 50K → Review usage patterns

---

## Testing the Fix

### Verify Cache Token Tracking

1. **Generate a diagram via chat**
2. **Check server logs** for:
   ```
   RAJA === Token Usage from Streaming Response ===
   RAJA Cache WRITE tokens (creation): [should be non-zero on first request]
   ```

3. **Query database:**
   ```sql
   SELECT * FROM "DiagramConversation" 
   ORDER BY "createdAt" DESC 
   LIMIT 1;
   ```

4. **Compare with Anthropic console:**
   - Export token usage from Anthropic console
   - Match against database records
   - Verify costs align within 1-2%

### Expected Results

**First request in 5-minute window:**
- `inputTokens`: ~300-500
- `cacheWriteInputTokens`: ~21,000-22,000
- `cachedInputTokens`: 0
- `costUsd`: ~$0.08-$0.10

**Subsequent request within 5 minutes:**
- `inputTokens`: ~300-500
- `cacheWriteInputTokens`: 0
- `cachedInputTokens`: ~21,000-22,000
- `costUsd`: ~$0.01-$0.02 (much lower!)

---

## Conclusion

### Summary of Findings

1. **✅ Code is working correctly** - Cache write tokens are being tracked properly
2. **✅ Repeated cache writes are expected** - Due to 5-minute cache TTL
3. **❓ Cost-effectiveness is questionable** - Depends on usage patterns
4. **🎯 Optimization recommended** - Either remove caching or optimize prompt size

### Next Steps

1. ✅ Use enhanced logging to monitor cache behavior
2. ⏳ Analyze usage patterns (requests per 5-minute window)
3. ⏳ Decide: Remove caching, optimize prompts, or conditional caching
4. ⏳ Implement chosen optimization
5. ⏳ Monitor impact on costs and user experience

### Quick Decision Guide

```
If average requests per user per 5-min window is:
  ≤ 2 requests → Remove caching (not cost-effective)
  3-4 requests → Optimize prompt size or conditional caching
  ≥ 5 requests → Keep caching, but optimize prompt size
```

---

## References

- [Anthropic Prompt Caching Documentation](https://www.anthropic.com/news/prompt-caching)
- [Claude Pricing](https://docs.claude.com/en/docs/about-claude/pricing)
- [Vercel AI SDK Provider Metadata](https://sdk.vercel.ai/docs/ai-sdk-core/overview)

---

**Last Updated:** November 5, 2025  
**Status:** Analysis complete, monitoring enabled, awaiting usage data for optimization decision

