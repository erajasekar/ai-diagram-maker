# API Versioning & Evolution Guide

## Overview

This guide explains how the Icon Search API is versioned and how to evolve it over time while maintaining compatibility with consumer applications.

## Versioning Strategy

### Current Version: v1

- **Base URL**: `http://localhost:3000/api/v1` (dev) or `https://icons.aidiagrammaker.com/api/v1` (prod)
- **OpenAPI Spec**: [`/specs/openapi-v1.yaml`](../specs/openapi-v1.yaml)
- **Status**: Stable

### Philosophy

We use **URL path versioning** with a pragmatic approach for internal APIs:

- ✅ **Version only for major breaking changes** - Create v2 only when absolutely necessary
- ✅ **Update v1 in place for non-breaking changes** - Add optional fields, new endpoints
- ✅ **Keep transitions short** - Internal use allows quick coordinated migrations (1 month vs 3-6 months)
- ✅ **OpenAPI spec is source of truth** - Consumers generate clients from the spec

## What Requires a New Version?

### Breaking Changes (Require v2)

These changes **require a new version** because they break existing clients:

- ❌ **Removing response fields**
  ```yaml
  # v1
  Icon:
    properties:
      name: string
      deprecated_field: string  # ← Removing this requires v2
  
  # v2 - OK to remove
  Icon:
    properties:
      name: string
  ```

- ❌ **Changing field types**
  ```yaml
  # v1
  category: string
  
  # v2 - Breaking change
  category:
    type: object
    properties:
      id: string
      name: string
  ```

- ❌ **Renaming fields without aliases**
  ```yaml
  # v1
  importedAt: string
  
  # v2 - Breaking change
  createdAt: string  # Renamed from importedAt
  ```

- ❌ **Removing endpoints**
  ```
  DELETE /api/v1/icons/category/{category}
  ```

- ❌ **Making optional fields required**
  ```yaml
  # v1
  subcategory:
    type: string
    # optional
  
  # v2 - Breaking change
  subcategory:
    type: string
  required:
    - subcategory  # Now required
  ```

### Non-Breaking Changes (Update v1 in place)

These changes **can be added to v1** without breaking existing clients:

- ✅ **Adding optional fields**
  ```yaml
  Icon:
    properties:
      name: string
      newOptionalField: string  # ← Safe to add
  ```

- ✅ **Adding new endpoints**
  ```
  POST /api/v1/icons/bulk
  ```

- ✅ **Adding new enum values**
  ```yaml
  # Safe to add new categories
  category:
    enum: [database, server, cloud, new-category]
  ```

- ✅ **Relaxing validation** (making required fields optional)
  ```yaml
  # v1
  required: [name, category]
  
  # v1 updated (safe)
  required: [name]  # category now optional
  ```

- ✅ **Adding query parameters**
  ```
  GET /api/v1/icons/search?sort=name&order=asc  # New params
  ```

- ✅ **Performance improvements** (same API contract)

## Version Headers

All v1 endpoints return version information in response headers:

```http
HTTP/1.1 200 OK
Content-Type: application/json
X-API-Version: v1
X-API-Spec: /specs/openapi-v1.yaml
X-Response-Time: 3.2ms
```

### Health Endpoint

The `/api/v1/health` endpoint includes version info in the response body:

```json
{
  "status": "healthy",
  "timestamp": "2026-02-11T12:00:00Z",
  "version": {
    "current": "v1",
    "spec": "/specs/openapi-v1.yaml"
  },
  "icons": {
    "total": 523,
    "lastIndexed": "2026-02-11T11:00:00Z"
  }
}
```

## Creating a New Version (v2)

When breaking changes are unavoidable, follow this process:

### Step 1: Create OpenAPI v2 Spec

```bash
# Copy current spec as starting point
cp specs/openapi-v1.yaml specs/openapi-v2.yaml
```

Update the spec with breaking changes:

```yaml
# specs/openapi-v2.yaml
openapi: 3.0.3
info:
  title: Icon Search Tool API
  version: 2.0.0  # ← Increment version

servers:
  - url: http://localhost:3000/api/v2  # ← Update to v2
  - url: https://icons.aidiagrammaker.com/api/v2
```

### Step 2: Create v2 Routes

```bash
# Create v2 directory
mkdir -p app/api/v2

# Copy v1 routes as starting point
cp -r app/api/v1/* app/api/v2/
```

Update route handlers:

```typescript
// app/api/v2/icons/search/route.ts
export async function POST(request: NextRequest) {
  // ... implementation with v2 changes
  
  return NextResponse.json(result, {
    headers: {
      "X-API-Version": "v2",  // ← Update version
      "X-API-Spec": "/specs/openapi-v2.yaml",
    },
  });
}
```

### Step 3: Document Breaking Changes

Create a migration guide:

