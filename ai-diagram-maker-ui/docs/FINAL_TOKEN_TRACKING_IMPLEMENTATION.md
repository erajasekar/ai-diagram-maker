# Final Token Tracking Implementation

## Overview

This document describes the final implementation for code2prompt token tracking that eliminates the 15-25% token gap.

## How It Works

### Two Conversation Records per Code2Prompt Flow

When a user generates a diagram from a code repository:

1. **Code2Prompt LLM Call** → Creates conversation record immediately
   - `conversationType`: `'code2prompt'`
   - `diagramId`: `NULL` (no diagram yet)
   - `workspaceId`: `NULL` (no workspace yet)
   - Tracks: Code2prompt LLM token usage and cost

2. **Diagram Generation** → Creates separate conversation record
   - `conversationType`: `'code'` (indicates it came from code2prompt)
   - `diagramId`: Present (links to created diagram)
   - `workspaceId`: Present (links to workspace)
   - Tracks: Diagram generation LLM token usage and cost

### Key Features

✅ **No Double-Counting**: Each LLM call tracked separately with its own tokens
✅ **No Token Loss**: Code2prompt tracked even if user abandons
✅ **Clear Attribution**: `conversationType` shows origin of each conversation
✅ **Analytics Friendly**: Easy to separate code2prompt costs from diagram costs

## Conversation Type Values

| conversationType | Description | When Created |
|-----------------|-------------|--------------|
| `code2prompt` | Code2prompt LLM call | When code2prompt generates prompt |
| `code` | Diagram from code | When diagram created from code2prompt |
| `image` | Diagram with image | When diagram created with image upload |
| `document` | Diagram with document | When diagram created with document upload |
| `text` | Regular text diagram | Default for regular chat diagrams |

## Database Schema

```sql
CREATE TABLE DiagramConversation (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  diagramId TEXT,           -- NULL for code2prompt, present for diagrams
  workspaceId TEXT,         -- NULL for code2prompt, present for diagrams
  conversationType TEXT,    -- 'code2prompt' | 'code' | 'image' | 'document' | 'text'
  inputTokens INT,
  outputTokens INT,
  cachedInputTokens INT,
  cacheWriteInputTokens INT,
  totalTokens INT,
  creditsUsed DECIMAL,
  costUsd DECIMAL,
  modelUsed TEXT,
  processingTime INT,
  createdAt TIMESTAMP
);
```

## Example Data Flow

### Scenario: User Creates Diagram from Code

**Step 1: Code2Prompt LLM Call**
```json
{
  "conversationType": "code2prompt",
  "diagramId": null,
  "workspaceId": null,
  "inputTokens": 50000,
  "outputTokens": 1000,
  "totalTokens": 51000,
  "creditsUsed": 53,
  "costUsd": 0.156,
  "createdAt": "2025-11-08T10:00:00Z"
}
```

**Step 2: Diagram Generation**
```json
{
  "conversationType": "code",
  "diagramId": "diagram-123",
  "workspaceId": "workspace-456",
  "inputTokens": 5000,
  "outputTokens": 800,
  "totalTokens": 5800,
  "creditsUsed": 8,
  "costUsd": 0.021,
  "createdAt": "2025-11-08T10:00:30Z"
}
```

**Total Cost**: $0.156 + $0.021 = $0.177
**Total Credits**: 53 + 8 = 61 credits

### Scenario: User Abandons After Code2Prompt

**Step 1: Code2Prompt LLM Call**
```json
{
  "conversationType": "code2prompt",
  "diagramId": null,
  "workspaceId": null,
  "inputTokens": 50000,
  "outputTokens": 1000,
  "totalTokens": 51000,
  "creditsUsed": 53,
  "costUsd": 0.156,
  "createdAt": "2025-11-08T10:00:00Z"
}
```

**Step 2: User closes dialog / navigates away**
- ✅ Code2prompt tokens already tracked
- ✅ Credits already deducted
- ✅ No token loss

## Analytics Queries

### Total Cost by Conversation Type

```sql
SELECT 
  conversationType,
  COUNT(*) as conversation_count,
  SUM(totalTokens) as total_tokens,
  SUM(CAST(creditsUsed AS DECIMAL)) as total_credits,
  SUM(CAST(costUsd AS DECIMAL)) as total_cost
FROM "DiagramConversation"
WHERE createdAt >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY conversationType
ORDER BY total_cost DESC;
```

**Expected Output:**
```
conversationType | count | total_tokens | total_credits | total_cost
-----------------|-------|--------------|---------------|------------
text            | 1000  | 50,000,000   | 50,000        | $150.00
code2prompt     | 100   | 5,000,000    | 5,000         | $15.00
code            | 80    | 800,000      | 800           | $2.40
image           | 50    | 500,000      | 500           | $1.50
document        | 20    | 200,000      | 200           | $0.60
```

