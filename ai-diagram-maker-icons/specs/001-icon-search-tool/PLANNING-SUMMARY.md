# Planning Summary: Icon Search Tool

**Date**: February 1, 2026  
**Feature Branch**: `001-icon-search-tool`  
**Command**: `/speckit.plan`  
**Status**: ✅ **COMPLETE** (Phase 0 & Phase 1)

---

## Executive Summary

The Icon Search Tool planning phase is complete. All technical decisions have been finalized, the architecture has been designed, and comprehensive documentation has been generated. The project is ready for task breakdown (Phase 2) and implementation.

**Key Highlights**:
- ✅ Technology stack defined: Next.js 15, TypeScript, React 19, Shadcn UI
- ✅ Architecture designed: Service-oriented, stateless REST API
- ✅ Performance targets established: <10ms search, <50ms API response
- ✅ Data model complete: 5 entities with validation rules
- ✅ API contracts specified: 3 endpoints in OpenAPI 3.0 format
- ✅ All constitutional gates passed

---

## Technical Stack

### Core Technologies

| Category | Technology | Version | Purpose |
|----------|-----------|---------|---------|
| **Framework** | Next.js | 15+ (App Router) | Full-stack web framework |
| **Language** | TypeScript | Latest (strict mode) | Type-safe development |
| **UI Library** | React | 19+ | Component-based UI |
| **Component System** | Shadcn UI | Latest | Pre-built accessible components |
| **Styling** | Tailwind CSS | Latest | Utility-first CSS |
| **UI Primitives** | Radix UI | Latest | Accessible component primitives |
| **Validation** | Zod | Latest | Runtime type validation |
| **Testing** | Vitest | Latest | Unit & integration tests |
| **E2E Testing** | Playwright | Latest | End-to-end browser tests |

### Architecture Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                        Next.js App Router                   │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  UI Layer (app/pages)                                       │
│        ↓                                                    │
│  API Routes (app/api/)                                      │
│        ↓                                                    │
│  Service Layer (lib/services/)                              │
│   - icon-search.ts (business logic)                         │
│   - icon-storage.ts (data access)                           │
│   - metadata-generator.ts (AI integration)                  │
│        ↓                                                    │
│  Data Layer (lib/utils/)                                    │
│   - search-index.ts (in-memory index)                       │
│   - data/icons.json (JSON storage)                          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Architecture Decisions

### 1. Storage Strategy: Separate JSON Files Per Source

**Decision**: Use separate JSON files per icon source (`icons-terrastruct.json`, `icons-custom.json`) instead of a single merged file.

**Rationale**:
- Simplicity: No database setup, migrations, or ORM complexity
- Source isolation: Each import script only touches its own file
- Parallel imports: Multiple sources can be imported simultaneously
- Version control: Smaller diffs, clearer change attribution
- Rollback capability: Easy to refresh or rollback a single source
- Performance: Load all files at startup, merge in memory (~80ms for 5000 icons)

**Trade-offs**:
- ✅ Import scripts simpler (no merge logic needed)
- ✅ Source-specific operations easy
- ⚠️ Slightly more complex startup (load multiple files vs one)
- ❌ Not suitable for >10,000 icons total (then consider database)

**See**: `storage-strategy-analysis.md` for detailed pros/cons comparison

---

### 2. Search Implementation: In-Memory Index

**Decision**: Build keyword → icon ID inverted index in memory at application startup.

**Rationale**:
- Performance: O(1) keyword lookups enable <10ms response times
- Simplicity: No external search engine (Elasticsearch, Algolia) needed
- Memory efficiency: ~500 icons = ~2MB memory footprint

**Algorithm**:
```typescript
keywordMap: Map<string, Set<string>>  // "database" → ["icon-1", "icon-3"]
iconData: Map<string, Icon>           // "icon-1" → {id, name, url, ...}

// Search: O(1) lookup + O(n) ranking where n = result count
```

**Trade-offs**:
- ❌ Index rebuild required on data changes (acceptable for V1)
- ✅ Vastly faster than database queries for this use case

---

