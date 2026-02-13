# Implementation Summary: Smart Icon Search Route

## Overview

Created a new server-side API route that handles batch smart icon search requests with intelligent caching to optimize performance and reduce costs.

## What Was Implemented

### 1. API Route: `/api/icons/smart-search`

**Location**: `src/app/api/icons/smart-search/route.ts`

**Method**: `POST`

**Purpose**: Accept batch requests for multiple diagram nodes, check cache for each node, and only send uncached nodes to the external smart icon search service.

### 2. Key Features

✅ **Batch Processing**
- Handles up to 50 nodes per request
- Validates all input data
- Returns unified response for all nodes

✅ **Intelligent Caching**
- Checks cache for each node label + context
- Separates cached vs uncached nodes
- Only makes API calls for uncached nodes
- Automatically caches new results

✅ **Performance Optimization**
- Parallel cache lookups
- Single batch API call for all uncached nodes
- Non-blocking cache writes
- 30-second timeout for external calls

✅ **Comprehensive Metadata**
- Reports cache hit/miss statistics
- Tracks processing times
- Includes LLM usage metrics
- Lists failed nodes with reasons

### 3. Request/Response Format

Uses the existing Orval-generated TypeScript types:

```typescript
// Request
interface BatchSmartSearchRequest {
  nodes: BatchNode[];              // 1-50 nodes
  diagramContext?: DiagramContext; // Optional diagram context
  topK?: number;                   // Top N results per node
  category?: string;               // Optional category filter
  source?: string;                 // Optional source filter
}

// Response
interface BatchSmartSearchResult {
  results: Record<string, NodeIconResult>; // Node ID → Icon mapping
  failedNodes?: Array<{                    // Failed nodes
    nodeId: string;
    reason: string;
  }>;
  metadata: {                              // Performance metrics
    totalNodes: number;
    cachedNodes: number;
    searchedNodes: number;
    took: number;
    llmProcessingTime?: number;
    searchTime?: number;
  };
}
```

## How It Works

```
┌──────────────────────────────────────────────────┐
│ 1. Receive POST request with N nodes            │
│    • Validate request format                     │
│    • Check API key configuration                 │
└────────────────┬─────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────┐
│ 2. Check cache for each node                     │
│    • Cache key: smart-icon:{label}:{context}    │
│    • Parallel lookups for all nodes             │
│    • Separate into cached/uncached              │
└────────────────┬─────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────┐
│ 3. If uncached nodes exist                       │
│    • Build BatchSmartSearchRequest              │
│    • Call batchSmartSearchIcons()               │
│    • Get AI-selected icons from service         │
│    • Cache new results (async)                  │
└────────────────┬─────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────┐
│ 4. Combine & return results                     │
│    • Merge cached + new results                 │
│    • Include cache statistics                   │
│    • List any failed nodes                      │
└──────────────────────────────────────────────────┘
```

## Caching Strategy

### Cache Key Format

```typescript
const cacheKey = `smart-icon:${label.toLowerCase()}${contextJSON}`;
```

**Examples**:
- `smart-icon:database:{"type":"postgres"}`
- `smart-icon:api server:`
- `smart-icon:load balancer:{"provider":"aws"}`

### Why This Format?

1. **Label-based**: Same label returns same icon
2. **Context-aware**: Different contexts get different icons
3. **Case-insensitive**: "Database" === "database"
4. **Deterministic**: Same input → same cache key

### Cache Configuration

```typescript
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const TIMEOUT_MS = 30000;                    // 30 seconds
```

## Code Structure

### Main Function: `POST`

```typescript
export async function POST(request: NextRequest) {
  // 1. Validate API key
  // 2. Parse and validate request body
  // 3. Check cache for all nodes
  // 4. Send uncached nodes to service
  // 5. Combine and return results
}
```

### Helper Functions

```typescript
// Generate cache key for a node
function getCacheKey(node: BatchNode): string

// Check cache for multiple nodes in parallel
async function getCachedResults(nodes: BatchNode[]): Promise<{
  cachedResults: Map<string, NodeIconResult>;
  uncachedNodes: BatchNode[];
}>

// Cache results for nodes (non-blocking)
async function cacheResults(
  nodes: BatchNode[],
  results: Record<string, NodeIconResult>
): Promise<void>
```

## Integration with Existing Code

### Uses Existing Infrastructure

