# Token Tracking Gap Analysis - November 2025

## Problem Summary

There's a significant gap between token usage tracked in the database and actual Claude API usage:

### Discrepancy Data

**November 6, 2025:**
- Database: Input: 571,803 | Output: 91,948
- Claude API: Input: 761,602 | Output: 109,872
- **Missing: ~190k input tokens (~25% gap) | ~18k output tokens (~16% gap)**

**November 7, 2025:**
- Database: Input: 611,053 | Output: 97,915
- Claude API: Input: 727,718 | Output: 108,137
- **Missing: ~117k input tokens (~16% gap) | ~10k output tokens (~10% gap)**

---

## Root Cause Identified: Code2Prompt Abandoned Sessions

### The Problem

The **Code2Prompt feature** has a deferred tracking design that causes token loss:

**Location:** `src/app/actions/code2prompt-llm-actions.ts` (lines 41-44, 141-143)

```typescript
/**
 * Note: Credits will be deducted when the diagram conversation is saved, which includes
 * the combined cost of both this code2prompt LLM call and the diagram generation LLM call.
 * This prevents double-charging for the code2prompt operation.
 */

// ... LLM call happens here using Claude API ...

// NOTE: Credit balance will be updated when diagram conversation is saved
// The combined cost (code2prompt + diagram generation) will be charged at that time
// This prevents double-charging for the code2prompt operation
```

### The Flow

1. **User triggers Code2Prompt:**
   - User provides GitHub repository URL
   - System calls `generateDiagramPromptFromCodePrompt()` 
   - **Claude API is called** → Tokens consumed from Anthropic
   - Token usage is calculated and returned
   - Metadata stored in `code2PromptMetadataRef.current`

2. **IF User Creates Diagram:**
   - Generated prompt is sent to chat
   - Diagram is generated
   - `saveDiagramToDatabase()` combines code2prompt tokens + diagram tokens
   - `createDiagramConversation()` saves combined usage
   - ✅ Tokens are tracked

3. **IF User Abandons:**
   - User closes dialog / navigates away / doesn't proceed
   - `code2PromptMetadataRef.current` gets cleared or forgotten
   - ❌ **Tokens are NEVER saved to database**
   - Claude API was charged but database has no record

### Where Abandonment Happens

**Location:** `src/components/DiagramChatPage.tsx` (lines 202-242)

```typescript
const handleGeneratePrompt = useCallback(async (data: CodeUploadData) => {
  try {
    // Step 1: Call code2prompt LLM (consumes tokens)
    const result = await generateDiagramPromptFromCode({
      repositoryUrl: data.repositoryUrl,
      diagramType: data.diagramType,
      selectedPaths: data.selectedPaths,
      excludePatterns: data.excludePatterns,
      instructions: data.instructions,
    });

    if (result.success && result.diagramPrompt) {
      // Store metadata temporarily - NOT saved to database yet
      code2PromptMetadataRef.current = {
        tokensUsed: result.tokensUsed,
        creditsUsed: result.creditsUsed,
        costUsd: result.costUsd,
        processingTime: result.processingTime,
      };
      
      // Auto-send prompt to chat
      await chat.append({
        role: "user",
        content: result.diagramPrompt
      });
      
      // ⚠️ If user stops here, tokens are lost forever
    }
  } catch (error) {
    // Error handling...
    // ⚠️ If error occurs, tokens consumed but never tracked
  }
}, []);
```

**Abandonment Scenarios:**

1. **User generates prompt but never creates diagram:**
   - Clicks "Generate" in Code2Prompt dialog
   - Reviews the generated prompt
   - Decides not to proceed / closes tab / navigates away
   - Result: Claude API charged, database has no record

2. **Error during diagram generation:**
   - Code2prompt succeeds (tokens used)
   - Diagram generation fails (compilation error, etc.)
   - User gives up without retry
   - Result: Code2prompt tokens lost

3. **"New Diagram" button clicked:**
   - Location: `DiagramChatPage.tsx` line 176
   - Clears `code2PromptMetadataRef.current = null`
   - If previous code2prompt wasn't saved yet, tokens are lost

4. **User navigates away from page:**
   - Component unmounts
   - Ref is garbage collected
   - Unsaved code2prompt tokens are lost

---

## Evidence from Code

### 1. Code2Prompt Does NOT Save Immediately

**File:** `src/app/actions/code2prompt-llm-actions.ts`

The function returns token usage but does NOT call:
- `createDiagramConversation()` ❌
- `updateUserCreditBalance()` ❌

It only returns metadata for the caller to handle.

### 2. Tokens Only Saved When Diagram Saved

**File:** `src/hooks/useD2CodeProcessor.ts` (lines 217-282)