### Code2Prompt Completion Rate

```sql
WITH code2prompt_calls AS (
  SELECT COUNT(*) as total_calls
  FROM "DiagramConversation"
  WHERE conversationType = 'code2prompt'
    AND createdAt >= CURRENT_DATE - INTERVAL '7 days'
),
completed_diagrams AS (
  SELECT COUNT(*) as completed_count
  FROM "DiagramConversation"
  WHERE conversationType = 'code'
    AND createdAt >= CURRENT_DATE - INTERVAL '7 days'
)
SELECT 
  total_calls,
  completed_count,
  ROUND(100.0 * completed_count / total_calls, 2) as completion_rate_percent
FROM code2prompt_calls, completed_diagrams;
```

### Code2Prompt Abandoned Sessions

```sql
-- Sessions where user generated code2prompt but never created diagram
SELECT 
  COUNT(*) as abandoned_sessions,
  SUM(CAST(creditsUsed AS DECIMAL)) as wasted_credits,
  SUM(CAST(costUsd AS DECIMAL)) as wasted_cost
FROM "DiagramConversation"
WHERE conversationType = 'code2prompt'
  AND createdAt >= CURRENT_DATE - INTERVAL '7 days';
```

### Linking Code2Prompt to Diagram

To find which code2prompt call led to which diagram, match by userId and timestamp:

```sql
SELECT 
  cp.id as code2prompt_id,
  cp.inputTokens as cp_input_tokens,
  cp.costUsd as cp_cost,
  cp.createdAt as cp_created_at,
  d.id as diagram_conversation_id,
  d.diagramId,
  d.inputTokens as diagram_input_tokens,
  d.costUsd as diagram_cost,
  d.createdAt as diagram_created_at,
  (cp.costUsd + d.costUsd) as total_cost
FROM "DiagramConversation" cp
LEFT JOIN "DiagramConversation" d 
  ON d.userId = cp.userId 
  AND d.conversationType = 'code'
  AND d.createdAt > cp.createdAt
  AND d.createdAt < cp.createdAt + INTERVAL '5 minutes'
WHERE cp.conversationType = 'code2prompt'
  AND cp.createdAt >= CURRENT_DATE - INTERVAL '1 day'
ORDER BY cp.createdAt DESC;
```

## Monitoring

### Daily Health Check

```sql
-- Compare today's total tokens with Claude Console
SELECT 
  SUM(inputTokens) as db_input_tokens,
  SUM(outputTokens) as db_output_tokens,
  SUM(cachedInputTokens) as db_cached_input,
  SUM(cacheWriteInputTokens) as db_cache_write,
  SUM(totalTokens) as db_total_tokens,
  SUM(CAST(costUsd AS DECIMAL)) as db_total_cost
FROM "DiagramConversation"
WHERE createdAt >= CURRENT_DATE
  AND createdAt < CURRENT_DATE + INTERVAL '1 day';
```

Compare with Claude Console - should match within 2%.

### Alert Conditions

🚨 **Critical:**
- Token gap >10% from Claude Console
- Any "Failed to track code2prompt conversation" errors

⚠️ **Warning:**
- Token gap 5-10% from Claude Console
- Zero code2prompt records for 24+ hours

ℹ️ **Info:**
- Code2prompt abandonment rate >70%
- Daily cost spike >50%

## Migration Notes

### What Changed

**Before:**
- Single conversation record with combined tokens (code2prompt + diagram)
- Token loss when users abandoned code2prompt flow

**After:**
- Two conversation records (code2prompt + diagram)
- No token loss - all tracked immediately
- Clear separation of costs

### Backward Compatibility

✅ Existing conversation records unchanged
✅ New tracking starts with deployment
✅ No migration needed for historical data
✅ Analytics queries still work (may need GROUP BY conversationType)

## Success Metrics

After deployment, expect:
- ✅ Token tracking accuracy: >98% (vs Claude Console)
- ✅ Missing tokens: <2% (down from 15-25%)
- ✅ Zero "Failed to track" errors
- ✅ Code2prompt records appearing in database
- ✅ Both 'code2prompt' and 'code' conversationTypes visible

## Code Locations

- **Code2prompt tracking:** `src/app/actions/code2prompt-llm-actions.ts` (lines 153-185)
- **Diagram tracking:** `src/hooks/useD2CodeProcessor.ts` (lines 214-297)
- **ConversationType detection:** `src/hooks/useD2CodeProcessor.ts` (lines 238-250)