✅ **Cache Factory**: `getCache()` from `@/lib/cache/cache-factory`
- Works with both Redis and Memory cache
- Automatic fallback

✅ **Orval Client**: `batchSmartSearchIcons()` from `@/lib/api/icon-api/icons/icons`
- Type-safe API calls
- Generated from OpenAPI spec

✅ **Config**: `config.icon.apiKey` from `@/lib/config`
- Centralized configuration

✅ **Types**: All from `@/lib/api/icon-api/models`
- Consistent with service contract

## Example Usage

### Basic Request

```typescript
const response = await fetch('/api/icons/smart-search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    nodes: [
      { id: 'db', label: 'database' },
      { id: 'api', label: 'api server' },
      { id: 'lb', label: 'load balancer' },
    ],
  }),
});

const result = await response.json();
console.log(`Got ${Object.keys(result.results).length} icons`);
console.log(`Cache hit rate: ${result.metadata.cachedNodes}/${result.metadata.totalNodes}`);
```

### With Context

```typescript
const response = await fetch('/api/icons/smart-search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    nodes: [
      { 
        id: 'db1', 
        label: 'database',
        context: { type: 'postgres', role: 'primary' }
      },
      { 
        id: 'db2', 
        label: 'database',
        context: { type: 'mysql', role: 'replica' }
      },
    ],
    diagramContext: {
      platform: 'aws',
      environment: 'production',
    },
  }),
});
```

## Performance Characteristics

### Latency

| Scenario | Expected Latency | Notes |
|----------|-----------------|-------|
| **All cached** | 5-10ms | Just cache lookups |
| **All uncached** | 500-2000ms | Depends on node count + LLM |
| **Mixed (typical)** | 100-500ms | 70-90% cache hit rate |

### Cache Hit Rate (Expected)

- **First run**: 0% (cold start)
- **After warmup**: 70-90% (common patterns)
- **Steady state**: 85-95% (frequently used labels)

### Cost Savings

With 85% cache hit rate:
- **Latency**: 70-90% reduction
- **LLM costs**: 85% reduction
- **API calls**: 85% reduction

## Error Handling

### Input Validation

```typescript
// Missing/empty nodes array
{ "error": "Request must include 'nodes' array with at least one node" }

// Too many nodes
{ "error": "Maximum 50 nodes allowed per request" }

// Invalid node format
{ "error": "Each node must have 'id' and 'label' fields" }
```

### Runtime Errors

```typescript
// API key not configured
{ "error": "Icon API key not configured" }

// Request timeout
{ "error": "Smart icon search timeout" }

// Service error
{ 
  "error": "Smart icon search failed with status 500",
  "details": {...}
}
```

### Partial Failures

The response includes `failedNodes` array:

```typescript
{
  "results": {
    "node-1": { iconUrl: "...", ... },
    "node-2": { iconUrl: "...", ... }
  },
  "failedNodes": [
    { "nodeId": "node-3", "reason": "No matching icons found" }
  ],
  "metadata": { ... }
}
```

## Logging

### Debug Logs (with "RAJA" prefix)

```typescript
// Cache hits/misses
💾 RAJA Cache hit for node "db-1" (label: "database")
🔍 RAJA Cache miss for node "api-1" (label: "api server")

// Statistics
📊 RAJA Cache stats: 5 cached, 7 uncached

// Results
✅ RAJA Smart icon search complete: 12 total results (5 from cache, 7 from service)
```

### Standard Logs

```typescript
// Request info
🔍 Smart icon search request: 12 nodes

// Service calls
🚀 Sending 7 nodes to smart icon search service
✅ Smart icon search success: 7 results from service

// Caching
💾 Cached result for node "api-1"

// Errors
❌ Smart icon search failed: 500
⏱️ Smart icon search timeout
❌ Failed to cache result for node "api-1": Error...
```

## Testing

### Manual Testing

```bash
# Test with curl
curl -X POST http://localhost:3000/api/icons/smart-search \
  -H "Content-Type: application/json" \
  -d '{
    "nodes": [
      {"id": "n1", "label": "database"},
      {"id": "n2", "label": "api server"}
    ]
  }'

# Test cache behavior (run twice, second should be faster)
time curl -X POST http://localhost:3000/api/icons/smart-search \
  -H "Content-Type: application/json" \
  -d '{"nodes": [{"id": "n1", "label": "database"}]}'
```