### 3. Search API Method: POST (Not GET)

**Decision**: Use POST method for search endpoint (`POST /api/icons/search`) with JSON body, not GET with query parameters.

**Rationale**:
- Complex search criteria: Body supports nested filters better than query strings
- URL length limits: Avoid issues with long multi-keyword queries
- Future extensibility: Easy to add complex filters (arrays, objects)
- RESTful debate: POST acceptable for complex queries (not just for mutations)
- Security: Request body not logged in browser history or server access logs

**Request Format**:
```json
POST /api/icons/search
{
  "query": "database server",
  "category": "database",
  "source": "terrastruct",
  "limit": 10
}
```

**Trade-offs**:
- ❌ Slightly less RESTful than GET (POST typically for mutations)
- ❌ Can't bookmark or share search URLs directly
- ✅ Better for complex/long queries
- ✅ More extensible for future features

---

### 4. API Design: Next.js 15 API Routes

**Decision**: Use Next.js App Router API routes for RESTful backend.

**Rationale**:
- Unified deployment: Frontend + backend in single Next.js app
- Stateless: No session management, horizontally scalable
- Simplicity: No separate Express/Fastify server needed

**Endpoints**:
1. `POST /api/icons/search` - Search (body: {query, category?, source?, limit?})
2. `GET /api/icons/{id}` - Get by ID
3. `GET /api/categories` - List categories

**Note**: Search uses POST method to support complex search criteria and avoid URL length limitations.

**Trade-offs**:
- ❌ Less flexible than dedicated API framework for complex logic
- ✅ Perfect for simple CRUD operations and our use case

---

### 5. Authentication: API Key (Environment Variables)

**Decision**: Single API key stored in `.env`, validated per request.

**Rationale**:
- Stateless: No session management
- Simple: Sufficient for single trusted client (AI Diagram Maker)
- Secure: HTTPS in production, key rotation supported

**Implementation**:
```typescript
// Middleware validates x-api-key header
if (request.headers.get('x-api-key') !== process.env.API_KEY) {
  return 401 Unauthorized
}
```

**Trade-offs**:
- ❌ Single key = single point of compromise (mitigated by rotation)
- ✅ Simpler than JWT/OAuth for V1 requirements

---

### 6. Icon Integration: Web Scraping + AI Metadata

**Decision**: Scrape Terrastruct website for icon list, generate metadata using Claude.

**Rationale**:
- Automation: 500+ icons too many for manual entry
- Rich metadata: AI generates contextual keywords and categories
- No hosting: Reference Terrastruct CDN URLs (no download needed)

**Process**:
```
1. Scrape icons.terrastruct.com → Extract icon URLs
2. For each icon:
   - Parse name from URL/filename
   - Call Claude API to generate keywords, synonyms, category
   - Save metadata to icons.json
3. Manual override supported for corrections
```

**Trade-offs**:
- ❌ Dependency on Terrastruct URL stability
- ✅ Scales to any number of icons with minimal manual work

---

## Generated Artifacts

### Documentation Files

| File | Purpose | Status |
|------|---------|--------|
| **plan.md** | Overall implementation plan | ✅ Complete |
| **research.md** | Technical decisions & best practices | ✅ Complete |
| **data-model.md** | Entity definitions & validation | ✅ Complete |
| **quickstart.md** | Developer setup guide | ✅ Complete |
| **contracts/openapi.yaml** | REST API specification | ✅ Complete |

### Configuration Files

| File | Purpose | Status |
|------|---------|--------|
| **.cursor/rules/specify-rules.mdc** | Cursor IDE agent context | ✅ Updated |

### Project Structure (To Be Created)