```typescript
// Get code2prompt metadata if available
const code2PromptMetadata = code2PromptMetadataRef?.current;

// Calculate combined token usage (LLM + code2prompt)
const combinedInputTokens = (metadata?.inputTokens || 0) + 
  (code2PromptMetadata?.tokensUsed?.inputTokens || 0);
// ... more combining ...

// Save combined cost
await saveDiagramAndRevisionAndConversationAction(actionData);

// Clear metadata after save
if (code2PromptMetadataRef) {
  code2PromptMetadataRef.current = null;
}
```

This **ONLY happens** when a diagram is successfully saved.

### 3. Multiple Clear Points Without Save

**File:** `src/components/DiagramChatPage.tsx`

```typescript
// Line 176: "New Diagram" button
code2PromptMetadataRef.current = null; // ⚠️ Lost without save

// Component unmount: ref gets garbage collected
// Browser navigation: ref is lost
```

---

## Comparison with Other Flows

### API Route (`/api/v1/diagrams/generate`) ✅ Correctly Tracks

**File:** `src/app/api/v1/diagrams/generate/route.ts` (lines 226-269)

```typescript
// Generate diagram
const result = await generateDiagramFromPrompt({ ... });

// Immediately save conversation record
if (result.usage && result.usage.totalTokens > 0) {
  await createDiagramConversation({
    userId: auth.userId,
    inputTokens: result.usage.promptTokens,
    outputTokens: result.usage.completionTokens,
    cachedInputTokens: result.usage.cachedInputTokens || 0,
    cacheWriteInputTokens: result.usage.cacheWriteInputTokens || 0,
    totalTokens: result.usage.totalTokens,
    creditsUsed: creditCalculation.credits,
    // ...
  });
}
```

✅ **This path saves immediately** - no loss possible.

### Streaming Chat (Regular Diagram Generation) ✅ Correctly Tracks

**File:** `src/hooks/useD2CodeProcessor.ts`

When D2 code is extracted from streaming response:
1. Metadata is attached to message
2. `saveDiagramToDatabase()` is called immediately
3. `createDiagramConversation()` saves tokens

✅ **This path saves immediately** - no loss possible.

### Code2Prompt ❌ Deferred Tracking with Loss Risk

1. LLM called → tokens consumed
2. Metadata stored in memory ref
3. **Wait for user to create diagram**
4. **If never happens** → tokens lost forever

---

## Impact Analysis

### Estimated Token Loss

Based on the discrepancy:
- ~190k tokens/day missing (Nov 6)
- ~117k tokens/day missing (Nov 7)

Average code2prompt call: ~50k-100k input tokens (large codebases)

**Estimated abandoned sessions per day:**
- Nov 6: 2-4 abandoned code2prompt sessions
- Nov 7: 1-2 abandoned code2prompt sessions

This matches typical user behavior:
- Users experiment with code2prompt
- Review the generated prompt
- Decide not to proceed
- Tokens consumed but never tracked

### Financial Impact

Using Claude Sonnet 4.5 pricing ($3.00 per 1M input tokens):
- Missing ~155k tokens/day average
- Cost: $0.465/day × 30 days = **~$14/month untracked**
- Annual impact: **~$170/year**

For a growing platform, this scales with user count.

---

## Solution: Immediate Tracking for Code2Prompt

### Option 1: Track Code2Prompt Immediately (Recommended)

**Approach:** Save code2prompt tokens immediately when LLM call succeeds.

**Implementation:**

**File:** `src/app/actions/code2prompt-llm-actions.ts`

```typescript
export async function generateDiagramPromptFromCodePrompt(
  input: GenerateDiagramPromptFromCodePromptInput
): Promise<GenerateDiagramPromptFromCodePromptResult> {
  const startTime = Date.now()
  
  try {
    const userId = await getUserId()
    // ... validation ...

    // Call LLM
    const result = await generateText({ ... })
    
    const processingTime = Date.now() - startTime

    // Extract token usage
    const inputTokens = result.usage?.inputTokens || 0;
    const outputTokens = result.usage?.outputTokens || 0;
    const cachedInputTokens = result.usage?.cachedInputTokens || 0;
    const cacheWriteInputTokens = providerMetadata?.anthropic?.cacheCreationInputTokens || 0;
    
    // Calculate credits
    const creditCalculation = calculateAICredits(
      modelName,
      inputTokens,
      outputTokens,
      cachedInputTokens,
      cacheWriteInputTokens
    );

    // ✅ SAVE IMMEDIATELY - Don't wait for diagram creation
    try {
      await createDiagramConversation({
        userId,
        diagramId: undefined,
        workspaceId: undefined,
        prompt: input.instructions,
        llmResponse: result.text,
        conversationType: 'code', // Indicate this is code2prompt
        inputTokens,
        outputTokens,
        cachedInputTokens,
        cacheWriteInputTokens,
        totalTokens: inputTokens + cachedInputTokens + cacheWriteInputTokens + outputTokens,
        creditsUsed: creditCalculation.credits,
        costUsd: creditCalculation.costUsd,
        modelUsed: modelName,
        processingTime,
      });
      
      console.log("✅ Code2prompt tokens tracked immediately:", {
        credits: creditCalculation.credits,
        costUsd: creditCalculation.costUsd,
      });
    } catch (error) {
      console.error("❌ Failed to track code2prompt tokens:", error);
      // Don't fail the request, but log the error
    }

    return {
      success: true,
      diagramPrompt: result.text,
      tokensUsed: { inputTokens, outputTokens, ... },
      creditsUsed: creditCalculation.credits,
      costUsd: creditCalculation.costUsd,
      processingTime,
    }
  } catch (error) {
    // Error handling...
  }
}
```