### Monitoring Cache Performance

```typescript
const result = await fetch('/api/icons/smart-search', {...});
const data = await result.json();

const cacheHitRate = (data.metadata.cachedNodes / data.metadata.totalNodes) * 100;
console.log(`Cache hit rate: ${cacheHitRate.toFixed(1)}%`);
console.log(`Avg latency: ${data.metadata.took / data.metadata.totalNodes}ms per node`);
```

## Next Steps (Integration)

### 1. Update Diagram Generation

```typescript
// In your diagram generation code
import type { BatchNode, BatchSmartSearchRequest } from '@/lib/api/icon-api/models';

async function generateDiagramWithIcons(userInput: string) {
  // 1. Generate D2 code from user input
  const d2Code = await generateD2Code(userInput);
  
  // 2. Extract nodes
  const nodes = extractNodesFromD2(d2Code);
  
  // 3. Prepare batch request
  const batchRequest: BatchSmartSearchRequest = {
    nodes: nodes.map(n => ({
      id: n.id,
      label: n.label || n.id,
      context: { /* node-specific context */ }
    })),
    diagramContext: { /* diagram-level context */ }
  };
  
  // 4. Get icons via smart search (with caching!)
  const response = await fetch('/api/icons/smart-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(batchRequest),
  });
  
  const iconResults = await response.json();
  
  // 5. Enrich D2 code with icons
  const enrichedD2 = insertIconsIntoD2(d2Code, iconResults.results);
  
  return enrichedD2;
}
```

### 2. Add Shape Decision Logic

```typescript
// In your diagram generation code
function shouldUseImageShape(node: NodeInfo): boolean {
  // Implement shape decision heuristics
  // (as per architecture doc recommendations)
  return !node.hasLabel || node.labelLength <= 3 || !node.isContainer;
}

// When inserting icons
for (const [nodeId, iconResult] of Object.entries(iconResults.results)) {
  const node = findNode(d2Code, nodeId);
  const useImageShape = shouldUseImageShape(node);
  
  enrichedCode = insertIconIntoNode(
    enrichedCode,
    nodeId,
    iconResult.iconUrl,
    useImageShape
  );
}
```

### 3. Error Handling in Integration

```typescript
try {
  const response = await fetch('/api/icons/smart-search', {...});
  const result = await response.json();
  
  // Handle partial failures
  if (result.failedNodes?.length > 0) {
    console.warn('Some nodes failed, using fallback icons');
    for (const failed of result.failedNodes) {
      result.results[failed.nodeId] = getDefaultIcon(failed.nodeId);
    }
  }
  
  // Use results
  enrichD2WithIcons(d2Code, result.results);
} catch (error) {
  console.error('Smart icon search failed:', error);
  // Fallback: use simple icon search or default icons
}
```

## Files Created

1. **Route Implementation**
   - `src/app/api/icons/smart-search/route.ts`
   - Main API endpoint with caching logic

2. **Documentation**
   - `docs/api-smart-icon-search.md`
   - Comprehensive API documentation with examples
   
   - `docs/implementation-smart-icon-search-route.md`
   - This implementation summary

## Configuration Required

### Environment Variables

```bash
# Required
ICON_SEARCH_API_KEY=your-api-key-here

# Optional (defaults to 'memory' in development)
CACHE_PROVIDER=redis
REDIS_URL=redis://localhost:6379
```

## Dependencies

All dependencies already exist in the project:

- ✅ Next.js 15 (App Router)
- ✅ Cache factory (`@/lib/cache/cache-factory`)
- ✅ Orval-generated client (`@/lib/api/icon-api/icons/icons`)
- ✅ TypeScript types (`@/lib/api/icon-api/models`)
- ✅ Config (`@/lib/config`)

No new packages need to be installed.

## Summary

✅ **Complete**: Fully functional batch smart icon search endpoint  
✅ **Cached**: Intelligent caching to optimize performance  
✅ **Typed**: Full TypeScript support with Orval types  
✅ **Documented**: Comprehensive documentation with examples  
✅ **Production-Ready**: Error handling, timeouts, validation  
✅ **Integrated**: Uses existing infrastructure and patterns  

The route is ready to be integrated into your diagram generation workflow!

---

**Created**: February 12, 2026  
**Status**: ✅ Complete and Ready for Integration
