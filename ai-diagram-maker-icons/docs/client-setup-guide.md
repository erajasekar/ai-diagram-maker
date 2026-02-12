# Client Setup Guide - Orval Auto-Generated Client

This guide shows how to set up an auto-generated TypeScript client for the Icon Search API in your Next.js application using Orval.

## Overview

Instead of manually writing API client code, we use **Orval** to automatically generate:
- ✅ TypeScript types from OpenAPI spec
- ✅ React Query hooks for data fetching
- ✅ Type-safe API methods
- ✅ MSW mock handlers for testing

**Zero manual client code required!**

## Prerequisites

- Node.js 18+ and npm
- Next.js 15+ application
- Access to the Icon API OpenAPI spec (via git repo or file path)

## Installation

In your **consumer application** (e.g., `ai-diagram-maker-app`):

```bash
npm install -D orval
npm install @tanstack/react-query
npm install axios  # Optional: for Axios client
```

## Configuration

### Step 1: Create Orval Config

Create `orval.config.ts` in your consumer app root:

```typescript
import { defineConfig } from 'orval';

export default defineConfig({
  'icon-api': {
    input: {
      // Reference OpenAPI spec from API repo (relative path if in same git repo)
      target: '../ai-diagram-maker-icons/specs/openapi-v1.yaml',
      
      // Or use URL if spec is served
      // target: 'http://localhost:3000/specs/openapi-v1.yaml',
    },
    output: {
      // Where to generate the client code
      target: './lib/api/icon-api/icon-api.ts',
      
      // Generate React Query hooks
      client: 'react-query',
      
      // Split by tags into separate files
      mode: 'tags-split',
      
      // Optional: Generate Zod schemas for runtime validation
      schemas: './lib/api/icon-api/icon-api.zod.ts',
      
      // Optional: Generate MSW mocks for testing
      mock: './lib/api/icon-api/icon-api.msw.ts',
      
      // Custom fetch configuration
      override: {
        mutator: {
          path: './lib/api/custom-fetch.ts',
          name: 'customFetch',
        },
      },
    },
  },
});
```

### Step 2: Create Custom Fetch

Create `lib/api/custom-fetch.ts` to add API key authentication:

**Option A: Using Axios**

```typescript
import Axios, { AxiosRequestConfig } from 'axios';

export const AXIOS_INSTANCE = Axios.create({
  baseURL: process.env.NEXT_PUBLIC_ICON_API_URL || 'http://localhost:3000/api/v1',
  headers: {
    'x-api-key': process.env.NEXT_PUBLIC_ICON_API_KEY!,
  },
});

export const customFetch = <T>(
  config: AxiosRequestConfig
): Promise<T> => {
  const source = Axios.CancelToken.source();
  const promise = AXIOS_INSTANCE({
    ...config,
    cancelToken: source.token,
  }).then(({ data }) => data);

  // @ts-ignore - Add cancel method
  promise.cancel = () => {
    source.cancel('Query was cancelled');
  };

  return promise;
};

export default customFetch;
```

**Option B: Using Native Fetch**

```typescript
type FetchConfig = RequestInit & { url: string };

export const customFetch = async <T>(
  config: FetchConfig
): Promise<T> => {
  const baseURL = process.env.NEXT_PUBLIC_ICON_API_URL || 'http://localhost:3000/api/v1';
  const url = `${baseURL}${config.url}`;
  
  const response = await fetch(url, {
    ...config,
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.NEXT_PUBLIC_ICON_API_KEY!,
      ...config.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `API error: ${response.status}`);
  }

  return response.json();
};

export default customFetch;
```

### Step 3: Environment Variables

Add to `.env.local`:

```env
NEXT_PUBLIC_ICON_API_URL=http://localhost:3000/api/v1
NEXT_PUBLIC_ICON_API_KEY=your-api-key-here
```

For production (`.env.production`):

```env
NEXT_PUBLIC_ICON_API_URL=https://icons.aidiagrammaker.com/api/v1
NEXT_PUBLIC_ICON_API_KEY=your-production-api-key
```

### Step 4: Add Scripts

Update `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "generate:api": "orval",
    "generate:api:watch": "orval --watch",
    "predev": "npm run generate:api"
  }
}
```

