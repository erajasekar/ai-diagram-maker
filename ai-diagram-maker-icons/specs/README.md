# OpenAPI Specifications

This directory contains OpenAPI (formerly Swagger) specifications for the Icon Search API.

## Files

- **`openapi-v1.yaml`** - Current stable version (v1)
- **`001-icon-search-tool/`** - Legacy spec (pre-versioning, kept for reference)

## Current Version: v1

**Spec File**: [`openapi-v1.yaml`](./openapi-v1.yaml)  
**Base URL**: `http://localhost:3000/api/v1` (dev) or `https://icons.aidiagrammaker.com/api/v1` (prod)  
**Status**: Stable

### Endpoints

- `POST /icons/search` - Search icons by keywords
- `GET /icons/{id}` - Get icon by ID
- `GET /categories` - List all categories
- `GET /health` - Health check (no auth required)

## Using the Spec

### View Documentation

**Option 1: Redoc (Recommended)**

```bash
# Install Redoc CLI
npm install -g @redocly/cli

# Generate HTML docs
npx @redocly/cli build-docs specs/openapi-v1.yaml --output docs/api-reference.html

# Or serve interactively
npx @redocly/cli preview-docs specs/openapi-v1.yaml
```

**Option 2: Swagger UI**

Visit: https://editor.swagger.io/  
Copy and paste the contents of `openapi-v1.yaml`

### Validate Spec

```bash
# Lint for errors
npx @redocly/cli lint specs/openapi-v1.yaml

# Validate with openapi-typescript
npm install -D openapi-typescript
npx openapi-typescript specs/openapi-v1.yaml --help
```

### Generate TypeScript Client

Consumer applications use [Orval](https://orval.dev/) to auto-generate clients:

```bash
# In consumer app
npx orval --config orval.config.ts
```

See the [Client Setup Guide](../docs/client-setup-guide.md) for details.

## Versioning

### When to Create a New Version

Only create v2 for **breaking changes**:

- ❌ Removing response fields
- ❌ Changing field types
- ❌ Renaming fields
- ❌ Removing endpoints

For **non-breaking changes**, update v1 in place:

- ✅ Adding optional fields
- ✅ Adding new endpoints
- ✅ Adding enum values

See the [API Versioning Guide](../docs/api-versioning-guide.md) for details.

### Creating v2 (Future)

When breaking changes are needed:

```bash
# Copy v1 as starting point
cp specs/openapi-v1.yaml specs/openapi-v2.yaml

# Update version and servers
sed -i '' 's/version: 1.0.0/version: 2.0.0/' specs/openapi-v2.yaml
sed -i '' 's/api\/v1/api\/v2/g' specs/openapi-v2.yaml

# Edit spec with breaking changes
vim specs/openapi-v2.yaml
```

Then create corresponding route handlers in `app/api/v2/`.

## Spec Structure

### Key Components

```yaml
openapi: 3.0.3
info:
  title: Icon Search Tool API
  version: 1.0.0

servers:
  - url: http://localhost:3000/api/v1
  - url: https://icons.aidiagrammaker.com/api/v1

paths:
  /icons/search:
    post:
      operationId: searchIcons  # Used by code generators
      tags: [icons]              # Organizes endpoints
      # ...

components:
  schemas:
    Icon:          # Reusable schema
      type: object
      properties:
        # ...
  
  securitySchemes:
    ApiKeyAuth:    # Authentication scheme
      type: apiKey
      in: header
      name: x-api-key
```

### operationId Convention

Format: `{verb}{ResourceName}`

Examples:
- `searchIcons` (POST /icons/search)
- `getIconById` (GET /icons/{id})
- `listCategories` (GET /categories)
- `getHealth` (GET /health)

These IDs become function names in generated clients.

### Tags

Organize endpoints into logical groups:

- `icons` - Icon search and retrieval
- `categories` - Category management
- `health` - Health and status checks

## Keeping Spec in Sync

### Manual Sync (Current)

When changing the API:

1. ✅ Update OpenAPI spec (`specs/openapi-v1.yaml`)
2. ✅ Update Zod schemas (`lib/types/api.ts`)
3. ✅ Update route handlers
4. ✅ Test endpoints

### Future: Automated Sync

Consider using `@asteasolutions/zod-to-openapi` to generate OpenAPI from Zod schemas:

```typescript
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

extendZodWithOpenApi(z);

const SearchRequestSchema = z.object({
  query: z.string().min(1).openapi({
    description: 'Search query string',
    example: 'database',
  }),
});
```

## Best Practices

### DO ✅

- **Add descriptions** to all fields and endpoints
- **Include examples** for requests and responses
- **Document error cases** (400, 401, 404, 500)
- **Use $ref** for reusable schemas
- **Version in URL path** (/api/v1, /api/v2)
- **Validate before committing** (lint with Redoc CLI)

### DON'T ❌

- **Don't duplicate schemas** - Use $ref instead
- **Don't forget operationId** - Required for code generation
- **Don't use inline schemas** - Extract to components
- **Don't remove fields** - Create new version instead
- **Don't forget security** - Document authentication

## Tools

### Recommended Tools

- **[Redoc CLI](https://redocly.com/redoc/)** - Beautiful docs generator
- **[Orval](https://orval.dev/)** - TypeScript client generator
- **[Swagger Editor](https://editor.swagger.io/)** - Online editor
- **[OpenAPI Generator](https://openapi-generator.tech/)** - Multi-language generators

### VS Code Extensions

- **OpenAPI (Swagger) Editor** - YAML validation and autocomplete
- **Redocly OpenAPI** - Linting and preview

## Testing

### Automated Tests

```typescript
// tests/openapi-spec.test.ts
import { describe, test, expect } from 'vitest';
import YAML from 'yaml';
import fs from 'fs/promises';

describe('OpenAPI Spec', () => {
  test('is valid YAML', async () => {
    const content = await fs.readFile('specs/openapi-v1.yaml', 'utf-8');
    const parsed = YAML.parse(content);
    expect(parsed.openapi).toBe('3.0.3');
  });

  test('all endpoints have operationId', async () => {
    const content = await fs.readFile('specs/openapi-v1.yaml', 'utf-8');
    const spec = YAML.parse(content);
    
    for (const [path, methods] of Object.entries(spec.paths)) {
      for (const [method, operation] of Object.entries(methods)) {
        expect(operation).toHaveProperty('operationId');
      }
    }
  });
});
```

## Resources

- [OpenAPI Specification](https://spec.openapis.org/oas/v3.0.3)
- [OpenAPI Guide](https://swagger.io/docs/specification/about/)
- [Orval Documentation](https://orval.dev/)
- [Redoc Documentation](https://redocly.com/docs/redoc/)

## Support

For questions about the OpenAPI spec:
- Review [API Versioning Guide](../docs/api-versioning-guide.md)
- Check [Client Setup Guide](../docs/client-setup-guide.md)
- Contact: support@aidiagrammaker.com
