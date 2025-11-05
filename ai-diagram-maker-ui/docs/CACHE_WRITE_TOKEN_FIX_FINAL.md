# Cache Write Token Tracking Fix - Final Solution

**Date**: November 5, 2025  
**Issue**: Cache write tokens (`cacheCreationInputTokens`) were not being captured and saved to the database

## Root Cause

The AI SDK v5 has a **timing issue** where:

1. ⏱️ `messageMetadata('finish')` callback runs at time T
2. ⏱️ `onFinish` callback runs at time T+3ms (LATER)

The `providerMetadata` containing cache write tokens is only available in the `onFinish` callback, but by then the `messageMetadata` callback has already completed and the metadata has been streamed to the client.

**Evidence from logs:**
```
[2025-11-05T03:59:29.332Z] messageMetadata callback processing 'finish'
  → Is capturedMetadata available?: false
  → Cache write tokens (final): 0

[2025-11-05T03:59:29.335Z] onFinish callback START
  → cache_creation_input_tokens: 10927 ✅ (but too late!)
```

## Solution: Provider Metadata Store Pattern

We implemented a server-side store pattern using **Redis/Vercel KV** to bridge the timing gap:

### 1. **Server-Side Storage** (`provider-metadata-store.ts`)
- **Dual-backend**: In-memory for local dev, Redis for production
- Uses existing `CACHE_PROVIDER` env var pattern
- 5-minute TTL with automatic expiration
- Stores providerMetadata keyed by message ID
- Works across serverless function instances in Vercel (Redis mode)

### 2. **Capture in onFinish** (`chat-response-service.ts`)
```typescript
onFinish: (result) => {
  const messageId = generatedMessageId;
  if (messageId && result.providerMetadata) {
    providerMetadataStore.set(messageId, result.providerMetadata);
  }
}
```

### 3. **API Endpoint** (`/api/provider-metadata/[messageId]/route.ts`)
- Retrieves stored provider metadata by message ID
- Extracts cache write tokens from both possible locations:
  - `anthropic.usage.cache_creation_input_tokens`
  - `anthropic.cacheCreationInputTokens`

### 4. **Client-Side Fetch** (`useD2CodeProcessor.ts`)
```typescript
// Before saving to database, fetch provider metadata
const response = await fetch(`/api/provider-metadata/${message.id}`);
if (response.ok) {
  const providerData = await response.json();
  metadata = {
    ...metadata,
    cacheWriteInputTokens: providerData.cacheWriteInputTokens
  };
}
```

## Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│ 1. streamText() starts                                       │
│    → generateMessageId() creates ID                          │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. Stream completes                                          │
│    → messageMetadata('finish') runs                          │
│      ⚠️ providerMetadata NOT available yet                   │
│      → Returns metadata with cacheWriteInputTokens: 0        │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. onFinish() runs (3ms later)                               │
│    → providerMetadata IS available ✅                        │
│    → providerMetadataStore.set(messageId, metadata)          │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. Client receives message                                   │
│    → onFinish (client-side) in useChatInterface              │
│    → Calls saveDiagramToDatabase()                           │
└───────────────────┬─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. Before saving to DB                                       │
│    → fetch(`/api/provider-metadata/${message.id}`)           │
│    → Merge cacheWriteInputTokens into metadata               │
│    → Save to database with correct cache write tokens ✅     │
└─────────────────────────────────────────────────────────────┘
```

## Files Modified

1. **Created**:
   - `src/lib/server/provider-metadata-store.ts` - In-memory store
   - `src/app/api/provider-metadata/[messageId]/route.ts` - API endpoint

2. **Modified**:
   - `src/lib/server/chat-response-service.ts` - Store metadata in onFinish
   - `src/lib/server/message-metadata-handler.ts` - Document limitation
   - `src/hooks/useD2CodeProcessor.ts` - Fetch and merge metadata

## Testing

**Test Scenario**: Fresh cache creation (after 5-minute expiry or server restart)

Expected logs:
```
RAJA === onFinish providerMetadata ===
RAJA cache_creation_input_tokens (from usage): 10927
RAJA Stored provider metadata for message: msg-1234

RAJA Fetched provider metadata for message: msg-1234
RAJA Cache write tokens from provider: 10927
RAJA Updated metadata with cache write tokens: 10927

RAJA === Saving to DiagramConversation ===
RAJA Cache WRITE tokens: 10927 ✅
```

## Why This Works

1. **Timing Independent**: Doesn't rely on callback execution order
2. **Reliable**: Provider metadata is always available in onFinish
3. **Serverless Compatible**: Uses Redis/Vercel KV instead of in-memory storage
4. **Clean Separation**: Server-side capture, client-side merge
5. **TTL Protection**: Automatic Redis expiration prevents stale data
6. **Graceful Degradation**: Falls back to 0 if metadata not found
7. **Production Ready**: Works across multiple Vercel serverless instances

## Local vs Production

The solution uses **CACHE_PROVIDER** to determine which backend to use:

### Local Development (`CACHE_PROVIDER=memory`)
- Uses in-memory Map storage
- No Redis connection required
- Automatic cleanup of expired entries
- Perfect for dev/testing

### Production/Vercel (`CACHE_PROVIDER=redis`)
- Uses Vercel KV (Upstash Redis)
- Serverless-compatible (HTTP-based)
- Global edge network for low latency
- Works across multiple serverless instances

**Environment Variables:**
```bash
# Local development (default)
CACHE_PROVIDER=memory

# Production/Vercel
CACHE_PROVIDER=redis
KV_REST_API_URL=<your-vercel-kv-url>
KV_REST_API_TOKEN=<your-vercel-kv-token>
```

Or legacy Redis vars:
```bash
REDIS_URL=<your-redis-url>
REDIS_TOKEN=<your-redis-token>
```

## Cost Impact

With this fix, cache write tokens (e.g., 10,927 tokens × $3.75/MTok = $0.041) are now properly tracked, ensuring:
- ✅ Accurate cost calculations
- ✅ Correct credit deductions  
- ✅ Database consistency with Anthropic console

## Related Documentation

- `docs/PROVIDER_METADATA_INVESTIGATION.md` - Investigation process
- `docs/CACHE_TOKEN_FIX_SUMMARY.md` - Previous (incomplete) fix attempt
- `docs/PROMPT_CACHING_ANALYSIS.md` - Cache behavior analysis

