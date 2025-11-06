# Token Tracking Discrepancy Analysis

## Problem Summary

There's a **significant discrepancy** between Claude API reported usage and our database tracking:

### November 1, 2025 Comparison

**Claude API Reports:**
- Input tokens (no cache): 469,409
- Input tokens (cache write 5m): 898,406
- Input tokens (cache read): 1,323,382
- Output tokens: 271,945
- **Total Input: 2,691,197 tokens**
- **Total with Output: 2,963,142 tokens**
- **Cost: $9.47**

**Our Database:**
- Input tokens: 395,917
- Output tokens: 230,733
- **Total: 626,650 tokens**
- **Cost: $4.65**

**Missing:**
- ~2,295,492 input tokens (85% undercount)
- ~41,212 output tokens (15% undercount)
- **$4.82 in costs (51% undercount)**

---

## Root Causes

### 1. Cache Tokens NOT Tracked

The application is **ignoring cached input tokens** completely:

**Location: `src/lib/model-pricing.ts`**

```typescript
export function calculateLLMCost(
  modelName: string,
  inputTokens: number,      // ❌ Only counts non-cached input
  outputTokens: number
): CostCalculation {
  const pricing = getModelPricing(modelName);
  
  // ❌ Only using baseInputTokens rate
  const inputCost = (inputTokens / 1_000_000) * pricing.baseInputTokens;
  const outputCost = (outputTokens / 1_000_000) * pricing.outputTokens;
  const totalCost = inputCost + outputCost;
  
  return { inputCost, outputCost, totalCost, ... };
}
```

**What's Missing:**
- Cache write tokens (5m and 1h)
- Cache read tokens (hits)
- Different pricing tiers for each token type

### 2. AI SDK Provides Cache Data, But We Ignore It

The Vercel AI SDK **does provide** `cachedInputTokens`:

**Location: `src/lib/server/chat-response-service.ts:55`**
```typescript
onFinish: ({ usage }) => {
  console.log("Cached input tokens:", usage.cachedInputTokens);  // ✅ Logged but not used
  console.log("Input Tokens", usage.inputTokens);
  console.log("Output Tokens", usage.outputTokens);
}
```

**Location: `src/lib/server/message-metadata-handler.ts:57-58`**
```typescript
const costCalculation = calculateLLMCost(
  currentModel,
  part.totalUsage?.inputTokens || 0,        // ❌ Missing cache tokens
  part.totalUsage?.outputTokens || 0
);
```

### 3. Cost Calculation Missing Token Types

Claude API has **4 token types** with **different pricing**:

| Token Type | Rate (per MTok) | What We Track |
|------------|----------------|---------------|
| `input_no_cache` | $3.00 | ✅ YES |
| `input_cache_write_5m` | $3.75 | ❌ NO |
| `input_cache_read` | $0.30 | ❌ NO |
| `output` | $15.00 | ✅ YES |

Our pricing config **defines these rates** but **never uses them**:

```typescript
// src/lib/model-pricing.ts
'claude-sonnet-4': {
  baseInputTokens: 3,
  outputTokens: 15,
  cacheWrites5m: 3.75,    // ❌ Defined but unused
  cacheWrites1h: 6,       // ❌ Defined but unused
  cacheHits: 0.30         // ❌ Defined but unused
}
```

---

## Impact Analysis

### Token Undercounting

From the Claude API data for Nov 1:
- **Cache Write Tokens**: 898,406 (not tracked at all)
- **Cache Read Tokens**: 1,323,382 (not tracked at all)

This represents **82% of all input tokens** being completely ignored.

### Cost Undercounting

Correct calculation for Nov 1:
```
Input (no cache):     469,409 tokens × $3.00 / 1M = $1.41
Cache write (5m):     898,406 tokens × $3.75 / 1M = $3.37
Cache read:         1,323,382 tokens × $0.30 / 1M = $0.40
Output:               271,945 tokens × $15.00 / 1M = $4.08
Total: $9.26
```

Our tracking (assuming perfect input/output counts):
```
Input:  395,917 tokens × $3.00 / 1M = $1.19
Output: 230,733 tokens × $15.00 / 1M = $3.46
Total: $4.65
```

**Missing: $4.61 per day (50% of actual costs)**

---

## AI SDK Token Usage Structure

The Vercel AI SDK provides the following in `usage`:

```typescript
{
  inputTokens: number,          // Non-cached input tokens only
  outputTokens: number,         // Output tokens
  totalTokens: number,          // inputTokens + outputTokens (excludes cached!)
  cachedInputTokens?: number    // ⚠️ WE IGNORE THIS
}
```

**Problem**: We only use `inputTokens` and `outputTokens`, but Claude prompt caching adds **massive amounts** of cached input tokens that we completely miss.

