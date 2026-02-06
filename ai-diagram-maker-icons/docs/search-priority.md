# Multi-Source Search with Priority

## Overview

The Icon Search API supports searching across multiple icon sources (custom, terrastruct, local) with intelligent priority-based routing. This document explains how the search behavior works depending on whether a source is specified in the request.

## Search Behavior

### 1. **Source Specified in Request** (Single-Source Search)

When you provide a `source` parameter in your search request, the API searches **only** that specific source:

```json
POST /api/icons/search
{
  "query": "database",
  "source": "custom"
}
```

**Behavior:**
- Searches only the specified source
- Returns results from that source only
- Returns empty results if no matches found in that source

### 2. **No Source Specified** (Priority-Based Multi-Source Search)

When you **omit** the `source` parameter, the API uses a priority-based search strategy:

```json
POST /api/icons/search
{
  "query": "database"
}
```

**Behavior:**
- Searches sources in priority order (defined in config)
- Returns results from the **first source** that has matches
- Continues to next source only if previous source had zero results
- Returns empty results if no matches found in any source

## Default Priority Order

The default priority order is configured in `lib/config/index.ts`:

```
1. custom      (highest priority)
2. terrastruct (medium priority)
3. local       (lowest priority)
```

### How Priority Search Works

```
Query: "database"
No source specified

Step 1: Search "custom" source
  ├─ Found 5 matches? ✅ Return these 5 results (STOP)
  └─ Found 0 matches? ❌ Continue to next source

Step 2: Search "terrastruct" source
  ├─ Found 12 matches? ✅ Return these 12 results (STOP)
  └─ Found 0 matches? ❌ Continue to next source

Step 3: Search "local" source
  ├─ Found 3 matches? ✅ Return these 3 results (STOP)
  └─ Found 0 matches? ❌ Return empty result
```

## Why Priority-Based Search?

### Benefits

1. **Custom Icons First**: Your custom-uploaded icons take precedence over default libraries
2. **Consistent Results**: Same query always returns from the same source (deterministic)
3. **Performance**: Stops searching as soon as matches are found
4. **Flexibility**: Override priority by specifying source explicitly

### Use Cases

#### Use Case 1: Custom Overrides
You have a custom "aws-lambda" icon that you prefer over the terrastruct version:

- Search without source → Returns your custom icon first
- Want terrastruct version? → Specify `"source": "terrastruct"`

#### Use Case 2: Fallback Strategy
Your custom library is specialized, terrastruct is comprehensive:

- Search for niche icon → Custom source checked first
- Not in custom? → Automatically falls back to terrastruct
- Not in terrastruct? → Falls back to local

## Configuration

### Current Configuration

Located in `lib/config/index.ts`:

```typescript
const searchSourcePriority: StorageSource[] = ["custom", "terrastruct", "local"];
```

### Changing Priority Order

To modify the priority order:

1. Edit `lib/config/index.ts`
2. Update the `searchSourcePriority` array in `loadConfig()`
3. Restart the application

Example - Prioritize terrastruct over custom:

```typescript
const searchSourcePriority: StorageSource[] = ["terrastruct", "custom", "local"];
```

### Future: Environment Variable Configuration

To make this configurable via environment variables:

```typescript
const priorityEnv = process.env.SEARCH_SOURCE_PRIORITY;
const searchSourcePriority: StorageSource[] = priorityEnv 
  ? priorityEnv.split(',') as StorageSource[]
  : ["custom", "terrastruct", "local"];
```

Then set in `.env`:
```
SEARCH_SOURCE_PRIORITY=custom,terrastruct,local
```

## API Examples

### Example 1: Priority Search (No Source)

**Request:**
```bash
curl -X POST https://your-api.com/api/icons/search \
  -H "x-api-key: your-key" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "database server",
    "limit": 10
  }'
```

**Response:**
```json
{
  "icons": [
    {
      "id": "custom-database-xyz",
      "name": "Database Server",
      "storageSource": "custom",
      ...
    }
  ],
  "total": 1,
  "query": "database server",
  "took": 3.2
}
```

Note: Result came from "custom" source (highest priority).

### Example 2: Specific Source Search

**Request:**
```bash
curl -X POST https://your-api.com/api/icons/search \
  -H "x-api-key: your-key" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "database server",
    "source": "terrastruct",
    "limit": 10
  }'
```

