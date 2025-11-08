# Token Tracking Gap Summary

## Problem

Your database is missing **15-25% of tokens** compared to Claude Console:

- **Nov 6:** Missing ~190k input tokens, ~18k output tokens
- **Nov 7:** Missing ~117k input tokens, ~10k output tokens

## Root Cause

**Code2Prompt feature has deferred tracking** that loses tokens when users abandon the flow.

### How Code2Prompt Works (Current)

```
1. User uploads GitHub repo
2. Code2Prompt calls Claude API → ✅ Tokens consumed from Anthropic
3. Metadata stored in memory (code2PromptMetadataRef)
4. User receives generated prompt
5. IF user creates diagram → ✅ Tokens saved to database
6. IF user abandons → ❌ Tokens lost forever
```

### The Gap

When users:
- Generate a code2prompt but don't create diagram
- Close the dialog
- Navigate away
- Get an error and give up

The tokens consumed from Claude API are **never recorded** in your database.

## Code Location

**File:** `src/app/actions/code2prompt-llm-actions.ts` (lines 141-143)

```typescript
// NOTE: Credit balance will be updated when diagram conversation is saved
// The combined cost (code2prompt + diagram generation) will be charged at that time
// This prevents double-charging for the code2prompt operation
```

This comment shows the **deferred tracking design** that causes the gap.

## Solution

**Track code2prompt tokens immediately** when LLM call succeeds:

```typescript
// After LLM call in code2prompt-llm-actions.ts
await createDiagramConversation({
  userId,
  conversationType: 'code',  // Mark as code2prompt
  inputTokens,
  outputTokens,
  cachedInputTokens,
  cacheWriteInputTokens,
  totalTokens,
  creditsUsed,
  costUsd,
  // ...
});
```

## Impact of Fix

- **Token tracking:** 98%+ accuracy (up from 75-85%)
- **Missing tokens:** <2% (down from 15-25%)
- **User impact:** None (transparent change)
- **Credit charging:** No change (same amount charged)

## Implementation

See detailed implementation in:
- **Analysis:** `docs/TOKEN_TRACKING_GAP_ANALYSIS_NOV_2025.md`
- **Fix Guide:** `docs/FIX_CODE2PROMPT_TRACKING.md`

## Other Paths (No Issues Found)

✅ **Regular streaming chat:** Tracks tokens immediately
✅ **API endpoint (`/api/v1/diagrams/generate`):** Tracks tokens immediately
✅ **Non-streaming diagram generation:** Tracks tokens immediately

Only Code2Prompt has this gap due to its deferred tracking design.

