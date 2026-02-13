# Smart Icon Search API - Server-Side Batch Endpoint

## Overview

The Smart Icon Search API endpoint provides intelligent, AI-powered icon selection for batches of diagram nodes with built-in caching for optimal performance.

**Endpoint**: `POST /api/icons/smart-search`

## Features

- ✅ **Batch Processing**: Handle up to 50 nodes in a single request
- ✅ **Intelligent Caching**: Checks cache for each node before making external API calls
- ✅ **Cache-aware Results**: Returns both cached and newly fetched results seamlessly
- ✅ **Unified Response**: Single consistent response format regardless of cache hits/misses
- ✅ **Performance Metrics**: Detailed metadata about cache efficiency and processing time
- ✅ **Redis/Memory Support**: Works with both Redis (production) and Memory cache (development)

## How It Works

```
┌─────────────────────────────────────────────────────────┐
│ 1. Receive batch request with N nodes                    │
├─────────────────────────────────────────────────────────┤
│ 2. Check cache for each node label + context            │
│    - Cache key: smart-icon:{label}:{context}            │
│    - TTL: 7 days                                         │
├─────────────────────────────────────────────────────────┤
│ 3. Separate nodes into:                                  │
│    - Cached nodes (return immediately)                   │
│    - Uncached nodes (need API call)                     │
├─────────────────────────────────────────────────────────┤
│ 4. If uncached nodes exist:                             │
│    - Send batch request to icon service                  │
│    - Get AI-powered icon selections                      │
│    - Cache new results                                   │
├─────────────────────────────────────────────────────────┤
│ 5. Combine cached + new results                         │
│    - Return unified BatchSmartSearchResult               │
│    - Include cache statistics in metadata               │
└─────────────────────────────────────────────────────────┘
```

## Request Format

### Request Body

```typescript
interface BatchSmartSearchRequest {
  // Array of nodes to find icons for (1-50 nodes)
  nodes: BatchNode[];
  
  // Optional diagram-level context
  diagramContext?: DiagramContext;
  
  // Number of top results to fetch per node before LLM selection (1-20)
  topK?: number;
  
  // Optional category filter
  category?: string;
  
  // Optional source filter  
  source?: string;
}

interface BatchNode {
  // Unique identifier for the node
  id: string;
  
  // Search label (used to find matching icons)
  label: string;
  
  // Optional node-specific context (flat key-value pairs)
  context?: Record<string, string | number | boolean>;
}

interface DiagramContext {
  [key: string]: string | number | boolean;
}
```

### Example Request

```json
{
  "nodes": [
    {
      "id": "node-1",
      "label": "database",
      "context": {
        "type": "postgres",
        "role": "primary"
      }
    },
    {
      "id": "node-2",
      "label": "api server",
      "context": {
        "platform": "nodejs"
      }
    },
    {
      "id": "node-3",
      "label": "load balancer"
    }
  ],
  "diagramContext": {
    "type": "architecture",
    "platform": "aws"
  },
  "topK": 5
}
```

## Response Format

### Response Body

```typescript
interface BatchSmartSearchResult {
  // Map of node IDs to their selected icons
  results: Record<string, NodeIconResult>;
  
  // List of nodes that failed to get icons
  failedNodes?: Array<{
    nodeId: string;
    reason: string;
  }>;
  
  // Performance and cache statistics
  metadata: {
    totalNodes: number;
    cachedNodes: number;
    searchedNodes: number;
    took: number;              // Total time in ms
    llmProcessingTime?: number; // LLM processing time in ms
    searchTime?: number;        // Vector search time in ms
  };
}

interface NodeIconResult {
  iconUrl: string;      // Full URL to the icon image
  iconName: string;     // Human-readable name of the icon
  nodeLabel: string;    // Original label of the node
  iconId?: string;      // Icon ID for reference
}
```

### Example Response

```json
{
  "results": {
    "node-1": {
      "iconUrl": "https://icons.terrastruct.com/tech/postgres.svg",
      "iconName": "PostgreSQL",
      "nodeLabel": "database",
      "iconId": "postgres-icon"
    },
    "node-2": {
      "iconUrl": "https://icons.terrastruct.com/tech/nodejs.svg",
      "iconName": "Node.js",
      "nodeLabel": "api server",
      "iconId": "nodejs-icon"
    },
    "node-3": {
      "iconUrl": "https://icons.terrastruct.com/aws/load-balancer.svg",
      "iconName": "AWS Load Balancer",
      "nodeLabel": "load balancer",
      "iconId": "aws-lb-icon"
    }
  },
  "failedNodes": [],
  "metadata": {
    "totalNodes": 3,
    "cachedNodes": 1,
    "searchedNodes": 2,
    "took": 450,
    "llmProcessingTime": 320,
    "searchTime": 80
  }
}
```