### Step 5: Generate Client

```bash
npm run generate:api
```

This generates:
- `lib/api/icon-api/icon-api.ts` - Main client with hooks
- `lib/api/icon-api/icon-api.zod.ts` - Zod schemas (if configured)
- `lib/api/icon-api/icon-api.msw.ts` - MSW mocks (if configured)

## Usage

### In Server Components

For server-side rendering or server actions:

```typescript
// app/icons/page.tsx
import { searchIcons } from '@/lib/api/icon-api/icon-api';

export default async function IconsPage() {
  const results = await searchIcons({
    query: 'database',
    limit: 20,
  });

  return (
    <div>
      <h1>Found {results.total} icons</h1>
      <div className="grid grid-cols-4 gap-4">
        {results.icons.map((icon) => (
          <div key={icon.id} className="card">
            <img src={icon.url} alt={icon.name} />
            <h3>{icon.name}</h3>
            <p>{icon.category}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### In Client Components with React Query

For interactive client-side components:

```typescript
'use client';

import { useSearchIcons } from '@/lib/api/icon-api/icon-api';
import { useState } from 'react';

export function IconSearchComponent() {
  const [query, setQuery] = useState('database');
  
  const { data, isLoading, error, refetch } = useSearchIcons({
    query,
    limit: 20,
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search icons..."
      />
      <button onClick={() => refetch()}>Search</button>
      
      <div className="results">
        {data.icons.map((icon) => (
          <div key={icon.id}>
            <img src={icon.url} alt={icon.name} />
            <p>{icon.name}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### Setup React Query Provider

Wrap your app with React Query provider:

```typescript
// app/providers.tsx
'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        retry: 1,
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

```typescript
// app/layout.tsx
import { Providers } from './providers';

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
```

### Type-Safe API Calls

Import types directly from the generated client:

```typescript
import type {
  SearchRequest,
  SearchResult,
  Icon,
  Category,
} from '@/lib/api/icon-api/icon-api';

// Or access from components namespace
import type { components } from '@/lib/api/icon-api/icon-api';
type Icon = components['schemas']['Icon'];

function processIcon(icon: Icon) {
  // TypeScript knows all fields!
  console.log(icon.name);
  console.log(icon.category);
  console.log(icon.url);
  // console.log(icon.invalid); // ❌ Compile error
}
```

### Advanced: Custom Query Options

Use React Query options for caching, refetching, etc.:

```typescript
const { data } = useSearchIcons(
  {
    query: 'cloud',
    category: 'aws',
  },
  {
    // React Query options
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
    retry: 2,
    onSuccess: (data) => {
      console.log(`Found ${data.total} icons`);
    },
  }
);
```

### Multiple API Calls

```typescript
'use client';

import { useSearchIcons, useListCategories } from '@/lib/api/icon-api/icon-api';

export function IconDashboard() {
  const categories = useListCategories();
  const icons = useSearchIcons({ query: '', limit: 50 });

  if (categories.isLoading || icons.isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <aside>
        <h2>Categories ({categories.data.total})</h2>
        <ul>
          {categories.data.categories.map((cat) => (
            <li key={cat.id}>
              {cat.name} ({cat.iconCount})
            </li>
          ))}
        </ul>
      </aside>
      
      <main>
        <h2>All Icons ({icons.data.total})</h2>
        {/* Render icons... */}
      </main>
    </div>
  );
}
```

## Testing

### Setup MSW for Testing

```typescript
// tests/setup.ts
import { setupServer } from 'msw/node';
import { getSearchIconsMock } from '@/lib/api/icon-api/icon-api.msw';

export const server = setupServer(
  ...getSearchIconsMock()
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### Write Tests

```typescript
// tests/icon-search.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import { IconSearchComponent } from '@/components/icon-search';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

test('displays search results', async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <IconSearchComponent />
    </QueryClientProvider>
  );

  // MSW automatically returns mock data
  await waitFor(() => {
    expect(screen.getByText(/PostgreSQL/i)).toBeInTheDocument();
  });
});
```

### Custom Mock Responses

```typescript
import { server } from './setup';
import { http, HttpResponse } from 'msw';

test('handles error responses', async () => {
  // Override default mock
  server.use(
    http.post('/api/v1/icons/search', () => {
      return HttpResponse.json(
        { error: 'INVALID_REQUEST', message: 'Query too short' },
        { status: 400 }
      );
    })
  );

  // Test error handling...
});
```

## Updating the Client

When the API changes:

### Step 1: Pull Latest Changes

If API and consumer are in the same git repo:

```bash
git pull origin main
```

The updated OpenAPI spec will be pulled automatically.

### Step 2: Regenerate Client

```bash
npm run generate:api
```

### Step 3: Fix TypeScript Errors

If there are breaking changes, TypeScript will show errors:

```typescript
// If a field was renamed or removed
const icon = data.icons[0];
console.log(icon.importedAt); // ❌ Error: Property doesn't exist

// Fix by updating to new field name
console.log(icon.createdAt); // ✅ Correct
```

### Step 4: Test and Deploy

```bash
npm run build
npm run test
```

## Development Workflow

### Watch Mode

During development, automatically regenerate client when spec changes:

```bash
npm run generate:api:watch
```

In a separate terminal:

```bash
npm run dev
```

### Debugging

Enable React Query DevTools:

```bash
npm install @tanstack/react-query-devtools
```

```typescript
// app/providers.tsx
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
```

### Logging API Calls

Add interceptor to custom fetch:

```typescript
export const customFetch = async <T>(config: FetchConfig): Promise<T> => {
  console.log('RAJA API Request:', config.url, config.method);
  
  const response = await fetch(url, config);
  
  console.log('RAJA API Response:', response.status, config.url);
  
  return response.json();
};
```

## Best Practices

### DO ✅

- **Regenerate client after API updates** - Keep types in sync
- **Use React Query hooks in client components** - Best for interactivity
- **Use direct API calls in server components** - Better performance
- **Handle loading and error states** - Good UX
- **Configure stale time appropriately** - Balance freshness vs performance
- **Commit generated files** - Track what clients expect

### DON'T ❌

- **Don't edit generated files** - They'll be overwritten
- **Don't use hooks in server components** - Use direct API calls instead
- **Don't forget to regenerate** - Stale types lead to runtime errors
- **Don't hardcode API URLs** - Use environment variables
- **Don't commit API keys** - Use .env.local (gitignored)

## Troubleshooting

### Error: Cannot find module '@/lib/api/icon-api/icon-api'

**Solution**: Generate the client first:
```bash
npm run generate:api
```

### Error: UNAUTHORIZED

**Solution**: Check your API key in `.env.local`:
```env
NEXT_PUBLIC_ICON_API_KEY=your-valid-api-key
```

### Types Don't Match API Response

**Solution**: Regenerate client from latest OpenAPI spec:
```bash
git pull  # Get latest spec
npm run generate:api  # Regenerate client
```

### React Query Hook Not Working

**Solution**: Ensure React Query provider is set up:
```typescript
// app/layout.tsx must have Providers wrapper
<Providers>{children}</Providers>
```

## Migration to v2

When API v2 is released:

### Step 1: Update Orval Config

```typescript
// orval.config.ts
input: {
  target: '../ai-diagram-maker-icons/specs/openapi-v2.yaml',  // ← Change to v2
}
```

### Step 2: Regenerate

```bash
npm run generate:api
```

### Step 3: Update Code

Fix TypeScript errors where API changed:

```typescript
// v1 code
const category = icon.category;  // string

// v2 code (if category became object)
const category = icon.category.id;  // object
```

### Step 4: Test Thoroughly

```bash
npm run test
npm run build
```

## Resources

- [Orval Documentation](https://orval.dev/)
- [React Query Documentation](https://tanstack.com/query/latest)
- [OpenAPI Specification](https://swagger.io/specification/)
- [Icon API OpenAPI Spec](../specs/openapi-v1.yaml)
- [API Versioning Guide](./api-versioning-guide.md)

## Support

For help with client setup:
- Review the generated client code in `lib/api/icon-api/`
- Check [API documentation](./api.md)
- Contact: support@aidiagrammaker.com
