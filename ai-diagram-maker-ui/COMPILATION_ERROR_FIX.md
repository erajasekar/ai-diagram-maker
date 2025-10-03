# Compilation Error Tracking Fix

## Problem

The `compilationError` field in `DiagramRevision` was never being saved, even when D2 code compilation failed.

### Root Cause

**Race condition**: The diagram was being saved **before** compilation completed.

**Flow order:**
1. LLM finishes streaming D2 code
2. `useChatInterface.onFinish` → calls `processD2Code()` (async, doesn't wait)
3. `processD2Code()` → calls `compileD2Code()` (async, doesn't wait)
4. `useChatInterface.onFinish` → **immediately** calls `saveDiagramToDatabase()`
5. At save time, `compilationError` state is still empty
6. Later, compilation completes and sets `compilationError` state, but save already happened

## Solution

**Changed approach**: Instead of trying to capture error at save time, we now:
1. **Save diagram immediately** (without `compilationError`)
2. **Update `compilationError` field** after compilation completes

### Implementation

#### 1. New Database Function (`diagramFunctions.ts`)
```typescript
export async function updateRevisionCompilationError(
  revisionId: string,
  diagramId: string,
  userId: string,
  compilationError: string | null
): Promise<boolean>
```

#### 2. New Server Action (`diagram-actions.ts`)
```typescript
export async function updateRevisionCompilationErrorAction(
  revisionId: string,
  diagramId: string,
  compilationError: string | null
): Promise<DiagramActionResult<{ updated: boolean }>>
```

#### 3. Updated Compilation Flow (`useD2CodeProcessor.ts`)

**After successful compilation:**
```typescript
if (result.svg) {
  // Success - no DB write needed (compilationError already null from initial save)
  setCompiledSvg(result.svg)
}
```

**After failed compilation:**
```typescript
else if (retries >= MAX) {
  // Save error to DB
  updateRevisionCompilationErrorAction(revisionId, diagramId, errorMessage)
}
```

**In user edit flow:**
```typescript
// Save first (without waiting for compilation)
await saveDiagramToDatabase(...)

// Then compile (updates compilationError after)
await compileD2Code(...)
```

### Benefits

1. **No race conditions** - Save and compile are decoupled
2. **Simpler state management** - Don't need to capture state at save time
3. **Minimal DB writes** - Only update when compilation fails (not on success)
4. **Works for all flows**:
   - LLM-generated code
   - User edits
   - Retries
   - Successful fixes

### Files Modified

- `src/prisma/diagramFunctions.ts` - Added `updateRevisionCompilationError()`
- `src/app/actions/diagram-actions.ts` - Added `updateRevisionCompilationErrorAction()`
- `src/hooks/useD2CodeProcessor.ts` - Updated compilation flow to call update action
- `src/hooks/useChatInterface.ts` - Added debug logs

### Key Logs to Track Flow

The implementation includes focused logs to verify the correct revision is being updated:

**When revision is saved:**
```
✅ DiagramRevision saved: <revisionId> (diagram: <diagramId>)
```

**When compilation fails and error is saved:**
```
⚠️ Saving compilation error to DiagramRevision: <revisionId>
```

**When database update completes:**
```
✅ DiagramRevision <revisionId> updated with compilationError: ERROR | null
```

This allows you to verify that the revision ID saved matches the revision ID being updated with the compilation error.