```markdown
# docs/migration-v1-to-v2.md

## Breaking Changes in v2

### 1. Category Field Structure Changed

**v1 (deprecated)**:
```json
{
  "category": "database"
}
```

**v2 (current)**:
```json
{
  "category": {
    "id": "database",
    "name": "Database"
  }
}
```

### 2. Field Renamed: importedAt → createdAt

...
```

### Step 4: Update Consumer Applications

In consumer apps, update the Orval config:

```typescript
// orval.config.ts
export default defineConfig({
  'icon-api': {
    input: {
      target: '../ai-diagram-maker-icons/specs/openapi-v2.yaml',  // ← Update to v2
    },
    // ...
  },
});
```

Regenerate client:

```bash
npm run generate:api
```

Update imports:

```typescript
// Before (v1)
import { useSearchIcons } from '@/lib/api/icon-api/v1/icon-api';

// After (v2)
import { useSearchIcons } from '@/lib/api/icon-api/v2/icon-api';
```

### Step 5: Transition Period

1. **Week 1**: Deploy v2, both v1 and v2 available
2. **Week 2-4**: Migrate all consumer apps to v2
3. **Week 5**: Remove v1 routes and spec

```bash
# After all consumers migrated
rm -rf app/api/v1
rm specs/openapi-v1.yaml
```

## Development Workflow

### When Making API Changes

1. **Assess breaking impact**
   - Is this a breaking change?
   - Can I make it non-breaking with optional fields?

2. **Choose version strategy**
   - Non-breaking → Update v1 in place
   - Breaking → Create v2

3. **Update OpenAPI spec first**
   ```bash
   # Edit spec
   vim specs/openapi-v1.yaml
   
   # Validate spec
   npx @redocly/cli lint specs/openapi-v1.yaml
   ```

4. **Update route handlers**
   - Add new fields/endpoints
   - Update Zod validation schemas
   - Add tests

5. **Notify consumers**
   - Commit changes to git
   - Consumers pull changes and regenerate clients
   - Test integration

### Keeping OpenAPI & Zod in Sync

**Challenge**: API server uses Zod for runtime validation, OpenAPI spec for client generation.

**Current approach**: Manual sync
- Update OpenAPI spec in `specs/openapi-v1.yaml`
- Update Zod schemas in `lib/types/api.ts`
- Keep them aligned during reviews

**Future improvement**: Use `@asteasolutions/zod-to-openapi` to generate OpenAPI from Zod schemas automatically.

## Testing Strategy

### Validate OpenAPI Spec

```bash
# Install validator
npm install -D @redocly/cli

# Lint spec
npx @redocly/cli lint specs/openapi-v1.yaml

# Generate docs
npx @redocly/cli build-docs specs/openapi-v1.yaml --output docs/api-reference.html
```

### Test API Contracts

Use generated types in integration tests:

```typescript
// tests/integration/api-v1.test.ts
import { describe, test, expect } from 'vitest';

describe('API v1 Contract', () => {
  test('search endpoint returns correct schema', async () => {
    const response = await fetch('/api/v1/icons/search', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.API_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: 'database', limit: 5 }),
    });
    
    expect(response.headers.get('X-API-Version')).toBe('v1');
    
    const data = await response.json();
    expect(data).toHaveProperty('icons');
    expect(data).toHaveProperty('total');
    expect(data).toHaveProperty('query');
    expect(data).toHaveProperty('took');
  });
});
```

## Best Practices

### DO ✅

- **Add optional fields** instead of changing existing ones
- **Document all changes** in OpenAPI spec descriptions
- **Use semantic versioning** for the spec (1.0.0, 2.0.0)
- **Test breaking changes** before deploying v2
- **Coordinate migrations** in advance with consumer teams
- **Keep transitions short** (1 month for internal APIs)

### DON'T ❌

- **Don't create versions unnecessarily** - Only for true breaking changes
- **Don't remove v1 without migration** - Ensure all consumers upgraded
- **Don't surprise consumers** - Announce breaking changes in advance
- **Don't forget to update docs** - Keep OpenAPI spec and markdown docs in sync
- **Don't break semantic versioning** - 1.x.x for non-breaking, 2.0.0 for breaking

## Version History

### v1.0.0 (2026-02-11) - Initial Stable Release

**Endpoints**:
- `POST /api/v1/icons/search` - Search icons by keywords
- `GET /api/v1/icons/{id}` - Get icon by ID
- `GET /api/v1/categories` - List all categories
- `GET /api/v1/health` - Health check

**Features**:
- Full-text search with fuzzy matching
- Category and source filtering
- Pagination support
- API key authentication
- Response versioning headers

## Support

For questions about API versioning or migration help:
- Check the [OpenAPI spec](../specs/openapi-v1.yaml)
- Review [API documentation](./api.md)
- Contact: support@aidiagrammaker.com