## Caching Strategy

### Cache Key Format

```
smart-icon:{label}:{context}
```

**Examples**:
- `smart-icon:database:{"type":"postgres"}`
- `smart-icon:api server:{"platform":"nodejs"}`
- `smart-icon:load balancer:`

### Cache TTL

- **Duration**: 7 days
- **Provider**: Redis (production) or Memory (development)
- **Invalidation**: Automatic after TTL expires

### Cache Benefits

1. **Reduced Latency**: Cached results return in ~5ms vs 200-500ms for API calls
2. **Cost Savings**: No LLM usage for cached results
3. **Scalability**: Reduces load on icon search service
4. **Consistency**: Same node label + context always returns same icon

## Usage Examples

### Basic Usage (JavaScript/TypeScript)

```typescript
import type { BatchSmartSearchRequest, BatchSmartSearchResult } from '@/lib/api/icon-api/models';

async function getIconsForNodes(nodes: Array<{ id: string; label: string }>) {
  const request: BatchSmartSearchRequest = {
    nodes: nodes.map(node => ({
      id: node.id,
      label: node.label,
    })),
  };

  const response = await fetch('/api/icons/smart-search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch icons: ${response.statusText}`);
  }

  const result: BatchSmartSearchResult = await response.json();
  return result;
}

// Example usage
const nodes = [
  { id: 'db', label: 'database' },
  { id: 'api', label: 'api server' },
];

const icons = await getIconsForNodes(nodes);
console.log(`Got ${Object.keys(icons.results).length} icons`);
console.log(`Cache hit rate: ${(icons.metadata.cachedNodes / icons.metadata.totalNodes * 100).toFixed(1)}%`);
```

### With Context

```typescript
const request: BatchSmartSearchRequest = {
  nodes: [
    {
      id: 'db-1',
      label: 'database',
      context: {
        type: 'mysql',
        region: 'us-east-1',
      },
    },
    {
      id: 'db-2',
      label: 'database',
      context: {
        type: 'postgres',
        region: 'eu-west-1',
      },
    },
  ],
  diagramContext: {
    type: 'infrastructure',
    platform: 'aws',
  },
  topK: 5,
};

const result = await fetch('/api/icons/smart-search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(request),
});
```

### Integration with Diagram Generation

```typescript
import { extractNodesFromD2 } from '@/lib/services/d2-parser';
import type { BatchNode } from '@/lib/api/icon-api/models';

async function enrichDiagramWithIcons(d2Code: string) {
  // 1. Extract nodes from D2 code
  const nodes = extractNodesFromD2(d2Code);
  
  // 2. Convert to BatchNode format
  const batchNodes: BatchNode[] = nodes.map(node => ({
    id: node.id,
    label: node.label || node.id,
    context: {
      isContainer: node.isContainer,
      hasLabel: !!node.label,
    },
  }));
  
  // 3. Get icons via smart search (with caching!)
  const response = await fetch('/api/icons/smart-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nodes: batchNodes }),
  });
  
  const result = await response.json();
  
  // 4. Apply icons to D2 code
  let enrichedCode = d2Code;
  for (const [nodeId, iconResult] of Object.entries(result.results)) {
    enrichedCode = insertIconIntoNode(enrichedCode, nodeId, iconResult.iconUrl);
  }
  
  return enrichedCode;
}
```

## Error Handling

### Error Responses

```typescript
// 400 Bad Request - Invalid input
{
  "error": "Each node must have 'id' and 'label' fields"
}

// 500 Internal Server Error - API key not configured
{
  "error": "Icon API key not configured"
}

// 504 Gateway Timeout - Request timeout
{
  "error": "Smart icon search timeout"
}
```

### Handling Partial Failures

Some nodes might fail while others succeed. Always check `failedNodes`:

```typescript
const result = await fetch('/api/icons/smart-search', {
  method: 'POST',
  body: JSON.stringify(request),
});

const data: BatchSmartSearchResult = await result.json();

// Check for failed nodes
if (data.failedNodes && data.failedNodes.length > 0) {
  console.warn('Some nodes failed:', data.failedNodes);
  
  // Use fallback icons for failed nodes
  for (const failed of data.failedNodes) {
    console.log(`Node ${failed.nodeId} failed: ${failed.reason}`);
    // Apply default icon
  }
}

