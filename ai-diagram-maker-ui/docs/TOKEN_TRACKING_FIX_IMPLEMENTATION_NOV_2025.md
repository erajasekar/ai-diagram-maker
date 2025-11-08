# Token Tracking Fix - Implementation Complete

## Date: November 8, 2025

## Summary

Successfully implemented immediate token tracking for Code2Prompt feature to eliminate the 15-25% token tracking gap.

## Changes Made

### 1. `src/app/actions/code2prompt-llm-actions.ts`

**Added:**
- Import `createDiagramConversation` from `@/prisma/diagramFunctions`
- Immediate conversation record creation after LLM call succeeds
- Detailed logging with "RAJA" prefix for easy tracking

**Key Changes:**
```typescript
// ✅ FIX: Save conversation record IMMEDIATELY
// This prevents token loss when users abandon the flow (don't create diagram)
try {
  await createDiagramConversation({
    userId,
    diagramId: undefined, // No diagram yet (may never be created)
    workspaceId: undefined, // Will be set when diagram is created later (if ever)
    prompt: userPrompt,
    llmResponse: result.text,
    conversationType: 'code2prompt', // Indicates this is from code2prompt feature
    inputTokens,
    outputTokens,
    cachedInputTokens,
    cacheWriteInputTokens,
    totalTokens,
    creditsUsed: creditCalculation.credits,
    costUsd: creditCalculation.costUsd,
    modelUsed: modelName,
    processingTime,
    errorMessage: undefined
  });
} catch (error) {
  console.error('❌ RAJA Failed to track code2prompt conversation:', error);
  // Don't fail the request if tracking fails
}
```

**Documentation Updates:**
- Updated JSDoc to reflect immediate tracking behavior
- Added note about separate conversation records

### 2. `src/hooks/useD2CodeProcessor.ts`

**Removed:**
- Token combining logic (no longer needed)
- Code2prompt metadata from token calculations
- Code2prompt cost from combined cost

**Changed:**
- Now only tracks diagram generation tokens (not combined with code2prompt)
- Conversation type detection no longer uses code2prompt metadata
- Updated comments to clarify separate tracking

**Key Changes:**
```typescript
// Use only diagram generation token usage (no combining with code2prompt)
const inputTokens = metadata?.inputTokens || 0;
const outputTokens = metadata?.outputTokens || 0;
const cachedInputTokens = metadata?.cachedInputTokens || 0;
const cacheWriteInputTokens = metadata?.cacheWriteInputTokens || 0;
const totalTokens = metadata?.totalTokens || 0;

// Calculate credits for diagram generation only (code2prompt tracked separately)
const creditCalculation = calculateAICredits(
  metadata?.model || 'claude-sonnet-4.5',
  inputTokens,
  outputTokens,
  cachedInputTokens,
  cacheWriteInputTokens
);
```

**Updated Logging:**
```typescript
console.log(`✅ RAJA Diagram saved successfully:`, {
  diagramId: diagram.id,
  latestRevisionId: latestRevision.id,
  isNewDiagram: !shouldUpdateExisting,
  conversationType: conversationType,
  credits: creditCalculation.credits,
  note: 'Code2prompt tokens tracked separately'
});
```

## Behavior Changes

### Before Fix

**User Flow:**
1. User uploads GitHub repo
2. Code2Prompt calls Claude API → tokens consumed
3. Metadata stored in memory
4. **IF user creates diagram** → tokens saved to database ✅
5. **IF user abandons** → tokens lost forever ❌

**Result:** 15-25% token tracking gap

### After Fix

**User Flow:**
1. User uploads GitHub repo
2. Code2Prompt calls Claude API → tokens consumed
3. **Conversation record created immediately** ✅
4. Metadata stored in memory (for UI display)
5. **IF user creates diagram** → separate conversation record created ✅
6. **IF user abandons** → code2prompt tokens already tracked ✅

**Result:** <2% token tracking gap (only timing differences)

## Database Impact

### New Conversation Records

**Code2Prompt records** (conversationType='code2prompt'):
- Created immediately when code2prompt LLM call succeeds
- `diagramId`: `NULL` (no diagram created yet)
- `workspaceId`: `NULL` (will be set when diagram created)
- Tracks code2prompt token usage and cost

**Diagram records** (conversationType='text', 'image', 'document'):
- Created when diagram is saved
- `diagramId`: Present (links to diagram)
- `workspaceId`: Present (links to workspace)
- Tracks diagram generation token usage and cost

**No Double-Counting:**
- Code2prompt and diagram generation have separate conversation records
- Each tracks its own token usage independently
- Total cost = code2prompt cost + diagram cost (sum of 2 records)

## Verification Queries

### View Code2Prompt Records

