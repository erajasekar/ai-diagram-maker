# Code2Prompt Cost Tracking Implementation

## Overview

Successfully implemented comprehensive cost and processing time tracking for the `generateDiagramPromptFromCode` feature. The system now tracks and combines costs from both the code2prompt LLM operation and the diagram generation LLM operation, storing the complete totals in the `DiagramConversation` record.

## Problem Statement

Previously, when users generated diagrams from code repositories:
1. The code2prompt LLM operation consumed tokens and incurred costs
2. These costs were deducted from user credits immediately
3. However, when the diagram conversation was saved, only the diagram generation LLM costs were tracked
4. The code2prompt costs were "lost" and not included in conversation history or analytics

This made it impossible to:
- Track total cost per diagram generation from code
- Analyze complete token usage for code-to-diagram workflows
- Understand the full cost breakdown of the feature

## Solution Architecture

### Data Flow

```
User triggers code upload
    ↓
generateDiagramPromptFromCode (Server Action)
    ↓
    ├─→ Code2Prompt API (generates prompt from code)
    └─→ generateDiagramPromptFromCodePrompt (LLM call)
        └─→ Returns: diagramPrompt, tokensUsed, costUsd, processingTime
            (Credits NOT deducted here - prevents double-charging)
    ↓
DiagramChatPage stores metadata in ref
    ↓
User prompt auto-submitted to chat
    ↓
LLM generates diagram (normal flow)
    ↓
saveDiagramToDatabase called
    ↓
Combines code2prompt + LLM costs
    ↓
Saves to DiagramConversation with total costs
```

### Key Components

#### 1. Result Interfaces

**File**: `src/app/actions/code2prompt-llm-actions.ts`

```typescript
export interface GenerateDiagramPromptFromCodePromptResult {
  success: boolean
  diagramPrompt?: string
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number
  costUsd?: number          // ← Added
  processingTime?: number   // ← Added
  error?: string
  details?: string
}
```

**File**: `src/app/actions/code2prompt-actions.ts`

```typescript
export interface GenerateDiagramPromptFromCodeResult {
  success: boolean
  diagramPrompt?: string
  tokensUsed?: {
    inputTokens: number
    outputTokens: number
    totalTokens: number
  }
  creditsUsed?: number
  costUsd?: number          // ← Added
  processingTime?: number   // ← Added
  error?: string
  details?: string
}
```

#### 2. LLM Action Updates

**File**: `src/app/actions/code2prompt-llm-actions.ts`

The `generateDiagramPromptFromCodePrompt` function now returns cost and processing time:

```typescript
return {
  success: true,
  diagramPrompt: result.text,
  tokensUsed: tokenUsage,
  creditsUsed,
  costUsd: costCalculation.totalCost,      // ← Added
  processingTime,                           // ← Added
}
```

#### 3. DiagramChatPage Tracking

**File**: `src/components/DiagramChatPage.tsx`

Added a ref to store code2prompt metadata:

```typescript
const code2PromptMetadataRef = useRef<{
  tokensUsed?: { inputTokens: number; outputTokens: number; totalTokens: number };
  creditsUsed?: number;
  costUsd?: number;
  processingTime?: number;
} | null>(null);
```

When code2prompt completes successfully:

```typescript
code2PromptMetadataRef.current = {
  tokensUsed: result.tokensUsed,
  creditsUsed: result.creditsUsed,
  costUsd: result.costUsd,
  processingTime: result.processingTime,
};
```

The ref is passed to the D2 processor:

```typescript
const d2Processor = useD2CodeProcessor({
  // ... other props
  code2PromptMetadataRef: code2PromptMetadataRef
});
```

#### 4. D2 Code Processor Integration

**File**: `src/hooks/useD2CodeProcessor.ts`

Updated props interface:

```typescript
interface UseD2CodeProcessorProps {
  onAppendMessage: (message: { role: "user"; content: string }) => Promise<void>;
  initialDiagramId?: string;
  initialDiagram?: DiagramWithLatestRevision;
  currentWorkspaceIdRef?: React.RefObject<string>;
  code2PromptMetadataRef?: React.RefObject<{    // ← Added
    tokensUsed?: { inputTokens: number; outputTokens: number; totalTokens: number };
    creditsUsed?: number;
    costUsd?: number;
    processingTime?: number;
  } | null>;
}
```

In `saveDiagramToDatabase`, costs are combined:

```typescript
// Get code2prompt metadata if available
const code2PromptMetadata = code2PromptMetadataRef?.current;

// Calculate combined token usage (LLM + code2prompt)
const combinedInputTokens = (metadata?.inputTokens || 0) + (code2PromptMetadata?.tokensUsed?.inputTokens || 0);
const combinedOutputTokens = (metadata?.outputTokens || 0) + (code2PromptMetadata?.tokensUsed?.outputTokens || 0);
const combinedTotalTokens = (metadata?.totalTokens || 0) + (code2PromptMetadata?.tokensUsed?.totalTokens || 0);

// Calculate combined cost (LLM + code2prompt)
const combinedCost = (metadata?.totalCost || 0) + (code2PromptMetadata?.costUsd || 0);

// Calculate combined processing time (LLM + code2prompt)
const combinedProcessingTime = (metadata?.executionTime || 0) + (code2PromptMetadata?.processingTime || 0);
```

These combined values are saved to the conversation:

```typescript
const actionData = {
  // ... other fields
  inputTokens: combinedInputTokens,
  outputTokens: combinedOutputTokens,
  totalTokens: combinedTotalTokens,
  costUsd: combinedCost,
  processingTime: combinedProcessingTime,
  // ...
};
```

After saving, the metadata is cleared:

