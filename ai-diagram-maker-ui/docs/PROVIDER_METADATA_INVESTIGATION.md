# Provider Metadata Investigation

## Problem Statement

Getting "RAJA provider metadata: undefined" in the streaming `messageMetadata` callback, which means cache write tokens (`cacheCreationInputTokens`) cannot be extracted and tracked.

## Investigation Findings

### AI SDK v5.0.29 Type Definitions

#### 1. StreamText onFinish Callback
Located in `node_modules/ai/dist/index.d.ts`

The `onFinish` callback receives:
```typescript
{
  usage: TokenUsage;
  experimental_providerMetadata?: Record<string, unknown>;
  // ... other properties
}
```

This `experimental_providerMetadata` should contain:
```typescript
{
  anthropic: {
    cacheCreationInputTokens: number
  }
}
```

#### 2. MessageMetadata Callback
The `messageMetadata` callback receives a `TextStreamPart` which includes a 'finish' type:

```typescript
{
  type: 'finish';
  finishReason: FinishReason;
  totalUsage: LanguageModelUsage;  // Contains cachedInputTokens
  // providerMetadata: ??? - Not clearly defined for this specific part type
}
```

### Current Implementation

**File**: `src/lib/server/message-metadata-handler.ts`

```typescript
export function createMessageMetadataHandler(config: MetadataHandlerConfig) {
  return ({ part }: { part: StreamingPart }): MessageMetadata | undefined => {
    if (part.type === 'finish') {
      const cacheWriteInputTokens = part.providerMetadata?.anthropic?.cacheCreationInputTokens || 0;
      // ^^^ This returns undefined
    }
  };
}
```

**File**: `src/lib/server/chat-response-service.ts`

```typescript
onFinish: (result) => {
  // result.experimental_providerMetadata should contain the cache tokens
  console.log("experimental_providerMetadata:", result.experimental_providerMetadata);
}
```

## Root Cause Analysis

The AI SDK appears to have **two separate paths** for provider metadata:

1. **StreamText Result → onFinish**: Uses `experimental_providerMetadata`
2. **UIMessageStream → messageMetadata**: Uses `providerMetadata` on parts

The issue is that `providerMetadata` may not be populated in the streaming parts that go to the `messageMetadata` callback.

## Potential Solutions

### Option 1: Use onFinish Instead
Capture the cache tokens in the `onFinish` callback and store them separately, then merge them when saving to the database.

**Pros**: Direct access to the data
**Cons**: Requires refactoring how token data flows through the system

### Option 2: Check if it's an AI SDK Bug
The `providerMetadata` should theoretically be available on all streaming parts. If it's missing, it might be a bug in the AI SDK.

**Pros**: Proper fix if it's a bug
**Cons**: Would need to wait for SDK update

### Option 3: Dual Tracking
Track both in `onFinish` (for logging) and in `messageMetadata` (for UI response), using whichever has the data.

**Pros**: Redundant capture ensures we don't miss data
**Cons**: More complex code

## Next Steps

1. ✅ Add comprehensive logging to see what's actually in both callbacks
2. ✅ Run a test request to see the actual data structure
3. ✅ Determine if `providerMetadata` is truly missing or if we're accessing it incorrectly
4. ✅ Implement the appropriate solution based on findings

## Solution Implemented

**Date**: November 5, 2025

### Root Cause Confirmed

The streaming part object in the `messageMetadata` callback does NOT include `providerMetadata`. Looking at the actual logs:

```javascript
RAJA Part keys: [ 'type', 'finishReason', 'totalUsage' ]
RAJA Part providerMetadata: undefined  // NOT in streaming part
```

However, `providerMetadata` IS available in the `onFinish` callback:
```javascript
providerMetadata: {
  "anthropic": {
    "cacheCreationInputTokens": 0
  }
}
```

### Solution: Capture and Share Pattern

We implemented a **capture-and-share pattern** using a shared reference:

1. **In `chat-response-service.ts`**:
   - Created `capturedProviderMetadataRef` before starting the stream
   - In `onFinish` callback: Captured the `providerMetadata` to the ref
   - Passed the ref to `createMetadataHandlerConfig`

2. **In `message-metadata-handler.ts`**:
   - Added `capturedProviderMetadataRef` to `MetadataHandlerConfig`
   - In the 'finish' part handler: Read from captured ref instead of streaming part
   - Extract `cacheCreationInputTokens` from the captured metadata

### Why This Works

The `onFinish` callback runs **before** the messageMetadata callback processes the 'finish' part, so the captured data is available when we need it. The ref acts as a bridge between the two callbacks.

### Testing Required

The fix needs to be tested with a **fresh cache creation** scenario (first request after cache expiry) to verify that cache write tokens (e.g., 21,442 tokens) are properly captured and saved.

## Related Files

- `src/lib/server/message-metadata-handler.ts` - Where providerMetadata is accessed
- `src/lib/server/chat-response-service.ts` - Where onFinish is configured
- `src/lib/server/diagram-generation-service.ts` - Non-streaming version (works correctly)
- `docs/CACHE_TOKEN_FIX_SUMMARY.md` - Previous documentation claiming it was working

## Date

November 5, 2025

