# API Documentation

Complete reference for the Icon Search Tool REST API.

**Current Version**: v1  
**Base URL**: `https://icons.aidiagrammaker.com/api/v1` (production) or `http://localhost:3000/api/v1` (development)  
**OpenAPI Spec**: [`/specs/openapi-v1.yaml`](../specs/openapi-v1.yaml)

## Quick Links

- [API Versioning & Evolution Guide](./api-versioning-guide.md)
- [Client Setup Guide (Orval Auto-Generation)](./client-setup-guide.md)
- [OpenAPI Specification](../specs/openapi-v1.yaml)
- [CHANGELOG](../CHANGELOG.md)

## Authentication

All API endpoints (except `/api/health`) require authentication via API key.

### API Key Header

Include the API key in the `x-api-key` header:

```http
x-api-key: your-api-key-here
```

### Error Response

Invalid or missing API key returns `401 Unauthorized`:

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

## Endpoints

### 1. Search Icons

Search for icons by keywords with optional filters.

**Endpoint**: `POST /api/v1/icons/search`

**Request Headers**:
```http
Content-Type: application/json
x-api-key: your-api-key-here
```

**Request Body**:
```json
{
  "query": "database server",
  "category": "database",      // optional: filter by category
  "source": "terrastruct",     // optional: filter by source (terrastruct|local|custom)
  "limit": 10,                 // optional: max results (1-100, default 20)
  "offset": 0                  // optional: pagination offset (default 0)
}
```

**Response** (`200 OK`):
```json
{
  "icons": [
    {
      "id": "terrastruct-database-postgres-7f3a91",
      "name": "PostgreSQL Database",
      "keywords": ["database", "db", "postgres", "postgresql", "sql"],
      "category": "database",
      "storageSource": "terrastruct",
      "url": "https://icons.terrastruct.com/dev/postgresql.svg",
      "attribution": "Terrastruct",
      "license": "MIT",
      "importedAt": "2026-02-01T10:30:00Z"
    }
  ],
  "total": 42,
  "query": "database server",
  "took": 3.2
}
```

**Response Headers**:
```http
X-Response-Time: 3.2ms
```

**Error Responses**:

`400 Bad Request` - Invalid request format:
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

`401 Unauthorized` - Missing or invalid API key:
```json
{
  "error": "UNAUTHORIZED",
  "message": "Invalid or missing API key"
}
```

`500 Internal Server Error` - Server error:
```json
{
  "error": "INTERNAL_ERROR",
  "message": "An internal server error occurred"
}
```

**Examples**:

Search for database icons:
```bash
curl -X POST https://icons.aidiagrammaker.com/api/v1/icons/search \
  -H "x-api-key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "database",
    "limit": 5
  }'
```

Search with filters:
```bash
curl -X POST https://icons.aidiagrammaker.com/api/v1/icons/search \
  -H "x-api-key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "cloud storage",
    "category": "cloud",
    "source": "terrastruct",
    "limit": 10
  }'
```

---

### 2. Get Icon by ID

Retrieve a specific icon's metadata by its unique ID.

**Endpoint**: `GET /api/v1/icons/{id}`

**Request Headers**:
```http
x-api-key: your-api-key-here
```

**URL Parameters**:
- `id` (string, required): Icon ID (e.g., `terrastruct-database-postgres-7f3a91`)

**Response** (`200 OK`):
```json
{
  "id": "terrastruct-database-postgres-7f3a91",
  "name": "PostgreSQL Database",
  "keywords": ["database", "db", "postgres", "postgresql", "sql", "storage"],
  "category": "database",
  "storageSource": "terrastruct",
  "url": "https://icons.terrastruct.com/dev/postgresql.svg",
  "attribution": "Terrastruct",
  "license": "MIT",
  "importedAt": "2026-02-01T10:30:00Z"
}
```

**Error Responses**:

`404 Not Found` - Icon doesn't exist:
```json
{
  "error": "NOT_FOUND",
  "message": "Icon with id 'invalid-id' not found",
  "details": {
    "iconId": "invalid-id"
  }
}
```

`401 Unauthorized` - Missing or invalid API key

`500 Internal Server Error` - Server error

**Examples**:

```bash
curl https://icons.aidiagrammaker.com/api/v1/icons/terrastruct-database-postgres-7f3a91 \
  -H "x-api-key: your-api-key"
```

---

### 3. List Categories

Get all icon categories with their icon counts.

**Endpoint**: `GET /api/v1/categories`

**Request Headers**:
```http
x-api-key: your-api-key-here
```

