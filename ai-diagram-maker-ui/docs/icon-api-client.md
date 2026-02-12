# Icon API Client

This document describes the auto-generated Icon API client using Orval.

## Overview

The Icon API client is automatically generated from the OpenAPI specification located at `../ai-diagram-maker-icons/specs/openapi-v1.yaml` using Orval.

## Generated Files

The client code is generated in `src/lib/api/icon-api/` with the following structure:

- `icons/icons.ts` - Icon search and retrieval operations
- `categories/categories.ts` - Category management endpoints
- `health/health.ts` - Health check endpoints
- `models/` - TypeScript types and interfaces
- `icon-api.schemas.ts` - Shared schemas

## Regenerating the Client

When the OpenAPI spec is updated, regenerate the client by running:

```bash
npm run generate:icon-api
```

## Configuration

The Orval configuration is in `orval.config.mjs`:

- **Input**: OpenAPI spec from `../ai-diagram-maker-icons/specs/openapi-v1.yaml`
- **Output**: React Query hooks in `src/lib/api/icon-api/`
- **Mode**: Tags-split (separate files per tag)
- **Client**: React Query
- **Custom Fetch**: Uses `src/lib/api/custom-fetch.ts` for API calls

## Custom Fetch

The custom fetch implementation (`src/lib/api/custom-fetch.ts`) provides:

- **Automatic base URL configuration**:
  - Server-side: Uses `ICON_SEARCH_SERVER_URL` (default: `http://localhost:3000/api/v1`)
  - Client-side: Uses `NEXT_PUBLIC_ICON_API_URL` (default: `http://localhost:3000/api/v1`)
- **API key injection**:
  - Server-side: Uses `ICON_SEARCH_API_KEY`
  - Client-side: Uses `NEXT_PUBLIC_ICON_API_KEY`
- **Standard error handling** with typed response structure
- **Default headers** (Content-Type: application/json, x-api-key)
- **Response wrapping** to match orval's expected response format (data, status, headers)

## Usage Examples

### Client-Side with React Query Hook

```typescript
import { useSearchIcons } from '@/lib/api/icon-api/icons/icons';

function IconSearch() {
  const { mutate: searchIcons, data, isLoading } = useSearchIcons();

  const handleSearch = () => {
    searchIcons({
      data: {
        query: 'database',
        limit: 10,
      },
    });
  };

  if (isLoading) return <p>Loading...</p>;

  return (
    <div>
      <button onClick={handleSearch}>Search</button>
      {data?.status === 200 && data.data.icons.map((icon) => (
        <div key={icon.id}>
          <img src={icon.url} alt={icon.name} width={24} height={24} />
          <span>{icon.name}</span>
        </div>
      ))}
    </div>
  );
}
```

### Server-Side Direct Call

```typescript
import { searchIcons } from '@/lib/api/icon-api/icons/icons';

async function searchForIcon(query: string) {
  const response = await searchIcons(
    { query, limit: 1 },
    { signal: AbortSignal.timeout(5000) }
  );

  if (response.status === 200) {
    const { icons, total, took } = response.data;
    console.log(`Found ${total} icons in ${took}ms`);
    return icons;
  }

  throw new Error(`Search failed with status ${response.status}`);
}
```

### Using in Next.js API Routes

The `/api/icons/search` route now uses the generated client internally:

```typescript
import { searchIcons } from '@/lib/api/icon-api/icons/icons';

// Inside your API route handler
const response = await searchIcons(
  { query: 'database', limit: 10 },
  { signal: controller.signal }
);

if (response.status === 200) {
  return NextResponse.json(response.data);
}
```

## Environment Variables

Configure the following environment variables:

### Server-Side (API Routes, Server Components)
- `ICON_SEARCH_SERVER_URL` - Base URL for the Icon API (default: `http://localhost:3000/api/v1`)
- `ICON_SEARCH_API_KEY` - API key for authentication (required)

### Client-Side (Browser)
- `NEXT_PUBLIC_ICON_API_URL` - Base URL for the Icon API (default: `http://localhost:3000/api/v1`)
- `NEXT_PUBLIC_ICON_API_KEY` - API key for authentication (optional, use with caution)

## Response Types

All generated client functions return a typed response with the following structure:

```typescript
type Response<TData> = {
  data: TData;      // The response payload
  status: number;   // HTTP status code
  headers: Headers; // Response headers
};
```

Example response type for `searchIcons`:

```typescript
type SearchIconsResponse = 
  | { data: SearchResult; status: 200; headers: Headers }
  | { data: ApiError; status: 400 | 401 | 500; headers: Headers };
```

Always check the `status` field before accessing `data`:

```typescript
const response = await searchIcons({ query: 'database', limit: 5 });

if (response.status === 200) {
  // TypeScript knows data is SearchResult here
  const { icons, total, took, query } = response.data;
  console.log(`Found ${icons.length} icons`);
} else {
  // TypeScript knows data is ApiError here
  console.error('Error:', response.data.error?.message);
}
```

## Type Exports

The generated models are available for import:

```typescript
// Import types from generated models
import type { Icon, SearchResult, SearchRequest } from '@/lib/api/icon-api/models';

// Icon type has all fields from the API
const icon: Icon = {
  id: 'aws-ec2-a1b2c3',
  name: 'EC2',
  keywords: ['compute', 'server', 'virtual machine'],
  category: 'AWS',
  subcategory: 'compute',
  storageSource: 'cdn',
  url: 'https://...',
  attribution: 'AWS',
  license: 'CC BY 4.0',
  importedAt: '2026-02-11T00:00:00Z',
};
```

## Important Notes

1. **Do not edit generated files manually** - They will be overwritten on regeneration
2. **YAML syntax** - The OpenAPI spec must be valid YAML (no unquoted braces in strings)
3. **Custom logic** - Add custom API logic in separate files, not in generated code
4. **Response structure** - Always access data through the `data` property and check `status` first
5. **Type safety** - Use the generated types (`Icon`, `SearchResult`, etc.) instead of defining your own
6. **Environment context** - The custom fetch automatically uses the correct environment variables based on server/client context