```text
ai-diagram-maker-icons/
├── app/                       # Next.js App Router
│   ├── api/                   # Backend API routes
│   │   ├── icons/route.ts     # Search endpoint
│   │   ├── icons/[id]/route.ts # Get by ID
│   │   └── categories/route.ts # List categories
│   └── page.tsx               # Home page
├── lib/
│   ├── services/              # Business logic
│   │   ├── icon-search.ts
│   │   ├── icon-storage.ts
│   │   └── metadata-generator.ts
│   ├── types/                 # TypeScript types
│   │   ├── icon.ts
│   │   └── search.ts
│   └── utils/                 # Helpers
│       └── search-index.ts    # In-memory index
├── scripts/                   # Admin scripts
│   ├── import-terrastruct.ts  # Import Terrastruct icons
│   └── import-custom.ts       # Import custom icons
├── data/                      # JSON data storage
│   ├── icons-terrastruct.json # Terrastruct icons (~500)
│   ├── icons-custom.json      # Custom branded icons
│   └── categories.json        # Category index (aggregated)
├── public/icons/custom/       # Custom icon files
└── tests/                     # Test files
    ├── unit/
    ├── integration/
    └── e2e/
```

---

## Data Model Summary

### Core Entities

**1. Icon**
- **Purpose**: Represents a visual graphic for diagrams
- **Fields**: id, name, keywords[], category, storageSource, url, attribution, license, importedAt
- **Validation**: Zod schema with strict constraints
- **Relationships**: Many-to-one with Category

**2. Category**
- **Purpose**: Classification grouping for icons
- **Fields**: id, name, iconCount
- **Examples**: database, server, cloud, user, network

**3. SearchQuery** (Request DTO)
- **Purpose**: API search request parameters
- **Fields**: q (query), category, source, limit, offset

**4. SearchResult** (Response DTO)
- **Purpose**: API search response
- **Fields**: icons[], total, query, took (ms)

**5. ApiError** (Response DTO)
- **Purpose**: Standardized error format
- **Fields**: error (code), message, details

### In-Memory Index Structure

```typescript
interface SearchIndex {
  keywordMap: Map<string, Set<string>>   // keyword → icon IDs
  categoryMap: Map<string, Set<string>>  // category → icon IDs
  sourceMap: Map<string, Set<string>>    // source → icon IDs
  iconData: Map<string, Icon>            // icon ID → metadata
  totalIcons: number
  lastBuiltAt: Date
}
```

---

## API Contract Summary

### Endpoints

**1. Search Icons**
```
POST /api/icons/search
Body: { query: string, category?: string, source?: string, limit?: number }
→ 200 OK: { icons: [...], total: number, query: string, took: number }
→ 400 Bad Request: Invalid request body
→ 401 Unauthorized: Missing/invalid API key
```

**2. Get Icon by ID**
```
GET /api/icons/{id}
→ 200 OK: { id, name, keywords, ... }
→ 404 Not Found: Icon doesn't exist
→ 401 Unauthorized: Missing/invalid API key
```

**3. List Categories**
```
GET /api/categories
→ 200 OK: { categories: [...], total: number }
→ 401 Unauthorized: Missing/invalid API key
```

### Authentication

All endpoints require `x-api-key` header:
```bash
# Search icons (POST)
curl -X POST \
  -H "x-api-key: your-secret-key" \
  -H "Content-Type: application/json" \
  -d '{"query":"database","limit":10}' \
  "https://icons.aidiagrammaker.com/api/icons/search"
```

---

## Performance Targets

| Metric | Target | Strategy |
|--------|--------|----------|
| **Search Response** | <10ms (95th percentile) | In-memory O(1) keyword lookups |
| **API Response** | <50ms (95th percentile) | Minimal processing, efficient index |
| **Cold Start** | <2 seconds | Lazy load config, fast JSON parsing |
| **Metadata Load** | <100ms | Optimized JSON reading, async I/O |
| **Memory Usage** | <50MB | Compact index structure |
| **Concurrent Users** | 1,000+ | Stateless design, horizontal scaling |

---

## Constitution Compliance

### All Gates Passed ✅

| Principle | Compliance | Evidence |
|-----------|------------|----------|
| **Simplicity First** | ✅ | JSON storage, no database, in-memory search |
| **Performance & Speed** | ✅ | <10ms search, <50ms API, <2s startup |
| **Service-Oriented** | ✅ | Clear layer separation: API → Services → Data |
| **UI Consistency** | ✅ | Shadcn UI for all components |
| **Reuse Over Reinvent** | ✅ | Next.js patterns, standard REST conventions |
| **Documentation** | ✅ | All docs in proper locations |

