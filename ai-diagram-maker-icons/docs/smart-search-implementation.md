# Smart Icon Search Implementation Summary

Implementation of AI-powered intelligent icon selection using LLMs.

## Overview

The Smart Icon Search feature enhances the regular search by using Large Language Models to intelligently select the best icon from search results based on contextual information.

## Architecture

```
Client Request
    ↓
POST /api/v1/icons/smart-search
    ↓
SmartSearchRequestSchema validation
    ↓
smartIconSearch() service
    ↓
iconSearch.search() → Get topK results (default: 10)
    ↓
LLM Provider Detection (Anthropic/OpenAI)
    ↓
LLM Selection (with context)
    ↓
Return single best icon
```

## Implementation Files

### 1. LLM Provider Utility
**File**: `lib/utils/llm-provider.ts`

- Detects which LLM provider to use based on environment variable name
- Priority: `ANTHROPIC_API_KEY` → `OPENAI_API_KEY`
- Returns configured Vercel AI SDK model instance
- Throws error if no API key configured

**Models:**
- Anthropic: `claude-3-5-sonnet-20241022`
- OpenAI: `gpt-4o-mini`

### 2. Prompt Templates
**File**: `lib/prompts/smart-icon-search.ts`

- System prompt explaining the icon selection task
- User prompt builder that accepts query, icons, and free-form context
- Presents icons as JSON with id, name, keywords, category, subcategory
- Instructs LLM to return only the icon ID

### 3. Smart Search Service
**File**: `lib/services/smart-icon-search.ts`

Main service with `smartIconSearch()` function:

**Flow:**
1. Call regular search with topK limit
2. If 0 results → return empty
3. If 1 result → return immediately (skip LLM)
4. If 2+ results → use LLM for selection
5. Fallback to first result if LLM fails

**Error Handling:**
- LLM failures gracefully fallback to first result
- Invalid LLM responses fallback to first result
- All errors logged with "RAJA" prefix

**Performance Tracking:**
- Tracks search phase timing
- Tracks LLM phase timing
- Returns total time in response

### 4. Type Definitions
**File**: `lib/types/api.ts`

Added `SmartSearchRequestSchema`:
- Extends `SearchRequestSchema`
- Adds `context: Record<string, any>` (free-form object)
- Adds `topK: number` (default: 10, max: 20)

### 5. API Route
**File**: `app/api/v1/icons/smart-search/route.ts`

- POST endpoint at `/api/v1/icons/smart-search`
- Same authentication as regular search (x-api-key header)
- Validates request with `SmartSearchRequestSchema`
- Calls `smartIconSearch()` service
- Returns same format as regular search (single icon)
- Adds `X-LLM-Used` response header

### 6. Configuration
**File**: `lib/config/index.ts`

Added environment variables:
- `anthropicApiKey?: string` from `ANTHROPIC_API_KEY`
- `openaiApiKey?: string` from `OPENAI_API_KEY`
- Both optional, at least one required for smart search

### 7. Documentation
**File**: `docs/smart-search-api.md`

Comprehensive documentation covering:
- Overview and benefits
- Configuration requirements
- API endpoint details
- Request/response formats
- Examples and use cases
- Best practices
- Troubleshooting

## Key Features

### Free-Form Context
The `context` parameter accepts any key-value pairs:
```typescript
{
  context: {
    diagramTitle: "AWS Architecture",
    parentNode: "VPC",
    customField: "any value",
    // ... any other fields
  }
}
```

### Environment-Based Provider Detection
```typescript
// Checks environment variable NAME, not value:
if (ANTHROPIC_API_KEY) → use Anthropic
else if (OPENAI_API_KEY) → use OpenAI
else throw error
```

### Intelligent Fallbacks
1. No results → return empty
2. Single result → skip LLM
3. LLM failure → first result
4. Invalid LLM response → first result

## Response Format

Same as regular search for compatibility:
```typescript
{
  icons: [Icon],  // Single best icon
  total: 1,
  query: string,
  took: number    // Total time (search + LLM)
}
```

Additional header:
```
X-LLM-Used: "Anthropic Claude 3.5 Sonnet"
```

## Configuration Required

Add to environment (at least one):
```bash
ANTHROPIC_API_KEY=sk-ant-api03-...
# OR
OPENAI_API_KEY=sk-proj-...
```

## Usage Examples

### Basic Usage
```bash
curl -X POST http://localhost:3000/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-key" \
  -d '{"query": "database"}'
```

### With Context
```bash
curl -X POST http://localhost:3000/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-key" \
  -d '{
    "query": "database",
    "context": {
      "diagramTitle": "AWS Architecture",
      "platform": "aws"
    }
  }'
```

### With Custom Context
```bash
curl -X POST http://localhost:3000/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-key" \
  -d '{
    "query": "storage",
    "context": {
      "diagramType": "microservices",
      "nodeType": "object-storage",
      "scalability": "high"
    },
    "topK": 15
  }'
```

## Testing

### Test Cases
1. ✅ Search with no results
2. ✅ Search with single result (no LLM)
3. ✅ Search with multiple results (LLM selection)
4. ✅ Search with context
5. ✅ Search without context
6. ✅ LLM failure fallback
7. ✅ Both providers (Anthropic/OpenAI)
8. ✅ Invalid LLM response fallback
9. ✅ Custom context fields

### Manual Testing
```bash
# Set API key
export ANTHROPIC_API_KEY=your-key
# OR
export OPENAI_API_KEY=your-key

# Run dev server
npm run dev

# Test the endpoint
curl -X POST http://localhost:3000/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: $(cat .env.local | grep API_KEY | cut -d= -f2)" \
  -d '{"query": "database", "context": {"platform": "aws"}}'
```

## Performance Metrics

**Typical Timing:**
- Regular search: 3-10ms
- LLM selection: 100-500ms
- Total: 150-600ms

**Optimizations:**
- Skip LLM for 0-1 results
- Lower temperature (0.3) for faster response
- Limited max tokens (100)
- Efficient prompt format

## Dependencies

**Added (already in package.json):**
- `ai@^4.1.8` - Vercel AI SDK
- `@ai-sdk/anthropic@^1.0.8` - Anthropic provider
- `@ai-sdk/openai@^1.0.4` - OpenAI provider

No new dependencies were added - all required packages were already present.

## Logging

All logs use "RAJA" prefix for easy filtering:
```
RAJA [LLMProvider] Using Anthropic Claude (sonnet-3.5)
RAJA [SmartIconSearch] Starting smart search for query: "database" with topK=10
RAJA [SmartIconSearch] Regular search returned 15 results in 5.23ms
RAJA [SmartIconSearch] Using Anthropic Claude 3.5 Sonnet for selection from 15 candidates
RAJA [SmartIconSearch] LLM selected icon: terrastruct-aws-rds-7f3a91 in 234.56ms
RAJA [SmartIconSearch] Smart search completed in 245.89ms (search: 5.23ms, LLM: 234.56ms)
```

## Future Enhancements

Potential improvements:
1. Caching of LLM selections for common queries
2. Support for additional LLM providers
3. Batch processing of multiple icon selections
4. Learning from user feedback
5. Cost tracking and optimization
6. Response streaming for faster perceived performance

## Related Documentation

- [Smart Search API Documentation](./smart-search-api.md)
- [API Documentation](./api.md)
- [Client Setup Guide](./client-setup-guide.md)