```typescript
// Clear code2prompt metadata after use so it doesn't apply to subsequent saves
if (code2PromptMetadataRef) {
  code2PromptMetadataRef.current = null;
}
```

## Database Schema

The `DiagramConversation` table already has the necessary fields:

```prisma
model DiagramConversation {
  id              String    @id @default(cuid())
  userId          String
  diagramId       String?
  workspaceId     String?
  prompt          String    @db.Text
  llmResponse     String?   @db.Text
  inputTokens     Int       @default(0)
  outputTokens    Int       @default(0)
  totalTokens     Int       @default(0)
  creditsUsed     Int       @default(0)
  costUsd         Float?                    // Stores combined cost
  modelUsed       String?
  processingTime  Int?                      // Stores combined processing time (ms)
  errorMessage    String?   @db.Text
  createdAt       DateTime  @default(now())
  
  // Relations
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  diagram         Diagram?  @relation(fields: [diagramId], references: [id], onDelete: Cascade)
  workspace       Workspace? @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([diagramId])
  @@index([workspaceId])
  @@index([createdAt])
}
```

## Benefits

### 1. Complete Cost Tracking
- **Before**: Only diagram generation LLM costs were tracked
- **After**: Both code2prompt LLM and diagram generation LLM costs are tracked and summed

### 2. Accurate Token Usage
- All token consumption is now visible in conversation history
- Enables better analytics on code-to-diagram feature usage

### 3. Processing Time Visibility
- Total time for the entire workflow is tracked
- Helps identify performance bottlenecks

### 4. Credit Deduction Accuracy
- Credits are deducted ONCE when diagram conversation is saved
- The deduction includes the combined cost of code2prompt + diagram generation
- Prevents double-charging that would occur if code2prompt deducted credits separately

### 5. Analytics & Reporting
- Can now query total costs for code-to-diagram workflows
- Can compare costs between regular diagram generation and code-based generation
- Can track ROI and feature usage patterns

## Example Scenario

### User generates diagram from GitHub repository:

1. **Code2Prompt LLM Call**:
   - Input tokens: 15,000
   - Output tokens: 500
   - Total tokens: 15,500
   - Cost: $0.0465
   - Processing time: 2,500ms

2. **Diagram Generation LLM Call**:
   - Input tokens: 800
   - Output tokens: 1,200
   - Total tokens: 2,000
   - Cost: $0.006
   - Processing time: 3,200ms

3. **Saved to DiagramConversation**:
   - `inputTokens`: 15,800 (15,000 + 800)
   - `outputTokens`: 1,700 (500 + 1,200)
   - `totalTokens`: 17,500 (15,500 + 2,000)
   - `costUsd`: 0.0525 ($0.0465 + $0.006)
   - `processingTime`: 5,700 (2,500 + 3,200)

## Credit Charging Flow

### Important: Single Deduction Point

To prevent double-charging, credits are deducted **only once** when the diagram conversation is saved:

1. **Code2Prompt LLM Call** (`generateDiagramPromptFromCodePrompt`):
   - Calculates cost and token usage
   - **Does NOT deduct credits**
   - Returns cost information to caller

2. **Diagram Generation LLM Call** (normal chat flow):
   - Calculates cost and token usage
   - **Does NOT deduct credits** (handled by conversation save)
   - Returns cost information via message metadata

3. **Diagram Conversation Save** (`createDiagramConversation`):
   - Receives combined costs from both operations
   - **Deducts credits ONCE** for the total combined cost
   - Saves complete cost breakdown to database

### Why This Approach?

**Previous Issue**: If we deducted credits in `generateDiagramPromptFromCodePrompt`, users would be charged:
- Once for code2prompt cost (in `generateDiagramPromptFromCodePrompt`)
- Once for combined cost (in `createDiagramConversation`)
- **Result**: Code2prompt cost charged twice! ❌

**Current Solution**: Credits deducted only in `createDiagramConversation` with combined total ✅

## Cleanup & Edge Cases

### Metadata Lifecycle

1. **Set**: When code2prompt completes successfully
2. **Used**: When diagram conversation is saved
3. **Cleared**: Immediately after being used in save operation
4. **Cleared**: When user starts a new diagram

### Edge Cases Handled

- **No code2prompt metadata**: If user doesn't use code upload, metadata is null, and only LLM costs are tracked (existing behavior)
- **Multiple saves**: Metadata is cleared after first use, so subsequent saves don't incorrectly add code2prompt costs again
- **New diagram**: Metadata is cleared when starting a new diagram
- **Failed code2prompt**: If code2prompt fails, no metadata is stored, and normal flow continues

## Testing Recommendations

1. **Generate diagram from code**:
   - Verify combined costs are saved to DiagramConversation
   - Check that metadata is cleared after save
   - Confirm credits are deducted correctly

2. **Generate normal diagram** (without code upload):
   - Verify only LLM costs are tracked
   - Confirm no code2prompt costs are added

3. **Multiple diagrams in sequence**:
   - Generate diagram from code
   - Generate another normal diagram
   - Verify second diagram doesn't include code2prompt costs from first

4. **New diagram flow**:
   - Generate diagram from code
   - Click "New Diagram"
   - Verify metadata is cleared

## Files Modified

1. `/src/app/actions/code2prompt-llm-actions.ts` - Added costUsd and processingTime to result
2. `/src/app/actions/code2prompt-actions.ts` - Added costUsd and processingTime to result
3. `/src/components/DiagramChatPage.tsx` - Added metadata ref and tracking
4. `/src/hooks/useD2CodeProcessor.ts` - Added metadata combining logic

## Conclusion

This implementation ensures complete cost tracking for the code-to-diagram feature while maintaining backward compatibility with regular diagram generation. The solution is clean, maintainable, and follows existing patterns in the codebase.