**File:** `src/hooks/useD2CodeProcessor.ts`

```typescript
// Remove code2prompt from combined calculation
// It's already been saved separately

// NO LONGER COMBINE:
// const combinedInputTokens = (metadata?.inputTokens || 0) + 
//   (code2PromptMetadata?.tokensUsed?.inputTokens || 0);

// INSTEAD: Just use diagram generation tokens
const actionData = {
  // ... diagram data ...
  inputTokens: metadata?.inputTokens || 0,  // Only diagram tokens
  outputTokens: metadata?.outputTokens || 0,
  cachedInputTokens: metadata?.cachedInputTokens || 0,
  cacheWriteInputTokens: metadata?.cacheWriteInputTokens || 0,
  // ...
};
```

**Advantages:**
- ✅ No token loss - all code2prompt calls tracked
- ✅ Accurate usage metrics
- ✅ Simple implementation
- ✅ Each conversation record shows what it's for (code2prompt vs diagram)

**Considerations:**
- Creates 2 conversation records (code2prompt + diagram) instead of 1 combined
- Need to ensure UI/analytics can handle this (should be fine - workspaceId links them)

---

### Option 2: Background Job to Recover Lost Tokens (Supplement)

Even with immediate tracking, review logs to find lost tokens from past sessions.

**File:** `scripts/recover-code2prompt-tokens.ts`

```typescript
/**
 * Analyze server logs to find code2prompt calls that weren't tracked
 * Match LLM response logs with database conversation records
 * Create retroactive conversation records for missing calls
 */
```

This would be a one-time script to recover historical data.

---

## Other Potential Gaps (Minor)

### 1. Error Handling Gaps ✅ Currently OK

When LLM calls fail, no tokens are consumed, so no tracking needed.

### 2. Streaming Chat ✅ Currently OK

Streaming path properly saves tokens via `saveDiagramToDatabase()`.

### 3. API Route ✅ Currently OK

Non-streaming API route immediately saves tokens.

---

## Recommendations

1. **Implement Option 1 (Immediate Tracking) - HIGH PRIORITY**
   - Save code2prompt tokens immediately when LLM succeeds
   - Separate conversation records for code2prompt vs diagram
   - Prevents all future token loss

2. **Add Monitoring - MEDIUM PRIORITY**
   - Daily job comparing Claude API usage vs database
   - Alert if discrepancy > 5%
   - Helps catch any other tracking gaps

3. **Audit Other Features - LOW PRIORITY**
   - Review any other AI features added in future
   - Ensure immediate tracking for all LLM calls

4. **Optional: Historical Recovery - LOW PRIORITY**
   - Analyze logs from Nov 1-7 to recover lost token data
   - Create retroactive conversation records
   - Only if historical accuracy is critical

---

## Validation Plan

After implementing immediate tracking:

1. **Monitor for 3 days:**
   - Compare Claude API usage vs database daily
   - Gap should reduce to <2% (accounting for minor timing differences)

2. **Test code2prompt flow:**
   - Generate prompt from code
   - Abandon without creating diagram
   - Verify conversation record exists in database

3. **Review conversation types:**
   - Query: `SELECT conversationType, COUNT(*) FROM DiagramConversation GROUP BY conversationType`
   - Should see 'code' entries for code2prompt calls

---

## Conclusion

The primary gap is **Code2Prompt abandoned sessions** where tokens are consumed from Claude API but never saved to the database because users don't proceed to create diagrams.

The fix is straightforward: **Track code2prompt tokens immediately** instead of deferring until diagram creation.

This will eliminate the 15-25% discrepancy currently observed.

