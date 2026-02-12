# Changelog

All notable changes to the Icon Search API will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-11

### Added

- **API Versioning**: Implemented URL path versioning (v1)
  - All endpoints now under `/api/v1/*` prefix
  - Version headers in all responses (`X-API-Version`, `X-API-Spec`)
  - Health endpoint includes version information

- **OpenAPI Specification**: Created comprehensive OpenAPI v3.0.3 spec
  - File: `specs/openapi-v1.yaml`
  - Complete schemas for all endpoints
  - Examples and detailed descriptions
  - operationIds for code generation support

- **Documentation**:
  - API Versioning & Evolution Guide (`docs/api-versioning-guide.md`)
  - Client Setup Guide with Orval (`docs/client-setup-guide.md`)
  - OpenAPI Spec README (`specs/README.md`)

- **Consumer Support**: Full support for auto-generated TypeScript clients
  - Orval-compatible OpenAPI spec
  - React Query hooks generation
  - Zod schema generation
  - MSW mock generation

### Changed

- **Breaking**: All API endpoints moved from `/api/*` to `/api/v1/*`
  - Old: `POST /api/icons/search`
  - New: `POST /api/v1/icons/search`

- **Health Endpoint**: Enhanced with version information
  - Added `version.current` field
  - Added `version.spec` field pointing to OpenAPI spec

### Migration Guide

For existing consumers:

1. Update base URL from `/api` to `/api/v1`
2. Update API calls:
   ```typescript
   // Before
   fetch('/api/icons/search', ...)
   
   // After
   fetch('/api/v1/icons/search', ...)
   ```

3. Or better: Set up auto-generated client (see `docs/client-setup-guide.md`)

### Technical Details

- Next.js 15.1.6
- TypeScript 5.7.3
- Zod 3.24.1 for validation
- OpenAPI 3.0.3 specification

## [0.1.0] - 2026-02-01 (Pre-versioning)

### Added

- Initial icon search API implementation
- Full-text search with fuzzy matching
- Category and source filtering
- API key authentication
- In-memory search index
- Health check endpoint

### Endpoints

- `POST /api/icons/search` - Search icons
- `GET /api/icons/{id}` - Get icon by ID
- `GET /api/categories` - List categories
- `GET /api/health` - Health check

[1.0.0]: https://github.com/your-org/ai-diagram-maker/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/your-org/ai-diagram-maker/releases/tag/v0.1.0
