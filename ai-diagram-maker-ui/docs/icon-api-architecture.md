# Icon API Architecture

This document illustrates the architecture and data flow of the icon search system after migration to the orval-generated client.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Components                        │
│  (d2-icon-enrichment.ts, IconShapeHint.tsx, etc.)              │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                   Icon Search Service                            │
│                (icon-search.ts)                                  │
│  - searchIcon(query)                                             │
│  - searchIconsBatch(queries)                                     │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼ fetch('/api/icons/search')
┌─────────────────────────────────────────────────────────────────┐
│                 Next.js API Route                                │
│          (/api/icons/search/route.ts)                            │
│  - Handles caching (Redis/Memory)                                │
│  - Rate limiting                                                 │
│  - Request validation                                            │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼ Uses orval-generated client
┌─────────────────────────────────────────────────────────────────┐
│              Orval-Generated Client                              │
│       (icon-api/icons/icons.ts)                                  │
│  - searchIcons(request, options)                                 │
│  - Type-safe request/response                                    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼ Uses custom-fetch.ts
┌─────────────────────────────────────────────────────────────────┐
│                  Custom Fetch Mutator                            │
│              (custom-fetch.ts)                                   │
│  - Adds base URL                                                 │
│  - Injects API key                                               │
│  - Handles errors                                                │
│  - Returns typed response                                        │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼ HTTP POST
┌─────────────────────────────────────────────────────────────────┐
│              External Icon Search API                            │
│         (ai-diagram-maker-icons service)                         │
│  - POST /api/v1/icons/search                                     │
│  - Returns SearchResult with Icon[]                              │
└─────────────────────────────────────────────────────────────────┘
```

## Data Flow

### Request Flow

1. **Component/Service Layer**
   ```typescript
   // d2-icon-enrichment.ts calls icon-search.ts
   const iconUrl = await searchIcon('database');
   ```

2. **Icon Search Service**
   ```typescript
   // Calls Next.js API route
   const response = await fetch('/api/icons/search?q=database&limit=1');
   const data = await response.json();
   // Returns: { results: Icon[], total, query, took }
   ```

3. **Next.js API Route**
   ```typescript
   // Checks cache first
   const cached = await cache.get(cacheKey);
   if (cached) return cached;
   
   // Uses orval-generated client
   const response = await searchIcons({ query, limit });
   
   // Caches and returns result
   await cache.set(cacheKey, result);
   return result;
   ```

4. **Orval-Generated Client**
   ```typescript
   // Type-safe function call
   export const searchIcons = async (
     searchRequest: SearchRequest,
     options?: RequestInit
   ): Promise<searchIconsResponse> => {
     return customFetch(getSearchIconsUrl(), {
       ...options,
       method: 'POST',
       body: JSON.stringify(searchRequest)
     });
   }
   ```

5. **Custom Fetch**
   ```typescript
   // Adds base URL and API key
   const fullUrl = `${API_BASE_URL}/icons/search`;
   const headers = {
     'Content-Type': 'application/json',
     'x-api-key': apiKey
   };
   
   // Makes HTTP request
   const response = await fetch(fullUrl, { ...options, headers });
   
   // Returns wrapped response
   return { data, status, headers };
   ```

### Response Flow

```typescript
// External API Response
{
  icons: [
    {
      id: "aws-ec2-a1b2c3",
      name: "EC2",
      url: "https://cdn.example.com/icons/ec2.svg",
      keywords: ["compute", "server"],
      category: "AWS",
      subcategory: "compute",
      storageSource: "cdn",
      attribution: "AWS",
      license: "CC BY 4.0",
      importedAt: "2026-02-11T00:00:00Z"
    }
  ],
  total: 1,
  query: "database",
  took: 15
}

// ⬇️ Flows through custom-fetch (wrapped)

{
  data: { icons: [...], total: 1, query: "database", took: 15 },
  status: 200,
  headers: Headers
}

// ⬇️ API Route normalizes for backward compatibility

{
  results: [...],  // icons renamed to results
  total: 1,
  query: "database",
  took: 15
}

// ⬇️ Icon Search Service extracts URL

iconUrl = results[0].url
```

## Type Safety Chain

```typescript
// 1. OpenAPI Spec (YAML)
components:
  schemas:
    SearchResult:
      type: object
      properties:
        icons:
          type: array
          items:
            $ref: '#/components/schemas/Icon'
        total:
          type: integer

// 2. Orval Generation
npm run generate:icon-api