**No violations detected.** The design fully adheres to project constitution.

---

## Implementation Readiness

### ✅ Ready for Task Breakdown

**Prerequisites Met**:
- ✅ All technical unknowns resolved
- ✅ Architecture designed and validated
- ✅ Data model defined with validation rules
- ✅ API contracts specified (OpenAPI 3.0)
- ✅ Development environment documented
- ✅ Performance targets established
- ✅ Testing strategy defined

### Next Steps

**Immediate**:
1. **Run `/speckit.tasks`** to break plan into implementation tasks
2. Review tasks for completeness
3. Estimate effort and prioritize

**Implementation Phase**:
1. Initialize Next.js project with TypeScript
2. Set up Shadcn UI and Tailwind
3. Implement data layer (JSON readers, search index)
4. Build API routes (search, get by ID, categories)
5. Create import scripts (Terrastruct scraper)
6. Write tests (unit, integration, E2E)
7. Deploy to staging environment

---

## Key Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| **Terrastruct URL changes** | High | Health checks, manual override support |
| **Search performance degradation** | Medium | Monitor response times, optimize index |
| **Icon library growth >10K** | Low | Reevaluate storage strategy if needed |
| **API key compromise** | Medium | Rotation policy, rate limiting (future) |
| **AI metadata quality** | Low | Manual override mechanism built in |

---

## Success Metrics

**Phase 1 (Current) - Planning**:
- ✅ All technical decisions documented
- ✅ Architecture validated against constitution
- ✅ API contracts complete and testable
- ✅ Development environment setup guide ready

**Phase 2 (Next) - Implementation**:
- API endpoints functional and passing tests
- Icon import pipeline operational
- Performance targets met (<10ms search)
- Documentation complete

**Phase 3 (Future) - Production**:
- 99.9% uptime achieved
- Sub-10ms search for 95% of queries
- 500+ icons indexed and searchable
- AI Diagram Maker integration successful

---

## References

### Specification Documents
- **Feature Spec**: `specs/001-icon-search-tool/spec.md`
- **Implementation Plan**: `specs/001-icon-search-tool/plan.md` ⭐ (this document's parent)
- **Research**: `specs/001-icon-search-tool/research.md`
- **Data Model**: `specs/001-icon-search-tool/data-model.md`
- **API Contract**: `specs/001-icon-search-tool/contracts/openapi.yaml`
- **Quickstart**: `specs/001-icon-search-tool/quickstart.md`

### Project Files
- **Constitution**: `.specify/memory/constitution.md`
- **Agent Context**: `.cursor/rules/specify-rules.mdc`

### External Resources
- Next.js 15 Documentation: https://nextjs.org/docs
- Shadcn UI: https://ui.shadcn.com/
- OpenAPI Specification: https://swagger.io/specification/

---

## Handoff Notes

**For Task Breakdown** (`/speckit.tasks`):
- Focus on API routes first (highest value)
- Search index implementation is critical path
- Import scripts can be developed in parallel
- UI (admin panel) is lower priority for V1

**For Implementation**:
- Start with data layer (icon-storage.ts, search-index.ts)
- Build up to services layer (icon-search.ts)
- API routes last (thin wrappers around services)
- Test each layer before moving up

**For Testing**:
- Prioritize search index unit tests (core functionality)
- API contract tests for all endpoints
- E2E tests for critical path: search → results

---

## Conclusion

The Icon Search Tool is **ready for implementation**. All planning artifacts have been generated, technical decisions are finalized, and the architecture has been validated against project standards.

**Status**: ✅ Phase 0 & Phase 1 Complete  
**Next Command**: `/speckit.tasks`  
**Branch**: `001-icon-search-tool`  
**Estimated LOC**: 2,000-3,000 TypeScript  
**Estimated Files**: 20-30 source files + 15-20 test files

---

*Generated by `/speckit.plan` command on February 1, 2026*