---

## Affected Code Locations

### 1. Cost Calculation Function
**File**: `src/lib/model-pricing.ts:111-142`
- Only accepts `inputTokens` and `outputTokens`
- Doesn't handle cache token types

### 2. Message Metadata Handler
**File**: `src/lib/server/message-metadata-handler.ts:50-81`
- Extracts `part.totalUsage?.inputTokens` and `outputTokens`
- Ignores `part.totalUsage?.cachedInputTokens`

### 3. Diagram Generation Service
**File**: `src/lib/server/diagram-generation-service.ts:163-168`
- Only maps `inputTokens` and `outputTokens`
- Ignores `cachedInputTokens`

### 4. Chat Response Service
**File**: `src/lib/server/chat-response-service.ts:53-59`
- Logs `cachedInputTokens` but doesn't use it in calculations

### 5. API Route
**File**: `src/app/api/v1/diagrams/generate/route.ts:228-233`
- Calls `calculateLLMCost` without cache tokens

---

## Why This Matters

### Financial Impact
- **Underreporting costs by ~50%**: We're tracking $4.65 when actual is $9.47
- **Credit undercharging**: Users are being charged fewer credits than they should
- **Revenue loss**: If users are on prepaid credits, we're losing money

### Analytics Impact
- **Inaccurate usage metrics**: Dashboard shows wrong token counts
- **Poor capacity planning**: Can't predict infrastructure costs
- **Misleading reports**: Conversation analytics are completely wrong

### User Impact
- If we fix this, users will suddenly see **double the credits consumed**
- Need to communicate this carefully
- May need to grandfather existing users or provide credit adjustment

---

## Solution Approach

### Phase 1: Update Cost Calculation (Core Fix)

1. **Update `calculateLLMCost` signature**:
   ```typescript
   calculateLLMCost(
     modelName: string,
     inputTokens: number,
     outputTokens: number,
     cachedInputTokens?: number,      // NEW
     cacheWriteTokens?: number        // NEW (if AI SDK provides)
   )
   ```

2. **Implement proper cost calculation**:
   ```typescript
   const inputCost = (inputTokens / 1_000_000) * pricing.baseInputTokens;
   const cacheCost = (cachedInputTokens / 1_000_000) * pricing.cacheHits;
   const outputCost = (outputTokens / 1_000_000) * pricing.outputTokens;
   const totalCost = inputCost + cacheCost + outputCost;
   ```

### Phase 2: Update All Callers

1. **Message Metadata Handler**: Extract and pass `cachedInputTokens`
2. **Diagram Generation Service**: Include cache tokens in usage
3. **API Routes**: Pass cache tokens to cost calculator
4. **Database Schema**: Add `cachedInputTokens` column to `DiagramConversation`

### Phase 3: Testing & Validation

1. **Add debug logging**: Log all token types separately
2. **Compare with Claude API**: Export for same day, verify match
3. **Test with mock data**: Ensure calculations are correct
4. **Validate pricing**: Confirm rates match Claude's current pricing

### Phase 4: Migration & Communication

1. **Add column to track cache tokens** (optional, for visibility)
2. **Update documentation** to explain token types
3. **Communicate to users** about more accurate tracking
4. **Monitor credit consumption** after fix

---

## Troubleshooting Steps

### 1. Add Comprehensive Debug Logging

Add to all LLM call sites:
```typescript
console.log("RAJA === Full Token Usage ===");
console.log("Input tokens (no cache):", usage.inputTokens);
console.log("Cached input tokens:", usage.cachedInputTokens);
console.log("Output tokens:", usage.outputTokens);
console.log("Total tokens:", usage.totalTokens);
console.log("RAJA === Cost Breakdown ===");
console.log("Input cost:", inputCost);
console.log("Cache cost:", cacheCost);
console.log("Output cost:", outputCost);
console.log("Total cost:", totalCost);
```

### 2. Export and Compare Daily

Create a script to:
1. Export daily totals from database
2. Compare with Claude API export
3. Calculate percentage difference
4. Alert if difference > 5%

### 3. Verify AI SDK Behavior

Check what the AI SDK actually provides:
```typescript
const result = await streamText({ ... });
result.onFinish(({ usage }) => {
  console.log("RAJA AI SDK usage object:", JSON.stringify(usage, null, 2));
});
```

### 4. Validate Pricing Rates

Confirm rates match Claude's current pricing:
- https://www.anthropic.com/pricing
- Check for any rate changes
- Verify cache pricing is correct

---

## Priority: HIGH 🚨

This is a **critical financial tracking issue** that:
- Underreports costs by 50%
- Undercharges users
- Provides inaccurate analytics
- Could lead to financial losses

**Recommendation**: Fix immediately and validate against Claude API exports.

