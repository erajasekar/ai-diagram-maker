# Smart Icon Search API

AI-powered intelligent icon selection using Large Language Models (LLM) to pick the most contextually appropriate icon from search results.

## Overview

The Smart Search API enhances the regular icon search by using AI to understand context and select the single best icon match. Instead of returning multiple fuzzy matches, it analyzes your search query along with contextual information (like diagram title, parent nodes, technical domain) to intelligently pick the most appropriate icon.

**Key Benefits:**
- Returns the single best icon match instead of multiple options
- Considers contextual information for better selection
- Understands semantic meaning beyond keyword matching
- Platform-aware (e.g., prefers AWS icons for AWS diagrams)
- Technical domain awareness

## Authentication

Requires the same API key authentication as other endpoints:

```http
x-api-key: your-api-key-here
```

## Configuration

The Smart Search API requires at least one LLM provider API key:

**Environment Variables:**
- `ANTHROPIC_API_KEY` - For using Claude 3.5 Sonnet (priority)
- `OPENAI_API_KEY` - For using GPT-4o Mini (fallback)

The system automatically detects which provider to use based on which environment variable is set. Anthropic is used if both are configured.

## Endpoint

**POST** `/api/v1/icons/smart-search`

## Request

### Headers
```http
Content-Type: application/json
x-api-key: your-api-key-here
```

### Request Body

```typescript
{
  query: string;              // Required: search query (1-200 chars)
  context?: Record<string, any>;  // Optional: free-form context object
  category?: string;          // Optional: filter by category
  source?: "terrastruct" | "local";  // Optional: filter by source
  topK?: number;              // Optional: number of results before LLM selection (default: 10, max: 20)
  limit?: number;             // Optional: inherited from base search (not typically used)
  offset?: number;            // Optional: inherited from base search (not typically used)
}
```

### Context Object

The `context` parameter is a **free-form object** that accepts any key-value pairs. Common fields include:

```typescript
{
  diagramTitle?: string;      // e.g., "AWS Cloud Architecture"
  parentNode?: string;        // e.g., "VPC", "API Gateway"
  description?: string;       // e.g., "Need storage for user data"
  nodeType?: string;          // e.g., "database", "service", "gateway"
  platform?: string;          // e.g., "aws", "azure", "gcp"
  environment?: string;       // e.g., "production", "staging"
  team?: string;              // e.g., "backend", "frontend"
  // ... any other contextual information
}
```

**You can send any custom fields** that help the LLM understand your use case.

## Response

### Success Response (200 OK)

```json
{
  "icons": [
    {
      "id": "terrastruct-aws-rds-mysql-a1b2c3",
      "name": "AWS RDS MySQL",
      "keywords": ["database", "mysql", "rds", "aws", "sql", "relational"],
      "category": "aws",
      "subcategory": "database",
      "storageSource": "terrastruct",
      "url": "https://icons.terrastruct.com/aws/database/rds-mysql.svg",
      "attribution": "Terrastruct",
      "license": "MIT",
      "importedAt": "2026-02-01T10:30:00Z"
    }
  ],
  "total": 1,
  "query": "database",
  "took": 156.7
}
```

### Response Headers

```http
X-Response-Time: 156.7ms
X-LLM-Used: Anthropic Claude 3.5 Sonnet
```

The `X-LLM-Used` header indicates which AI provider was used for selection (only present when LLM was actually invoked).

## Examples

### Example 1: Basic Smart Search

```bash
curl -X POST https://icons.aidiagrammaker.com/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{
    "query": "database",
    "topK": 10
  }'
```

Returns the single best database icon from top 10 matches.

### Example 2: AWS Context

```bash
curl -X POST https://icons.aidiagrammaker.com/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{
    "query": "database",
    "context": {
      "diagramTitle": "AWS Cloud Architecture",
      "parentNode": "VPC",
      "platform": "aws"
    }
  }'
```

Returns an AWS-specific database icon (e.g., RDS, DynamoDB) instead of generic database icons.

### Example 3: Rich Context

```bash
curl -X POST https://icons.aidiagrammaker.com/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{
    "query": "storage",
    "context": {
      "diagramTitle": "E-commerce Backend",
      "parentNode": "User Service",
      "description": "Store user profile images and documents",
      "nodeType": "object-storage",
      "platform": "aws",
      "environment": "production"
    },
    "topK": 15
  }'
```

Returns AWS S3 icon based on the rich context indicating object storage needs.

### Example 4: Custom Context Fields

```bash
curl -X POST https://icons.aidiagrammaker.com/api/v1/icons/smart-search \
  -H "Content-Type: application/json" \
  -H "x-api-key: your-api-key" \
  -d '{
    "query": "api",
    "context": {
      "diagramType": "microservices",
      "layer": "gateway",
      "protocol": "rest",
      "authentication": "oauth2"
    }
  }'
```

You can use any custom fields that are relevant to your domain.

## How It Works

1. **Initial Search**: Performs regular fuzzy search to get `topK` results (default: 10)
2. **Context Analysis**: LLM analyzes the search results along with provided context
3. **Intelligent Selection**: AI selects the single most appropriate icon based on semantic understanding
4. **Fallback**: If LLM fails or returns invalid selection, falls back to first search result