**Response:**
```json
{
  "icons": [
    {
      "id": "terrastruct-database-abc",
      "name": "Database Server",
      "storageSource": "terrastruct",
      ...
    }
  ],
  "total": 1,
  "query": "database server",
  "took": 2.8
}
```

Note: Only searched "terrastruct" source as specified.

### Example 3: Category + Priority Search

**Request:**
```bash
curl -X POST https://your-api.com/api/icons/search \
  -H "x-api-key: your-key" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "server",
    "category": "aws"
  }'
```

**Behavior:**
1. Search custom source + aws category
2. If no results, search terrastruct source + aws category
3. If no results, search local source + aws category

## Debug Logging

The search service logs its priority decisions with the "RAJA" prefix for easy filtering:

```
RAJA [IconSearch] No source specified, using priority order: custom -> terrastruct -> local
RAJA [IconSearch] No results in source: custom, trying next...
RAJA [IconSearch] Found 12 results in source: terrastruct
```

### View Logs

```bash
# Filter for search priority logs
grep "RAJA.*IconSearch" logs/application.log

# Watch real-time
tail -f logs/application.log | grep "RAJA"
```

## Implementation Details

### Code Structure

**Configuration** (`lib/config/index.ts`):
- Defines `searchSourcePriority` array
- Default: `["custom", "terrastruct", "local"]`

**Search Service** (`lib/services/icon-search.ts`):
- `search()` - Main entry point
- `_searchSingleSource()` - Private method to search one source

**Algorithm:**
```typescript
async search(request: SearchRequest): Promise<SearchResult> {
  // If source specified → search only that source
  if (request.source) {
    return this._searchSingleSource(request, request.source, ...);
  }

  // If no source → use priority order
  for (const source of searchSourcePriority) {
    const result = await this._searchSingleSource(request, source, ...);
    
    if (result.total > 0) {
      return result; // Found matches, return immediately
    }
  }

  // No matches in any source
  return emptyResult;
}
```

### Performance Considerations

1. **Early Exit**: Stops searching as soon as matches are found
2. **In-Memory Index**: Fuse.js provides fast fuzzy matching
3. **Filter First**: Category filters applied before search
4. **No Penalty**: Same performance as single-source search when matches found in first source

### Testing Priority Search

```typescript
// Test 1: Verify priority order
const result = await search({ query: "database" }); // No source
expect(result.icons[0].storageSource).toBe("custom");

// Test 2: Verify fallback
// Assuming "rare-icon" only exists in terrastruct
const result = await search({ query: "rare-icon" });
expect(result.icons[0].storageSource).toBe("terrastruct");

// Test 3: Verify explicit source override
const result = await search({ 
  query: "database", 
  source: "terrastruct" 
});
expect(result.icons[0].storageSource).toBe("terrastruct");
```

## Comparison: Before vs After

### Before (No Priority)

```json
POST /api/icons/search
{ "query": "database" }

→ Searches ALL sources simultaneously
→ Returns mixed results from all sources
→ No predictable ordering
```

### After (With Priority)

```json
POST /api/icons/search
{ "query": "database" }

→ Searches custom first
→ Found in custom? Return custom results
→ Not found? Try terrastruct
→ Predictable, consistent results
```

## FAQ

### Q: What if I want results from ALL sources?

**A:** Currently not supported in a single request. You need to make separate requests for each source:

```bash
# Request 1: Custom source
curl -X POST .../search -d '{"query": "db", "source": "custom"}'

# Request 2: Terrastruct source  
curl -X POST .../search -d '{"query": "db", "source": "terrastruct"}'

# Request 3: Local source
curl -X POST .../search -d '{"query": "db", "source": "local"}'
```

### Q: Can I customize priority per request?

**A:** Not currently. Priority is configured globally. To override, specify the source explicitly.

### Q: Does priority affect pagination?

**A:** No. Pagination (`offset`, `limit`) works within results from a single source. Priority determines which source to use, then pagination applies to that source's results.

### Q: What if multiple sources have the same icon?

**A:** Only the icon from the highest-priority source is returned. Lower-priority duplicates are never shown.

## Related Documentation

- [URL Structure](./url-structure.md) - Icon URL formats
- [Integration Examples](./integration-examples.md) - API usage examples
- [Quick Reference](./quick-reference.md) - API endpoint reference

## Support

For questions or issues with search priority:

1. Check debug logs with `grep "RAJA.*IconSearch"`
2. Verify configuration in `lib/config/index.ts`
3. Test with explicit source parameter to isolate issues
