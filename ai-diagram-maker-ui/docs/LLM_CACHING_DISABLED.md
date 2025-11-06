# LLM Caching Disabled - Decision Documentation

## Current Status

**LLM Prompt Caching is DISABLED by default** (as of November 5, 2025)

## Environment Variable

```bash
LLM_CACHING_ENABLED=false  # Default value
```

To enable caching (not recommended):
```bash
LLM_CACHING_ENABLED=true
```

## Why Caching is Disabled

### Primary Reason: Inaccurate Cost Calculation

The application's cost calculation system is **not reliable enough** to accurately track and bill for Anthropic's prompt caching feature. While we've implemented tracking for cache tokens (both reads and writes), there remain challenges in ensuring 100% accuracy.

### Cost Calculation Complexity

Anthropic's prompt caching involves three distinct token types with different pricing:

| Token Type | Price per MTok | Relative Cost |
|------------|---------------|---------------|
| **Base Input** | $3.00 | 1x (baseline) |
| **Cache Write (5m)** | $3.75 | 1.25x (25% premium) |
| **Cache Read** | $0.30 | 0.1x (90% savings) |

**The Challenge:**
- Cache behavior is non-deterministic and depends on various factors
- Cache hit rates vary significantly based on request patterns
- Cache expiration (5-minute or 1-hour TTL) adds complexity
- Provider metadata extraction from the AI SDK can be inconsistent
- Cost calculations may not perfectly align with Claude Console reports

### Historical Context

We previously had a **70% undercount** of costs because cache write tokens weren't being tracked (see `CACHE_TOKEN_TRACKING_FIX.md`). While this has been fixed, the complexity of accurately calculating costs in real-time for a feature with variable cache hit rates makes it risky to enable by default.

### Risk Assessment

**If caching is enabled with inaccurate cost tracking:**
- Users might be undercharged → Revenue loss for the business
- Users might be overcharged → Poor user experience and trust issues
- Credit deductions may not match actual API costs
- Financial reporting becomes unreliable

**With caching disabled:**
- ✅ Cost calculations are straightforward and accurate
- ✅ Predictable token usage and pricing
- ✅ No risk of cache-related billing discrepancies
- ✅ Users pay exactly for what they use
- ✅ Aligns with actual API costs from Claude Console
- ⚠️ Slightly higher API costs per request (~25% more on repeated similar prompts)

## Cost Impact of Disabling Caching

### Without Caching
Every request sends full system prompts:
- System prompt: ~2,000 tokens @ $3.00/MTok = $0.006
- D2 instructions: ~6,000 tokens @ $3.00/MTok = $0.018
- User message: ~500 tokens @ $3.00/MTok = $0.0015
- **Total input cost per request: ~$0.026**

### With Caching (Theoretical)
First request (cache write):
- Total: ~8,500 tokens @ $3.75/MTok = $0.032 (25% premium)

Subsequent requests within 5 minutes (cache hit):
- Cached: ~8,000 tokens @ $0.30/MTok = $0.0024 (90% savings)
- New: ~500 tokens @ $3.00/MTok = $0.0015
- **Total: ~$0.004 per request**

### Reality Check
- Cache hits require requests within 5 minutes
- User conversation patterns are often sporadic
- Cache writes cost MORE than regular input
- Net savings depend on cache hit rate
- For low cache hit rates, **caching can actually cost MORE**

## Implementation Details

### Code Location
The caching logic is controlled in:
```
src/lib/server/chat-request-processor.ts
```

### How It Works

```typescript
private static isCachingEnabled(): boolean {
  return config.features.llmCachingEnabled;
}

public static generateSystemMessages(
  diagramId?: string, 
  d2Code?: string
): SystemMessage[] {
  const cachingEnabled = this.isCachingEnabled();
  const cacheOptions = cachingEnabled ? this.ANTHROPIC_CACHE_CONTROL : undefined;
  
  const systemMessages: SystemMessage[] = [
    {
      role: 'system' as const,
      content: DIAGRAM_SYSTEM_PROMPT,
      providerOptions: cacheOptions,  // Only applied if caching enabled
    },
    // ... more system messages
  ];
  
  return systemMessages;
}
```