### Optimization Notes

- If search returns 0 results: Returns empty immediately
- If search returns 1 result: Returns it immediately (skips LLM)
- If search returns 2+ results: Uses LLM for intelligent selection

## Error Responses

### 401 Unauthorized
```json
{
  "error": "UNAUTHORIZED",
  "message": "Invalid or missing API key",
  "details": {
    "header": "x-api-key",
    "required": true
  }
}
```

### 400 Bad Request
```json
{
  "error": "INVALID_REQUEST",
  "message": "Request validation failed",
  "details": {
    "errors": [
      {
        "path": "query",
        "message": "Query must be at least 1 character"
      }
    ]
  }
}
```

### 500 Internal Server Error
```json
{
  "error": "INTERNAL_ERROR",
  "message": "An internal server error occurred",
  "details": {
    "message": "No LLM API key configured. Please set either ANTHROPIC_API_KEY or OPENAI_API_KEY environment variable.",
    "timestamp": "2026-02-11T10:30:00Z"
  }
}
```

## Performance

**Typical Response Times:**
- Regular search: 3-10ms
- LLM selection: 100-500ms
- Total: 150-600ms

The `took` field in the response shows total time including both search and LLM phases.

## Best Practices

### 1. Provide Rich Context
The more context you provide, the better the selection:

```javascript
// Good
{
  query: "database",
  context: {
    diagramTitle: "AWS Microservices",
    parentNode: "User Service",
    platform: "aws"
  }
}

// Better
{
  query: "database",
  context: {
    diagramTitle: "AWS Microservices Architecture",
    parentNode: "User Service API",
    description: "Store user profiles and session data",
    platform: "aws",
    nodeType: "managed-database",
    scalability: "high",
    consistency: "strong"
  }
}
```

### 2. Use Appropriate topK
- **Small topK (5-10)**: Faster, good when search is already precise
- **Large topK (15-20)**: More options for LLM, better for ambiguous queries

### 3. Combine with Category Filter
Pre-filter results to improve both speed and accuracy:

```javascript
{
  query: "storage",
  category: "aws",  // Pre-filter to AWS icons
  context: {
    diagramTitle: "AWS Data Pipeline"
  }
}
```

### 4. Cache Results
For repeated queries with same context, cache the results client-side to avoid unnecessary API calls.

## Comparison: Regular vs Smart Search

| Feature | Regular Search | Smart Search |
|---------|---------------|--------------|
| Results | Multiple icons (1-100) | Single best icon |
| Selection | Fuzzy matching only | AI-powered + context |
| Context awareness | None | Full context analysis |
| Response time | 3-10ms | 150-600ms |
| Use case | Browse/explore | Automated selection |

## Use Cases

### 1. Diagram Auto-Generation
When automatically generating diagrams from code or configurations:

```javascript
// Parse your infrastructure code
const nodes = parseInfrastructure(code);

// Auto-select icons for each node
for (const node of nodes) {
  const icon = await smartSearch({
    query: node.type,
    context: {
      diagramTitle: "Infrastructure Architecture",
      parentNode: node.parent,
      platform: node.platform,
      nodeType: node.category
    }
  });
  
  node.icon = icon.icons[0];
}
```

### 2. Intelligent Icon Suggestions
Suggest icons in diagram editors based on node properties:

```javascript
function suggestIcon(nodeName, nodeProperties) {
  return smartSearch({
    query: nodeName,
    context: {
      ...nodeProperties,
      diagramTitle: currentDiagram.title
    }
  });
}
```

### 3. Context-Aware Search UI
Enhance search with automatic context detection:

```javascript
const selectedNode = getSelectedNode();

const result = await smartSearch({
  query: userInput,
  context: {
    diagramTitle: diagram.title,
    parentNode: selectedNode?.name,
    platform: detectPlatform(diagram),
    currentLayer: getCurrentLayer()
  }
});
```

## Limitations

1. **LLM Availability**: Requires at least one LLM provider API key
2. **Response Time**: Slower than regular search (100-500ms additional latency)
3. **Cost**: Each request incurs LLM API costs (though minimal with GPT-4o-mini/Claude)
4. **Single Result**: Returns only one icon (use regular search for multiple options)

## Troubleshooting

### "No LLM API key configured" Error

**Solution**: Set either `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` environment variable:

```bash
export ANTHROPIC_API_KEY=sk-ant-api03-...
# OR
export OPENAI_API_KEY=sk-proj-...
```

### LLM Selection Fallback

If you see the first search result being returned despite providing context, check logs for:
- LLM API key validity
- LLM API rate limits
- Network connectivity issues

The system automatically falls back to the first result if LLM fails.

### Poor Icon Selection

If the selected icon doesn't match expectations:
1. Add more context fields
2. Use more specific query terms
3. Pre-filter with `category` parameter
4. Increase `topK` to give LLM more options

## Related Documentation

- [Regular Search API](./api.md#1-search-icons)
- [API Versioning Guide](./api-versioning-guide.md)
- [Client Setup Guide](./client-setup-guide.md)
- [Integration Examples](./integration-examples.md)