// 3. Generated Types (models/searchResult.ts)
export interface SearchResult {
  icons: Icon[];
  total: number;
  query: string;
  took: number;
}

// 4. Type Usage in Code
const response: searchIconsResponse = await searchIcons({ query: 'db' });
if (response.status === 200) {
  const result: SearchResult = response.data;
  const icons: Icon[] = result.icons;
}
```

## Environment Configuration

### Development
```env
# Server-side (API routes)
ICON_SEARCH_SERVER_URL=http://localhost:3000/api/v1
ICON_SEARCH_API_KEY=dev-api-key

# Client-side (browser)
NEXT_PUBLIC_ICON_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_ICON_API_KEY=dev-api-key  # Optional
```

### Production
```env
# Server-side
ICON_SEARCH_SERVER_URL=https://icons.aidiagrammaker.com/api/v1
ICON_SEARCH_API_KEY=prod-api-key-secure

# Client-side (typically not used in production)
NEXT_PUBLIC_ICON_API_URL=https://icons.aidiagrammaker.com/api/v1
```

## Caching Strategy

```
┌────────────────────────────────────────────────────────────┐
│                      Request Flow                          │
└────────────────────────────────────────────────────────────┘
                            │
                            ▼
                    ┌───────────────┐
                    │  Cache Check  │
                    └───────┬───────┘
                            │
                ┌───────────┴───────────┐
                │                       │
              HIT                      MISS
                │                       │
                ▼                       ▼
        ┌──────────────┐      ┌──────────────────┐
        │ Return Cache │      │ Call External API│
        └──────────────┘      └────────┬─────────┘
                                       │
                                       ▼
                              ┌──────────────────┐
                              │  Store in Cache  │
                              │   (TTL: 7 days)  │
                              └────────┬─────────┘
                                       │
                                       ▼
                              ┌──────────────────┐
                              │  Return Result   │
                              └──────────────────┘
```

### Cache Key Format
```
icon:search:{query_lowercase}:{limit}

Examples:
- icon:search:database:1
- icon:search:aws ec2:5
- icon:search:kubernetes:10
```

### Cache Provider
- **Development**: Memory cache (in-process)
- **Production**: Redis (via `REDIS_URL` and `REDIS_TOKEN`)

## Error Handling

```typescript
try {
  const response = await searchIcons({ query: 'database' });
  
  if (response.status === 200) {
    // Success case
    const { icons } = response.data;
    return icons;
  }
  
  if (response.status === 400) {
    // Bad request
    const error = response.data as ApiError;
    console.error('Invalid request:', error.error?.message);
  }
  
  if (response.status === 401) {
    // Unauthorized
    console.error('API key invalid or missing');
  }
  
  if (response.status === 500) {
    // Server error
    console.error('Icon search service error');
  }
  
} catch (error) {
  // Network error, timeout, etc.
  console.error('Request failed:', error);
}
```

## Performance Optimizations

### 1. Caching
- Server-side caching with 7-day TTL
- Reduces external API calls
- Improves response time

### 2. Parallel Requests
```typescript
// Batch icon search
const results = await searchIconsBatch(['database', 'server', 'storage']);
// Makes parallel requests with Promise.allSettled
```

### 3. Request Timeout
```typescript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), 5000);

await searchIcons({ query }, { signal: controller.signal });
```

### 4. Response Size Optimization
- API route normalizes response format
- Only essential data is cached
- Gzip compression for network transfer

## Security Considerations

### API Key Management
- Server-side keys stored in environment variables
- Never expose `ICON_SEARCH_API_KEY` to client
- Use `NEXT_PUBLIC_*` prefix only for non-sensitive data

### Request Validation
- Query parameter validation in API route
- Limit parameter constraints (1-100)
- Rate limiting to prevent abuse

### CORS Configuration
- Next.js API route acts as proxy
- Prevents direct client-to-external-API calls
- Centralized authentication and authorization

## Monitoring and Analytics

### Metrics to Track
1. **Cache Hit Rate**: Percentage of requests served from cache
2. **Response Time**: Average time to complete icon search
3. **Error Rate**: Percentage of failed requests
4. **Popular Searches**: Most frequently searched terms

### Logging
```typescript
// Success
console.log(`✅ Icon search success: found ${icons.length} results for "${query}"`);

// Cache hit
console.log(`💾 Cache hit for icon search: "${query}"`);

// Error
console.error(`❌ Icon search failed: ${status} ${message}`);

// Timeout
console.error(`⏱️ Icon search timeout for "${query}"`);
```

---

**Last Updated**: February 11, 2026
