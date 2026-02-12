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

- Automatic base URL configuration via `NEXT_PUBLIC_ICON_API_URL`
- API key injection via `NEXT_PUBLIC_ICON_API_KEY`
- Standard error handling
- Default headers (Content-Type: application/json)

## Usage Example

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

  return (
    <div>
      <button onClick={handleSearch}>Search</button>
      {isLoading && <p>Loading...</p>}
      {data?.results?.map((icon) => (
        <div key={icon.id}>{icon.name}</div>
      ))}
    </div>
  );
}
```

## Environment Variables

Configure the following environment variables:

- `NEXT_PUBLIC_ICON_API_URL` - Base URL for the Icon API (default: `http://localhost:3000/api/v1`)
- `NEXT_PUBLIC_ICON_API_KEY` - API key for authentication (optional)

## Important Notes

1. **Do not edit generated files manually** - They will be overwritten on regeneration
2. **YAML syntax** - The OpenAPI spec must be valid YAML (no unquoted braces in strings)
3. **Custom logic** - Add custom API logic in separate files, not in generated code