**Response** (`200 OK`):
```json
{
  "categories": [
    {
      "id": "database",
      "name": "Database",
      "iconCount": 42
    },
    {
      "id": "cloud",
      "name": "Cloud Services",
      "iconCount": 38
    },
    {
      "id": "server",
      "name": "Server Infrastructure",
      "iconCount": 35
    }
  ],
  "total": 8
}
```

**Error Responses**:

`401 Unauthorized` - Missing or invalid API key

`500 Internal Server Error` - Server error

**Examples**:

```bash
curl https://icons.aidiagrammaker.com/api/categories \
  -H "x-api-key: your-api-key"
```

---

### 4. Health Check

Check API health status. No authentication required.

**Endpoint**: `GET /api/v1/health`

**Response** (`200 OK`):
```json
{
  "status": "healthy",
  "timestamp": "2026-02-01T12:00:00Z",
  "uptime": 12345,
  "icons": {
    "total": 523,
    "lastIndexed": "2026-02-01T11:00:00Z"
  }
}
```

**Examples**:

```bash
curl https://icons.aidiagrammaker.com/api/v1/health
```

---

## Data Models

### Icon

```typescript
interface Icon {
  id: string;              // Unique identifier (format: {source}-{slug}-{hash})
  name: string;            // Human-readable display name
  keywords: string[];      // Search terms including synonyms
  category: string;        // Category classification
  storageSource: string;   // Where icon is stored ("terrastruct" | "local" | "custom")
  url: string;             // Icon file URL or path
  attribution: string;     // Attribution text
  license: string;         // License type
  importedAt: string;      // ISO 8601 timestamp
}
```

### Category

```typescript
interface Category {
  id: string;       // Category identifier (lowercase kebab-case)
  name: string;     // Human-readable display name
  iconCount: number; // Number of icons in this category
}
```

### SearchRequest

```typescript
interface SearchRequest {
  query: string;        // Search query (1-200 chars)
  category?: string;    // Optional category filter
  source?: string;      // Optional source filter
  limit?: number;       // Optional max results (1-100, default 20)
  offset?: number;      // Optional pagination offset (default 0)
}
```

### SearchResult

```typescript
interface SearchResult {
  icons: Icon[];    // Array of matched icons
  total: number;    // Total number of matches
  query: string;    // Original search query
  took: number;     // Search execution time in milliseconds
}
```

### ApiError

```typescript
interface ApiError {
  error: "UNAUTHORIZED" | "NOT_FOUND" | "INVALID_REQUEST" | "INTERNAL_ERROR";
  message: string;
  details?: Record<string, any>;
}
```

---

## Rate Limiting

Currently, no rate limiting is enforced. For production use, consider implementing rate limiting based on API key.

## Pagination

The search endpoint supports pagination via `offset` and `limit` parameters:

```json
{
  "query": "database",
  "limit": 20,
  "offset": 0   // First page
}
```

```json
{
  "query": "database",
  "limit": 20,
  "offset": 20  // Second page
}
```

The `total` field in the response indicates the total number of matches across all pages.

## Performance

- **Search Response Time**: < 10ms (95th percentile)
- **Icon Lookup**: < 5ms
- **Categories Listing**: < 5ms
- **Health Check**: < 1ms

Response times are measured server-side and included in the `X-Response-Time` header for search requests.

## Search Algorithm

The search uses an in-memory inverted index with the following ranking criteria:

1. **Exact name match** (100 points)
2. **Exact token match in name** (50 points)
3. **Partial token match in name** (20 points)
4. **Exact keyword match** (10 points)
5. **Partial keyword match** (5 points)
6. **Keyword count boost** (up to 5 points)

Results are sorted by relevance score (highest first).

## Best Practices

### 1. API Key Security

- Store API keys in environment variables, never in code
- Use different keys for development and production
- Rotate keys periodically
- Never commit `.env.local` to version control

### 2. Error Handling

Always check response status codes and handle errors gracefully:

```typescript
const response = await fetch('/api/icons/search', {
  method: 'POST',
  headers: {
    'x-api-key': process.env.API_KEY,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ query: 'database' }),
});

if (!response.ok) {
  const error = await response.json();
  console.error(`API Error: ${error.message}`);
  throw new Error(error.message);
}

const data = await response.json();
```

### 3. Query Optimization

- Use specific keywords for better results
- Combine multiple keywords for more precise matches
- Use category filters to narrow down results
- Keep queries under 200 characters

### 4. Caching

Consider caching frequently requested data:
- Icon metadata by ID (rarely changes)
- Category lists (updated only on import)
- Popular search queries

---

## Changelog

### v1.0.0 (2026-02-01)
- Initial release
- Search, retrieve, and list category endpoints
- In-memory search index
- API key authentication
- Terrastruct icon support

---

For deployment instructions, see [deployment.md](./deployment.md).
