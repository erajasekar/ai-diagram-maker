# API Versioning - Quick Start

## What Changed? 🎉

Your Icon Search API is now **properly versioned** using OpenAPI-first development!

### Before
```
POST /api/icons/search
```

### After
```
POST /api/v1/icons/search
```

All endpoints now live under `/api/v1/`.

## For API Developers (This Repo)

### Key Files

- **OpenAPI Spec**: [`specs/openapi-v1.yaml`](specs/openapi-v1.yaml) ← Source of truth
- **API Routes**: `app/api/v1/*` ← All versioned endpoints
- **Guides**: `docs/api-versioning-guide.md` & `docs/client-setup-guide.md`

### Quick Commands

```bash
# Validate OpenAPI spec
npx @redocly/cli lint specs/openapi-v1.yaml

# Type check
npm run type-check

# Run dev server
npm run dev

# Test endpoints
curl http://localhost:3000/api/v1/health
```

### Making Changes

**Non-breaking** (add to v1):
- ✅ Add optional fields
- ✅ Add new endpoints
- ✅ Add enum values

**Breaking** (requires v2):
- ❌ Remove fields
- ❌ Change types
- ❌ Rename fields

See [`docs/api-versioning-guide.md`](docs/api-versioning-guide.md) for details.

## For Consumer App Developers

### Setup Auto-Generated Client (Recommended)

1. **Install Orval**
   ```bash
   npm install -D orval
   npm install @tanstack/react-query
   ```

2. **Create `orval.config.ts`**
   ```typescript
   import { defineConfig } from 'orval';
   
   export default defineConfig({
     'icon-api': {
       input: {
         target: '../ai-diagram-maker-icons/specs/openapi-v1.yaml',
       },
       output: {
         target: './lib/api/icon-api/icon-api.ts',
         client: 'react-query',
       },
     },
   });
   ```

3. **Generate client**
   ```bash
   npm run generate:api
   ```

4. **Use in your app**
   ```typescript
   import { useSearchIcons } from '@/lib/api/icon-api/icon-api';
   
   const { data, isLoading } = useSearchIcons({
     query: 'database',
     limit: 10,
   });
   ```

See [`docs/client-setup-guide.md`](docs/client-setup-guide.md) for complete setup.

### Quick Update (Manual)

Just update your base URL:

```typescript
// Before
const API_URL = 'http://localhost:3000/api';

// After  
const API_URL = 'http://localhost:3000/api/v1';
```

## Documentation

### Guides
- 📖 [API Versioning & Evolution Guide](docs/api-versioning-guide.md) - How to version the API
- 🔧 [Client Setup Guide](docs/client-setup-guide.md) - How to generate clients
- 📋 [API Reference](docs/api.md) - Complete endpoint documentation
- 📝 [CHANGELOG](CHANGELOG.md) - Version history

### OpenAPI Spec
- 📄 [OpenAPI v1 Spec](specs/openapi-v1.yaml) - Machine-readable API contract
- 📚 [Spec README](specs/README.md) - How to use and validate the spec

### Implementation
- ✅ [Implementation Summary](docs/implementation-summary.md) - What was done

## Architecture

```
┌─────────────────────┐
│  Consumer App       │
│  (Next.js)          │
└──────────┬──────────┘
           │
           │ Orval generates client
           │ from OpenAPI spec
           ▼
┌─────────────────────┐
│  Generated Client   │
│  - Types            │
│  - React Query      │
│  - MSW Mocks        │
└──────────┬──────────┘
           │
           │ HTTP calls
           │
           ▼
┌─────────────────────┐
│  Icon API Server    │
│  /api/v1/*          │
│                     │
│  Validates with Zod │
│  Serves responses   │
└─────────────────────┘
```

## Benefits

- ✅ **Type Safety** - Auto-generated types ensure client-server contract
- ✅ **Zero Manual Code** - Client generated from OpenAPI spec
- ✅ **Easy Evolution** - Version only when truly breaking
- ✅ **React Query Hooks** - `useSearchIcons()`, `useGetIcon()` auto-generated
- ✅ **Testing Mocks** - MSW handlers generated automatically
- ✅ **Single Source of Truth** - OpenAPI spec defines everything

## Version Information

All responses include version headers:

```http
HTTP/1.1 200 OK
X-API-Version: v1
X-API-Spec: /specs/openapi-v1.yaml
```

Health endpoint includes version in body:

```json
{
  "status": "healthy",
  "version": {
    "current": "v1",
    "spec": "/specs/openapi-v1.yaml"
  }
}
```

## Quick Test

```bash
# Health check (works immediately)
curl http://localhost:3000/api/v1/health

# With API key
curl -X POST http://localhost:3000/api/v1/icons/search \
  -H "x-api-key: your-key" \
  -H "Content-Type: application/json" \
  -d '{"query": "database", "limit": 5}'
```

## Next Steps

### For API Server ✅ (Done)
- [x] OpenAPI spec created
- [x] Routes moved to v1
- [x] Version headers added
- [x] Documentation complete

### For Consumer App ⏳ (To Do)
- [ ] Install Orval
- [ ] Configure Orval
- [ ] Generate client
- [ ] Test integration

Follow the [Client Setup Guide](docs/client-setup-guide.md) to complete consumer setup.

## Support

Questions? Check:
- [API Versioning Guide](docs/api-versioning-guide.md) - How versioning works
- [Client Setup Guide](docs/client-setup-guide.md) - How to use the API
- [Implementation Summary](docs/implementation-summary.md) - What was implemented

---

**Version**: 1.0.0  
**Date**: 2026-02-11  
**Status**: ✅ API Server Ready | ⏳ Consumer Setup Pending