```sql
SELECT 
  id,
  userId,
  diagramId,
  workspaceId,
  conversationType,
  inputTokens,
  outputTokens,
  cachedInputTokens,
  cacheWriteInputTokens,
  totalTokens,
  creditsUsed,
  costUsd,
  createdAt
FROM "DiagramConversation"
WHERE conversationType = 'code2prompt'
ORDER BY createdAt DESC
LIMIT 20;
```

### Daily Token Totals

```sql
SELECT 
  DATE(createdAt) as date,
  conversationType,
  COUNT(*) as conversation_count,
  SUM(inputTokens) as total_input,
  SUM(outputTokens) as total_output,
  SUM(cachedInputTokens) as total_cached_input,
  SUM(cacheWriteInputTokens) as total_cache_write,
  SUM(totalTokens) as total_all,
  SUM(CAST(costUsd AS DECIMAL)) as total_cost,
  SUM(CAST(creditsUsed AS DECIMAL)) as total_credits
FROM "DiagramConversation"
WHERE createdAt >= NOW() - INTERVAL '7 days'
GROUP BY DATE(createdAt), conversationType
ORDER BY date DESC, conversationType;
```

### Compare with Claude Console

After deploying, compare daily totals from this query with Claude Console:

```sql
SELECT 
  DATE(createdAt) as date,
  SUM(inputTokens) as db_input_tokens,
  SUM(outputTokens) as db_output_tokens,
  SUM(cachedInputTokens) as db_cached_input,
  SUM(cacheWriteInputTokens) as db_cache_write,
  SUM(totalTokens) as db_total_tokens
FROM "DiagramConversation"
WHERE createdAt >= CURRENT_DATE - INTERVAL '1 day'
  AND createdAt < CURRENT_DATE
GROUP BY DATE(createdAt);
```

## Monitoring

### What to Watch

1. **Conversation Type Distribution:**
   ```sql
   SELECT conversationType, COUNT(*) 
   FROM "DiagramConversation" 
   WHERE createdAt >= CURRENT_DATE
   GROUP BY conversationType;
   ```
   
   Expected daily counts:
   - `text`: 80-90% of records
   - `code2prompt`: 5-10% of records
   - `image`: 3-5% of records
   - `document`: 1-3% of records

2. **Code2Prompt Abandoned Sessions:**
   ```sql
   SELECT COUNT(*) as abandoned_sessions
   FROM "DiagramConversation"
   WHERE conversationType = 'code2prompt'
     AND diagramId IS NULL
     AND createdAt >= CURRENT_DATE;
   ```
   
   This shows how many code2prompt calls didn't result in diagrams.

3. **Token Tracking Gap:**
   - Compare database totals with Claude Console daily
   - Gap should be <2% (previously 15-25%)

## Expected Impact

### Metrics

- **Token tracking accuracy:** 98%+ (up from ~75-85%)
- **Missing tokens:** <2% (down from 15-25%)
- **Conversation records per day:** +50-100 (code2prompt standalone)
- **Credits charged to users:** No change (same total)

### Financial

- **Historical untracked costs:** ~$14/month (~$170/year)
- **After fix:** All costs tracked accurately
- **User billing:** No impact (credits already being charged correctly)

## Testing Checklist

- [x] Linter checks pass (no errors)
- [ ] Deploy to dev/staging
- [ ] Test code2prompt with diagram creation
- [ ] Test code2prompt with abandonment (verify record created)
- [ ] Test code2prompt with error (verify no record on API failure)
- [ ] Verify conversation records in database
- [ ] Compare dev database totals with Claude Console (24 hours)
- [ ] Deploy to production
- [ ] Monitor production for 3 days
- [ ] Verify gap reduced to <2%

## Rollback Plan

If issues arise:

1. **Revert changes:**
   ```bash
   git revert <commit-hash>
   ```

2. **Previous behavior:**
   - Code2prompt tokens tracked only when diagram created
   - Abandoned sessions not tracked (tokens lost)

3. **Database cleanup (if needed):**
   ```sql
   -- Remove code2prompt records created during testing
   DELETE FROM "DiagramConversation"
   WHERE conversationType = 'code2prompt'
     AND createdAt >= '2025-11-08'::date;
   ```

## Notes

- This fix does NOT change user credit charging
- Users pay the same amount as before
- Only difference: abandoned code2prompt sessions now tracked
- Two conversation records per code2prompt+diagram flow (was one combined record)
- Each record clearly shows what it's for via `conversationType`

## Related Documentation

- **Analysis:** `docs/TOKEN_TRACKING_GAP_ANALYSIS_NOV_2025.md`
- **Fix Guide:** `docs/FIX_CODE2PROMPT_TRACKING.md`
- **Summary:** `docs/TOKEN_TRACKING_GAP_SUMMARY.md`