// Use successful results
for (const [nodeId, iconResult] of Object.entries(data.results)) {
  applyIcon(nodeId, iconResult.iconUrl);
}
```

## Performance Characteristics

### Latency Breakdown

| Scenario | Latency | Description |
|----------|---------|-------------|
| **100% Cache Hit** | ~5-10ms | All nodes found in cache |
| **0% Cache Hit** | ~300-800ms | All nodes need API call + LLM |
| **Mixed (typical)** | ~150-400ms | 50-80% cache hit rate |

### Cache Hit Rate (Expected)

- **First request**: 0% (cold start)
- **Subsequent requests**: 70-90% (same labels)
- **Steady state**: 80-95% (common patterns cached)

### Scalability

- **Max nodes per request**: 50
- **Timeout**: 30 seconds
- **Concurrent requests**: Limited by Next.js/Redis
- **Cache storage**: ~1KB per cached result

## Configuration

### Environment Variables

```bash
# Required: Icon Search API key
ICON_SEARCH_API_KEY=your-api-key-here

# Cache provider (redis or memory)
CACHE_PROVIDER=redis

# Redis configuration (if using redis)
REDIS_URL=redis://localhost:6379
```

### Cache Configuration

Located in the route file:

```typescript
const TIMEOUT_MS = 30000;                    // 30 seconds
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const CACHE_KEY_PREFIX = 'smart-icon:';
```

## Monitoring and Debugging

### Debug Logs

All debug logs include the `RAJA` prefix for easy filtering:

```bash
# Filter debug logs
grep "RAJA" logs.txt

# Example output:
💾 RAJA Cache hit for node "db-1" (label: "database")
🔍 RAJA Cache miss for node "api-1" (label: "api server")
📊 RAJA Cache stats: 5 cached, 7 uncached
✅ RAJA Smart icon search complete: 12 total results (5 from cache, 7 from service)
```

### Performance Monitoring

Monitor these metrics:

```typescript
const metrics = {
  cacheHitRate: result.metadata.cachedNodes / result.metadata.totalNodes,
  avgLatency: result.metadata.took / result.metadata.totalNodes,
  llmUsage: result.metadata.llmProcessingTime > 0,
};

console.log('Cache hit rate:', (metrics.cacheHitRate * 100).toFixed(1) + '%');
console.log('Avg latency per node:', metrics.avgLatency.toFixed(0) + 'ms');
```

## Testing

### Manual Testing with curl

```bash
# Test with 3 nodes
curl -X POST http://localhost:3000/api/icons/smart-search \
  -H "Content-Type: application/json" \
  -d '{
    "nodes": [
      { "id": "n1", "label": "database" },
      { "id": "n2", "label": "api server" },
      { "id": "n3", "label": "load balancer" }
    ]
  }'

# Test with context
curl -X POST http://localhost:3000/api/icons/smart-search \
  -H "Content-Type: application/json" \
  -d '{
    "nodes": [
      { 
        "id": "db1", 
        "label": "database",
        "context": { "type": "postgres" }
      }
    ],
    "diagramContext": {
      "platform": "aws"
    }
  }'
```

### Testing Cache Behavior

```bash
# First request (should be slow, no cache hits)
time curl -X POST http://localhost:3000/api/icons/smart-search \
  -H "Content-Type: application/json" \
  -d '{"nodes":[{"id":"n1","label":"database"}]}'
# Expected: ~300-500ms

# Second request (should be fast, cache hit)
time curl -X POST http://localhost:3000/api/icons/smart-search \
  -H "Content-Type: application/json" \
  -d '{"nodes":[{"id":"n1","label":"database"}]}'
# Expected: ~5-10ms
```

## Future Enhancements

Potential improvements for future iterations:

1. **Cache Warming**: Pre-populate cache with common labels
2. **Cache Analytics**: Track hit rates, popular labels, etc.
3. **Partial Updates**: Return cached results immediately, update uncached async
4. **Cache Invalidation**: Manual cache clearing endpoint
5. **Rate Limiting**: Per-user or per-IP rate limits
6. **Batch Size Optimization**: Dynamic batching based on cache hit rate

## Related Documentation

- [Icon Search API Documentation](./api-icon-search.md)
- [Architecture: AI Icon Intelligence](./architecture-ai-icon-intelligence.md)
- [Cache Configuration](./cache-configuration.md)

---

**Last Updated**: February 12, 2026  
**API Version**: 1.0.0  
**Status**: Production Ready