When `LLM_CACHING_ENABLED=false`:
- `providerOptions` is set to `undefined`
- No `cacheControl` headers are sent to Anthropic
- All tokens are billed as regular input tokens
- Cost calculation is straightforward and accurate

## Future Recommendations

### Option 1: Third-Party Cost Estimation Libraries

Consider integrating a third-party library specifically designed for LLM cost estimation:

**Potential Libraries:**
- [LangChain Callbacks](https://python.langchain.com/docs/modules/callbacks/) - Built-in cost tracking
- [PromptLayer](https://promptlayer.com/) - LLM observability with cost tracking
- [Helicone](https://www.helicone.ai/) - LLM monitoring and cost management
- [LangFuse](https://langfuse.com/) - LLM engineering platform with cost tracking
- [Lunary](https://lunary.ai/) - LLM monitoring and analytics

**Benefits:**
- ✅ Battle-tested cost calculation logic
- ✅ Regular updates for pricing changes
- ✅ Built-in monitoring and analytics
- ✅ Support for multiple LLM providers
- ✅ Real-time cost tracking and alerts

### Option 2: Enhanced Internal Cost Tracking

If maintaining an internal solution:

1. **Implement comprehensive logging**
   - Log all provider metadata
   - Track cache behavior patterns
   - Monitor discrepancies with Claude Console

2. **Add cost reconciliation**
   - Daily/weekly comparison with Claude Console reports
   - Automated alerts for cost mismatches
   - Adjustment mechanisms for corrections

3. **Build validation suite**
   - Unit tests for all token type combinations
   - Integration tests with real API responses
   - Cost calculation accuracy tests

4. **Implement safety margins**
   - Add buffer to cache cost calculations (e.g., 10% safety margin)
   - Conservative credit deductions
   - Regular audits and reconciliation

### Option 3: Hybrid Approach

- Use third-party library for cost **estimation**
- Maintain internal tracking for **billing**
- Compare both systems for validation
- Only enable caching when both systems align within acceptable threshold

## Migration Path

If/when re-enabling caching:

### Phase 1: Validation (2-4 weeks)
1. Enable caching for internal testing only
2. Compare tracked costs with Claude Console reports
3. Measure cache hit rates and effectiveness
4. Validate cost calculation accuracy

### Phase 2: Limited Rollout (2-4 weeks)
1. Enable for a small percentage of users (5-10%)
2. Monitor cost calculations closely
3. Gather cache performance metrics
4. Compare actual vs. calculated costs

### Phase 3: Full Rollout
1. Only proceed if cost accuracy > 98%
2. Implement automated monitoring
3. Set up alerts for cost discrepancies
4. Document operational procedures

## Related Documentation

- `CACHE_TOKEN_TRACKING_FIX.md` - Historical fix for cache token tracking
- `TOKEN_TRACKING_DISCREPANCY_ANALYSIS.md` - Token tracking issues
- `AI_CREDIT_COST_ANALYSIS.md` - Credit calculation system
- `COST_BASED_CREDIT_IMPLEMENTATION.md` - Cost-based credit implementation

## Summary

**Caching is disabled by default because cost calculation accuracy is more important than potential cost savings.**

The application prioritizes:
1. **Accurate billing** over cost optimization
2. **User trust** over marginal savings
3. **Financial predictability** over performance gains

When cost tracking becomes reliable (either through third-party libraries or enhanced internal validation), caching can be safely re-enabled.

---

**Configuration File:** `src/lib/config.ts`  
**Environment Variable:** `LLM_CACHING_ENABLED` (default: `false`)  
**Last Updated:** November 5, 2025

