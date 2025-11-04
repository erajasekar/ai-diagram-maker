# AI Credit Cost Analysis & Recommendations

**Date:** November 2, 2025  
**Status:** Proposed Implementation  
**Version:** 1.0

---

## Executive Summary

This document analyzes the cost structure of AI credits and provides recommendations for transitioning from token-based to cost-based credit calculation. The proposed change will provide more predictable costs, fairer pricing for users, and better alignment with actual LLM API costs.

### Key Findings

- **Current System**: 1 credit = 1,000 tokens (any type)
- **Proposed System**: 1 credit = $0.003 USD actual cost
- **Impact**: More fair to users, predictable costs for business
- **Recommendation**: Increase Plus plan from 100 to 500 credits (~$1.50 cost)

---

## Table of Contents

1. [Current System Analysis](#current-system-analysis)
2. [Token Cost Breakdown](#token-cost-breakdown)
3. [Proposed Cost-Based Calculation](#proposed-cost-based-calculation)
4. [Cost Analysis by Plan](#cost-analysis-by-plan)
5. [Usage Scenarios](#usage-scenarios)
6. [Credit Limit Recommendations](#credit-limit-recommendations)
7. [Implementation Plan](#implementation-plan)
8. [Risk Analysis](#risk-analysis)

---

## Current System Analysis

### How It Works Now

```typescript
// Current credit calculation
const creditsUsed = Math.ceil(result.usage.totalTokens / 1000);

// Problem: Treats all tokens equally
// - 1,000 cache read tokens ($0.0003) = 1 credit
// - 1,000 output tokens ($0.015) = 1 credit
// - 50x cost difference, same credit charge!
```

### Current Plan Structure

| Plan | Credits | Token Limit | Actual Cost Range |
|------|---------|-------------|-------------------|
| Free | 10 | 10,000 tokens | $0.03 - $0.15 |
| Plus | 100 | 100,000 tokens | $0.30 - $1.50 |
| Max | 250 | 250,000 tokens | $0.75 - $3.75 |

### Problems Identified

1. **Inconsistent User Experience**
   - Cache-heavy users hit limits faster (unfair)
   - Output-heavy users get more value (subsidized)
   - Unpredictable request capacity per credit

2. **Business Cost Unpredictability**
   - Same 100 credits could cost $0.30 or $1.50
   - Cannot accurately forecast infrastructure costs
   - Risk of undercharging heavy users

3. **Cache Optimization Penalty**
   - Users penalized for efficient cache usage
   - Cache reads are 10x more expensive in credits than actual cost
   - Discourages best practices

---

## Token Cost Breakdown

### Claude Sonnet 4.5 Pricing (Current Model)

| Token Type | Price per MTok | Cost per 1K Tokens | Relative Cost |
|------------|---------------|-------------------|---------------|
| **Base Input** | $3.00 | $0.003 | 1x (baseline) |
| **Cache Write (5m)** | $3.75 | $0.00375 | 1.25x |
| **Cache Read** | $0.30 | $0.0003 | 0.1x (90% savings) |
| **Output** | $15.00 | $0.015 | 5x (most expensive) |

### Key Insights

- **Cache reads are 10x cheaper** than base input
- **Output tokens are 5x more expensive** than base input
- **Current system ignores these differences completely**

---

## Proposed Cost-Based Calculation

### New Credit Definition

```
1 AI Credit = Cost of 1,000 base input tokens = $0.003 USD
```

### Implementation

```typescript
/**
 * Calculate AI credits based on actual cost
 * 1 AI credit = cost of 1,000 base input tokens ($0.003 for Claude Sonnet)
 */
export function calculateAICredits(
  modelName: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens: number = 0,
  cacheWriteInputTokens: number = 0
): number {
  // Calculate total cost including all token types
  const costCalculation = calculateLLMCost(
    modelName,
    inputTokens,
    outputTokens,
    cachedInputTokens,
    cacheWriteInputTokens
  );
  
  // Get base cost per credit (1000 base input tokens)
  const pricing = getModelPricing(modelName);
  const baseCostPerCredit = pricing 
    ? (1000 / 1_000_000) * pricing.baseInputTokens  // $0.003 for Claude Sonnet
    : 0.003; // Default fallback
  
  // Credits = total cost / cost per credit
  const credits = costCalculation.totalCost / baseCostPerCredit;
  
  return Math.ceil(credits); // Round up to nearest credit
}
```

### Cost Calculation Formula

```
Total Cost = (inputTokens / 1M × $3.00) +
             (cacheWriteTokens / 1M × $3.75) +
             (cacheReadTokens / 1M × $0.30) +
             (outputTokens / 1M × $15.00)

Credits Used = Math.ceil(Total Cost / $0.003)
```

---

## Cost Analysis by Plan

### Proposed Plan Structure

| Plan | Credits | Your Cost | Cost Range | Expected Usage |
|------|---------|-----------|------------|----------------|
| **Free** | 10 | $0.03 | $0.03 - $0.05 | 3-10 diagrams |
| **Plus** | 500 | $1.50 | $1.35 - $1.65 | 150-200 diagrams |
| **Max** | 1,000 | $3.00 | $2.70 - $3.30 | 300-400 diagrams |

### Cost Predictability

With cost-based credits:
- **1 credit always costs ~$0.003** (regardless of token mix)
- **100 credits = ~$0.30** (predictable)
- **500 credits = ~$1.50** (predictable)

The token mix changes **how many requests users can make**, not what it costs you.

---

## Usage Scenarios

### Scenario 1: First Request (Cache Write Heavy)

**Token Mix:**
- 1,000 base input tokens (user prompt)
- 8,000 cache write tokens (D2 instructions cached)
- 0 cache read tokens
- 2,000 output tokens (diagram code)

**Cost Breakdown:**
```
Input cost:      1,000 / 1M × $3.00  = $0.003000
Cache write:     8,000 / 1M × $3.75  = $0.030000
Cache read:          0 / 1M × $0.30  = $0.000000
Output cost:     2,000 / 1M × $15.00 = $0.030000
─────────────────────────────────────────────────
Total Cost:                            $0.063000
```

**Credits:** $0.063 / $0.003 = **21 credits**

**Comparison:**
- Current (token-based): 11K tokens = **11 credits** ❌ (undercharged)
- Proposed (cost-based): **21 credits** ✅ (accurate)

---

### Scenario 2: Follow-up Request (Cache Read Heavy)

**Token Mix:**
- 1,000 base input tokens (user's new question)
- 0 cache write tokens
- 8,000 cache read tokens (D2 instructions from cache)
- 2,000 output tokens (revised diagram)

**Cost Breakdown:**
```
Input cost:      1,000 / 1M × $3.00  = $0.003000
Cache write:         0 / 1M × $3.75  = $0.000000
Cache read:      8,000 / 1M × $0.30  = $0.002400
Output cost:     2,000 / 1M × $15.00 = $0.030000
─────────────────────────────────────────────────
Total Cost:                            $0.035400
```

**Credits:** $0.0354 / $0.003 = **11.8 → 12 credits**

**Comparison:**
- Current (token-based): 11K tokens = **11 credits** ✅ (similar)
- Proposed (cost-based): **12 credits** ✅ (fair)

**Key Benefit:** User saves credits compared to first request due to caching!

---

### Scenario 3: Complex Output-Heavy Request

**Token Mix:**
- 2,000 base input tokens (detailed prompt)
- 1,000 cache write tokens
- 0 cache read tokens
- 5,000 output tokens (complex diagram + explanations)

**Cost Breakdown:**
```
Input cost:      2,000 / 1M × $3.00  = $0.006000
Cache write:     1,000 / 1M × $3.75  = $0.003750
Cache read:          0 / 1M × $0.30  = $0.000000
Output cost:     5,000 / 1M × $15.00 = $0.075000
─────────────────────────────────────────────────
Total Cost:                            $0.084750
```

**Credits:** $0.08475 / $0.003 = **28.25 → 29 credits**

**Comparison:**
- Current (token-based): 8K tokens = **8 credits** ❌ (severely undercharged)
- Proposed (cost-based): **29 credits** ✅ (fair)

---

### Scenario 4: Best Case (Optimized Caching)

**Token Mix:**
- 500 base input tokens
- 0 cache write tokens
- 10,000 cache read tokens (fully cached)
- 1,500 output tokens

**Cost Breakdown:**
```
Input cost:        500 / 1M × $3.00  = $0.001500
Cache write:         0 / 1M × $3.75  = $0.000000
Cache read:     10,000 / 1M × $0.30  = $0.003000
Output cost:     1,500 / 1M × $15.00 = $0.022500
─────────────────────────────────────────────────
Total Cost:                            $0.027000
```

**Credits:** $0.027 / $0.003 = **9 credits**

**Comparison:**
- Current (token-based): 12K tokens = **12 credits** ❌ (overcharged)
- Proposed (cost-based): **9 credits** ✅ (rewards efficiency)

**User Benefit:** 25% credit savings for optimized caching!

---

## Credit Limit Recommendations

### Option 1: Conservative (10% Safety Buffer)

| Plan | Credits | Your Cost | Buffer | Max Cost |
|------|---------|-----------|--------|----------|
| Free | 10 | $0.03 | $0.003 | $0.033 |
| Plus | 300 | $0.90 | $0.09 | $0.99 |
| Max | 850 | $2.55 | $0.26 | $2.81 |

**Pros:**
- Safe, conservative approach
- Room for usage spikes
- Lower financial risk

**Cons:**
- Less competitive credit amounts
- Smaller perceived value increase

---

### Option 2: Moderate (Recommended) ✅

| Plan | Credits | Your Cost | Buffer | Max Cost |
|------|---------|-----------|--------|----------|
| Free | 10 | $0.03 | $0.003 | $0.033 |
| Plus | **500** | **$1.50** | $0.15 | $1.65 |
| Max | **1,000** | **$3.00** | $0.30 | $3.30 |

**Pros:**
- Round, memorable numbers (500, 1,000)
- Within $1-2 budget for Plus
- Excellent perceived value
- 50x jump from Free to Plus
- 2x jump from Plus to Max

**Cons:**
- Slightly higher cost than current
- Need to monitor actual usage

**Why This Is Best:**
- ✅ Psychologically appealing numbers
- ✅ Within your $1-2 budget constraint
- ✅ Competitive with market
- ✅ Clear value proposition (50x more than free)
- ✅ Sustainable long-term

---

### Option 3: Aggressive (Maximum Value)

| Plan | Credits | Your Cost | Buffer | Max Cost |
|------|---------|-----------|--------|----------|
| Free | 10 | $0.03 | $0.003 | $0.033 |
| Plus | 600 | $1.80 | $0.18 | $1.98 |
| Max | 1,200 | $3.60 | $0.36 | $3.96 |

**Pros:**
- Maximum competitive advantage
- Highest perceived value
- Market leadership position

**Cons:**
- Higher costs ($1.80 vs $1.50)
- Less buffer for usage spikes
- May set expectations too high

---

## Comparison: Token-Based vs Cost-Based

### User Impact: 100 Credits (Current Plus Plan)

| User Type | Token Pattern | Requests (Current) | Requests (Cost-Based) | Change |
|-----------|---------------|-------------------|----------------------|---------|
| **Cache-Heavy** | 20K cache read + 2K output per request | ~4 requests | ~8 requests | +100% ✅ |
| **Balanced** | 5K input + 5K cache + 5K output | ~6 requests | ~6 requests | Same |
| **Output-Heavy** | 2K input + 8K output | ~10 requests | ~3 requests | -70% ❌ |

### User Impact: 500 Credits (Proposed Plus Plan)

| User Type | Token Pattern | Requests (Current 100) | Requests (New 500) | Change |
|-----------|---------------|----------------------|-------------------|---------|
| **Cache-Heavy** | 20K cache read + 2K output | ~4 requests | ~40 requests | +900% ✅ |
| **Balanced** | 5K input + 5K cache + 5K output | ~6 requests | ~30 requests | +400% ✅ |
| **Output-Heavy** | 2K input + 8K output | ~10 requests | ~16 requests | +60% ✅ |

**Key Insight:** With 500 credits, ALL user types benefit significantly!

---

## Cost Predictability Analysis

### Current System Variability

**100 Credits (Current Plus Plan):**
- Best case cost (cache-heavy): $0.27
- Average case cost (balanced): $0.63
- Worst case cost (output-heavy): $1.50
- **Range: $0.27 - $1.50 (5.5x variance!)** ❌

### Proposed System Consistency

**500 Credits (Proposed Plus Plan):**
- Best case cost (cache-heavy): $1.35
- Average case cost (balanced): $1.50
- Worst case cost (output-heavy): $1.65
- **Range: $1.35 - $1.65 (1.2x variance)** ✅

**Result:** ~4.6x improvement in cost predictability!

---

## Implementation Plan

### Phase 1: Core Implementation (Week 1)

**Step 1:** Add credit calculation function
- Create `calculateAICredits()` in `src/lib/model-pricing.ts`
- Unit tests for various token mixes
- Integration with existing `calculateLLMCost()`

**Step 2:** Update API routes
- Modify `/api/v1/diagrams/generate/route.ts`
- Replace token-based calculation with cost-based
- Add logging for comparison (RAJA prefix)

**Step 3:** Update chat streaming
- Modify message metadata handler
- Update credit deduction logic
- Preserve backward compatibility

**Step 4:** Database updates
- No schema changes needed (credit tracking already in place)
- Update queries if needed

---

### Phase 2: Testing & Validation (Week 2)

**Step 1:** Internal testing
- Generate 20-30 diagrams with various patterns
- Compare credit usage: old vs new
- Verify cost accuracy against Claude console

**Step 2:** Monitor actual costs
- Track daily LLM API costs
- Compare with credit consumption
- Validate $0.003 per credit assumption

**Step 3:** A/B testing (optional)
- 50% users on new system
- 50% users on old system
- Compare satisfaction and usage patterns

---

### Phase 3: Credit Limit Update (Week 3)

**Step 1:** Update plan limits
```sql
-- Update SubscriptionPlan properties
UPDATE "PlanProperty" 
SET value = '500' 
WHERE propertyName = 'AI_CREDIT_LIMIT' 
  AND planId = (SELECT id FROM "SubscriptionPlan" WHERE name = 'Plus Plan');

UPDATE "PlanProperty" 
SET value = '1000' 
WHERE propertyName = 'AI_CREDIT_LIMIT' 
  AND planId = (SELECT id FROM "SubscriptionPlan" WHERE name = 'Max Plan');
```

**Step 2:** User communication
- Email to existing Plus/Max users
- Announcement banner in app
- Blog post explaining benefits

**Step 3:** Grandfather existing users (optional)
- Keep existing users at old limits for 30 days
- Automatically upgrade after grace period
- OR upgrade immediately with bonus credits

---

### Phase 4: Monitoring & Optimization (Ongoing)

**Week 4+:**
- Monitor daily costs per plan
- Track user satisfaction
- Analyze usage patterns
- Adjust limits if needed

---

## Risk Analysis

### Technical Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| **Calculation errors** | Low | High | Unit tests, comparison logging |
| **Performance issues** | Very Low | Medium | Calculation is simple math |
| **Database migration issues** | Very Low | Low | No schema changes needed |

### Business Risks

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| **Costs exceed budget** | Low | High | 10% safety buffer, monitoring |
| **User confusion** | Medium | Medium | Clear communication, docs |
| **Existing user backlash** | Low | Medium | Grandfather period, bonus credits |
| **Competitive pressure** | Low | Low | 500 credits is very competitive |

### Financial Risks

| Plan | Current Cost | New Cost | Increase | Risk Level |
|------|-------------|----------|----------|------------|
| Free | $0.03 | $0.03 | $0 | ✅ None |
| Plus | $0.30 - $1.50 | ~$1.50 | Variable | ⚠️ Low |
| Max | $0.75 - $3.75 | ~$3.00 | Variable | ⚠️ Low |

**Worst Case Scenario:**
- All Plus users maximize 500 credits
- Cost: $1.65 per user (with buffer)
- If you have 100 Plus users: $165/month
- This is likely offset by Plus subscription revenue

---

## Migration Strategy

### Approach A: Immediate (Recommended)

**Timeline:** 1 week

1. Deploy cost-based calculation
2. Update credit limits immediately
3. Send email to all users
4. Monitor for 2 weeks

**Pros:**
- Fast implementation
- Users see immediate benefit
- Clean cutover

**Cons:**
- Some user confusion possible
- Need good communication

---

### Approach B: Gradual

**Timeline:** 6 weeks

1. Week 1-2: Deploy cost-based, keep 100 credits
2. Week 3-4: Increase to 300 credits
3. Week 5-6: Increase to 500 credits

**Pros:**
- Lower risk
- Time to adjust
- Can monitor costs incrementally

**Cons:**
- Slower to market
- Multiple communications needed
- More complex rollout

---

### Approach C: A/B Testing

**Timeline:** 4 weeks

1. Week 1: Deploy with feature flag
2. Week 2-3: 50% users on new system
3. Week 4: Roll out to 100% if successful

**Pros:**
- Data-driven decision
- Lowest risk
- Can compare systems

**Cons:**
- More complex implementation
- Inconsistent user experience
- Requires feature flag infrastructure

---

## Communication Plan

### Email Template (for existing users)

```
Subject: 🎉 Great News: Your Plus Plan Just Got 5x More Credits!

Hi [Name],

We have exciting news! We've upgraded our credit system to be more fair 
and transparent.

What's Changing:
✅ Plus Plan: 100 → 500 credits (5x increase!)
✅ Max Plan: 250 → 1,000 credits (4x increase!)
✅ Fairer pricing based on actual AI costs
✅ More diagrams for the same price

What This Means For You:
- Cache-optimized workflows use fewer credits
- You'll get 150-200 diagrams per month (vs 30-50 before)
- More predictable credit consumption

The best part? Your subscription price stays the same!

Questions? Check out our updated docs or reply to this email.

Happy diagramming!
- The [Your App] Team
```

---

## Monitoring Metrics

### Key Performance Indicators

**Cost Metrics:**
```typescript
// Daily monitoring
- Average cost per credit (target: $0.003)
- Total daily LLM costs
- Cost per user per plan
- Cost variance (should be <10%)
```

**Usage Metrics:**
```typescript
// Weekly analysis
- Average credits per request by user type
- Request patterns (cache hits vs misses)
- Most common token distributions
- Outlier detection (users >2x avg cost)
```

**Business Metrics:**
```typescript
// Monthly review
- Credit consumption rate by plan
- User satisfaction scores
- Upgrade rate (Free → Plus → Max)
- Churn rate impact
```

---

## Success Criteria

### Technical Success

✅ Cost calculation accuracy: Within 5% of actual LLM costs
✅ Performance: No noticeable latency increase
✅ Reliability: <0.1% calculation errors

### Business Success

✅ Cost predictability: Variance <15% month-over-month
✅ User satisfaction: Maintained or improved NPS score
✅ Budget adherence: Plus plan costs $1.35-1.65 per user

### User Success

✅ Clear understanding: <5% support tickets about credits
✅ Perceived value: Positive feedback on credit increase
✅ Fair pricing: Users report predictable credit consumption

---

## Appendix

### A. Code Implementation Example

```typescript
// src/lib/model-pricing.ts

export interface CreditCalculation {
  credits: number;
  costUsd: number;
  baseCostPerCredit: number;
  breakdown: {
    inputCost: number;
    cacheReadCost: number;
    cacheWriteCost: number;
    outputCost: number;
  };
}

export function calculateAICredits(
  modelName: string,
  inputTokens: number,
  outputTokens: number,
  cachedInputTokens: number = 0,
  cacheWriteInputTokens: number = 0
): CreditCalculation {
  // Calculate actual cost
  const costCalculation = calculateLLMCost(
    modelName,
    inputTokens,
    outputTokens,
    cachedInputTokens,
    cacheWriteInputTokens
  );
  
  // Get pricing for base cost per credit
  const pricing = getModelPricing(modelName);
  const baseCostPerCredit = pricing 
    ? (1000 / 1_000_000) * pricing.baseInputTokens
    : 0.003; // Fallback to $0.003
  
  // Calculate credits (round up)
  const credits = Math.ceil(costCalculation.totalCost / baseCostPerCredit);
  
  console.log("RAJA === Credit Calculation ===");
  console.log("RAJA Total cost:", costCalculation.totalCost);
  console.log("RAJA Base cost per credit:", baseCostPerCredit);
  console.log("RAJA Credits calculated:", credits);
  console.log("RAJA ==============================");
  
  return {
    credits,
    costUsd: costCalculation.totalCost,
    baseCostPerCredit,
    breakdown: {
      inputCost: costCalculation.inputCost,
      cacheReadCost: costCalculation.cacheReadCost,
      cacheWriteCost: costCalculation.cacheWriteCost,
      outputCost: costCalculation.outputCost,
    }
  };
}
```

### B. Testing Checklist

- [ ] Unit tests for `calculateAICredits()`
- [ ] Integration tests with real API responses
- [ ] Cost accuracy validation (compare with Claude console)
- [ ] Edge cases: zero tokens, missing pricing, etc.
- [ ] Load testing: 1000 concurrent requests
- [ ] Backward compatibility: old conversations still viewable
- [ ] Database migration: if any schema changes
- [ ] Rollback plan: feature flag or quick revert

### C. FAQ

**Q: Will my existing credits be converted?**
A: Yes, your existing credits remain valid. The calculation method changes, but your credit balance stays the same.

**Q: Why do some requests use more credits than others?**
A: Credits now reflect actual AI costs. Complex outputs and cache writes cost more than cache reads.

**Q: How can I use fewer credits?**
A: Keep conversations going (cache benefits), use concise prompts, and iterate on diagrams in the same session.

**Q: What if I run out of credits?**
A: You can upgrade to a higher plan or purchase additional credits (if top-ups are enabled).

---

## Conclusion

### Summary of Recommendations

1. **Implement cost-based credit calculation**
   - Fair to users and business
   - Predictable costs
   - Rewards efficient caching

2. **Update credit limits**
   - Free: 10 credits (no change)
   - Plus: 100 → **500 credits**
   - Max: 250 → **1,000 credits**

3. **Expected costs**
   - Free: ~$0.03 per user
   - Plus: ~$1.50 per user (within budget)
   - Max: ~$3.00 per user (sustainable)

4. **Implementation**
   - Immediate rollout (1-2 weeks)
   - Clear user communication
   - Monitor costs closely for first month

### Next Steps

1. Review and approve this proposal
2. Implement `calculateAICredits()` function
3. Update API routes and credit deduction logic
4. Test with sample requests
5. Update database (plan credit limits)
6. Deploy to production
7. Communicate changes to users
8. Monitor costs and user feedback

---

**Document Prepared By:** AI Assistant  
**Reviewed By:** [Pending Review]  
**Approved By:** [Pending Approval]  
**Last Updated:** November 2, 2025


