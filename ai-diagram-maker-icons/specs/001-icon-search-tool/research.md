# Research: Icon Search Tool

**Phase**: 0 (Outline & Research)  
**Date**: February 1, 2026  
**Purpose**: Resolve technical decisions and document best practices for implementation

---

## Research Areas

### 1. Next.js 15 App Router Best Practices

#### Decision: Use App Router with Server and Client Components

**Rationale**:
- **Server Components by default**: Reduces JavaScript bundle size, improves initial page load
- **API Routes colocated**: `/app/api/` provides RESTful endpoints without separate backend
- **Streaming and Suspense**: Built-in support for progressive loading
- **Enhanced caching**: Automatic static/dynamic rendering based on data fetching patterns

**Implementation Patterns**:
```typescript
// API Route: app/api/icons/route.ts
export async function GET(request: Request) {
  // Stateless handler, no session management
  // Returns JSON with proper error handling
}

// Server Component: Can directly access services
import { searchIcons } from '@/lib/services/icon-search'

export default async function Page() {
  const icons = await searchIcons('database')
  return <IconGrid icons={icons} />
}
```

**References**:
- Next.js 15 App Router documentation
- React Server Components RFC
- Vercel deployment best practices

**Alternatives Considered**:
- **Pages Router**: Rejected - older pattern, less optimal for server-side operations
- **Separate Express backend**: Rejected - adds deployment complexity, violates Simplicity First principle

---

### 2. In-Memory Search Index Implementation

#### Decision: Build keyword → icon ID map at application startup

**Rationale**:
- **Performance**: O(1) keyword lookups, enables sub-10ms response times
- **Simplicity**: No external search engine (Elasticsearch, Algolia) required
- **Memory efficiency**: ~500 icons with metadata = ~5-10MB memory footprint
- **Scalability**: Sufficient for up to 10,000 icons before reevaluation needed

**Data Structure**:
```typescript
interface SearchIndex {
  keywordMap: Map<string, Set<string>>  // keyword → icon IDs
  categoryMap: Map<string, Set<string>> // category → icon IDs
  iconData: Map<string, IconMetadata>   // icon ID → full metadata
}
```

**Index Building Strategy**:
1. Load `data/icons.json` at application startup
2. Tokenize icon names, keywords, and synonyms
3. Build inverted index: each keyword points to icon IDs
4. Cache in global singleton or React Server Component cache
5. Rebuild on data changes (manual trigger for V1)

**Search Algorithm**:
1. Normalize query (lowercase, trim)
2. Tokenize multi-word queries
3. For each token, lookup in keywordMap
4. Compute intersection (AND) or union (OR) of results
5. Rank by relevance: exact name match > partial match > keyword match
6. Apply filters (category, storage source)
7. Limit results

**References**:
- Inverted index patterns (common in search engines)
- JavaScript Map/Set performance characteristics
- Node.js memory optimization

**Alternatives Considered**:
- **Fuse.js (fuzzy search library)**: Considered but may be slower than custom index
- **SQLite FTS**: Rejected - adds database complexity
- **Algolia**: Rejected - external service cost, not needed for dataset size

---

### 3. JSON-Based Storage Strategy

#### Decision: Use separate JSON files per source (icons-{source}.json) with in-memory caching

**Rationale**:
- **Simplicity**: No database setup, migrations, or ORM complexity
- **Version control**: Data files can be committed to git for transparency
- **Fast reads**: Load once at startup, serve from memory
- **Sufficient scale**: 500-10,000 icons easily manageable in JSON
- **Easy backup**: Simple file copies, no database dumps

**File Structure**:

**Separate files per source** (see `storage-strategy-analysis.md` for detailed rationale):

**`data/icons-terrastruct.json`**:
```json
{
  "version": "1.0",
  "source": "terrastruct",
  "generatedAt": "2026-02-01T12:00:00Z",
  "iconCount": 523,
  "icons": [
    {
      "id": "terrastruct-database-001",
      "name": "Database",
      "keywords": ["database", "db", "storage", "sql", "data"],
      "category": "database",
      "storageSource": "terrastruct",
      "url": "https://icons.terrastruct.com/database.svg",
      "attribution": "Terrastruct",
      "license": "MIT",
      "importedAt": "2026-02-01T00:00:00Z"
    }
  ]
}
```

**`data/icons-custom.json`**: (same structure, different source)

**`data/categories.json`** (aggregated from all sources):
```json
{
  "version": "1.0",
  "categories": [
    {
      "id": "database",
      "name": "Database",
      "iconCount": 42
    }
  ]
}
```

**Write Strategy**:
- Each import script writes to its own source file (`icons-{source}.json`)
- No merge logic needed - each source is independent
- Atomic writes using temp file + rename pattern
- Post-import: Regenerate aggregated `categories.json`

**Read Strategy**:
- Load all source files at application startup
- Merge icons from all sources in memory
- Validate no duplicate IDs across sources
- Build unified search index from merged data
- Cache parsed data in module-level variable or React cache

**Benefits of Separate Files**:
- ✅ Simpler import scripts (no merge logic)
- ✅ Parallel imports possible
- ✅ Source-specific rollback capability
- ✅ Better version control (smaller diffs)
- ✅ Source isolation (no risk of corrupting other sources)

**References**:
- Node.js `fs.readFileSync()` for synchronous startup loading
- JSON schema validation with Zod

**Alternatives Considered**:
- **SQLite**: Rejected - overkill for simple key-value lookups
- **PostgreSQL**: Rejected - violates Simplicity First, requires hosting/management
- **Redis**: Rejected - external service, not needed for in-memory use case

---

### 4. API Authentication Pattern

#### Decision: API key authentication via environment variables

**Rationale**:
- **Stateless**: No session management, keys validated per request
- **Simple**: Single API key stored in `.env`, validated in middleware
- **Sufficient for V1**: Primary consumer is AI Diagram Maker (trusted client)
- **Future-proof**: Can migrate to JWT or OAuth2 later if needed

**Implementation**:
```typescript
// lib/utils/auth.ts
export function validateApiKey(request: Request): boolean {
  const apiKey = request.headers.get('x-api-key')
  const validKey = process.env.API_KEY
  return apiKey === validKey
}

// app/api/icons/route.ts
export async function GET(request: Request) {
  if (!validateApiKey(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  // ... handle request
}
```

**Security Considerations**:
- Store API key in `.env` (not committed to git)
- Use HTTPS in production (Vercel enforces this)
- Rate limiting (future enhancement)
- Rotate keys periodically

**References**:
- OWASP API Security guidelines
- Next.js environment variables

**Alternatives Considered**:
- **No authentication**: Rejected - API key provides basic protection
- **JWT**: Rejected - overkill for single trusted client scenario
- **OAuth2**: Rejected - complex, not needed for V1

---

### 5. Performance Optimization Techniques

#### Decision: Multi-layered caching and lazy loading

**Optimization Strategies**:

**1. Application Startup Optimization**:
- Load JSON files synchronously at startup (acceptable for <100ms target)
- Build search index immediately after load
- Use Next.js build-time caching for static assets

**2. Search Optimization**:
- Pre-computed keyword map (O(1) lookups)
- Limit result sets (default 20, max 100)
- Avoid expensive string operations in hot path

**3. API Response Optimization**:
- Return only necessary fields (avoid bloated responses)
- Use HTTP compression (gzip/brotli) - handled by Vercel
- Set proper cache headers for static icon URLs

**4. Memory Management**:
- Use JavaScript Map/Set (more efficient than plain objects)
- Avoid memory leaks by not storing request state
- Monitor memory usage in production

**Monitoring**:
```typescript
// lib/utils/performance.ts
export function measureSearchTime(fn: () => any): number {
  const start = performance.now()
  fn()
  return performance.now() - start
}
```

**References**:
- Node.js performance API
- Chrome DevTools profiling
- Vercel performance monitoring

**Alternatives Considered**:
- **Worker threads**: Rejected - not needed for current scale
- **Clustering**: Rejected - Vercel handles horizontal scaling

---

### 6. Terrastruct Icon Integration

#### Decision: Scrape icons.terrastruct.com and reference icons via CDN URLs

**Approach**:
1. **Discovery**: Crawl icons.terrastruct.com to extract icon list
2. **Metadata extraction**: Parse icon names from URLs or filenames
3. **Keyword generation**: Use LLM (Claude) to generate rich keywords from icon names
4. **Category assignment**: AI-based categorization with manual override support
5. **Storage**: Save metadata to `data/icons.json` (don't download icon files)

**Implementation Script**:
```typescript
// scripts/import-terrastruct.ts
async function importTerrastructIcons() {
  // 1. Fetch icon list from Terrastruct website
  const iconUrls = await scrapeTerrastructIconList()
  
  // 2. For each icon, generate metadata
  const icons = await Promise.all(
    iconUrls.map(async (url) => {
      const name = extractNameFromUrl(url)
      const keywords = await generateKeywordsWithAI(name)
      const category = await categorizewithAI(name, keywords)
      
      return {
        id: generateId('terrastruct', name),
        name,
        keywords,
        category,
        storageSource: 'terrastruct',
        url,
        attribution: 'Terrastruct',
        license: 'MIT',
        importedAt: new Date().toISOString()
      }
    })
  )
  
  // 3. Save to data/icons.json
  await saveToJson('data/icons.json', icons)
}
```

**Scraping Strategy**:
- Use `puppeteer` or `cheerio` to parse HTML
- Handle pagination if needed
- Respect robots.txt and rate limits
- Cache results to avoid repeated scraping

**AI Metadata Generation**:
```typescript
async function generateKeywordsWithAI(iconName: string): Promise<string[]> {
  const prompt = `Generate 5-10 relevant search keywords for an icon named "${iconName}". Include synonyms and common terms.`
  const response = await callClaudeAPI(prompt)
  return parseKeywords(response)
}
```

**References**:
- Terrastruct icon library structure
- Web scraping best practices
- Claude API for AI metadata generation

**Alternatives Considered**:
- **Manual metadata entry**: Rejected - too time-consuming for 500+ icons
- **Download and host icons**: Rejected - increases storage costs, licensing concerns

---

### 7. Testing Strategy

#### Decision: Layered testing approach with focus on critical paths

**Test Pyramid**:
```
     E2E (Playwright)
       /\
      /  \
     / Integration (Vitest) \
    /________________________\
   /     Unit (Vitest)        \
  /______________________________\
```

**Critical Paths to Test**:

**1. Search Functionality** (Priority: High):
- Unit tests: search index building, keyword matching, ranking algorithm
- Integration tests: API endpoint with various query parameters
- E2E tests: Complete search flow from request to response

**2. API Contracts** (Priority: High):
- Schema validation (request/response formats)
- Error handling (404, 401, 400)
- Performance benchmarks (<10ms search, <50ms API response)

**3. Icon Import Pipeline** (Priority: Medium):
- Script execution tests
- Metadata generation validation
- JSON file integrity checks

**4. Configuration Loading** (Priority: Low):
- Environment variable validation
- Config file parsing

**Testing Tools**:
- **Vitest**: Fast unit testing framework (compatible with Next.js)
- **Playwright**: E2E browser testing
- **Supertest** (optional): HTTP assertion library for API tests

**Example Test**:
```typescript
// tests/unit/search.test.ts
import { describe, it, expect } from 'vitest'
import { buildSearchIndex, searchIcons } from '@/lib/utils/search-index'

describe('Icon Search', () => {
  it('should return database icons for "db" query', () => {
    const icons = [
      { id: '1', name: 'Database', keywords: ['database', 'db'], category: 'database' }
    ]
    const index = buildSearchIndex(icons)
    const results = searchIcons(index, 'db')
    expect(results).toHaveLength(1)
    expect(results[0].id).toBe('1')
  })
})
```

**References**:
- Vitest documentation
- Next.js testing guide
- Test-driven development (TDD) practices

**Alternatives Considered**:
- **Jest**: Rejected - Vitest is faster and more modern
- **Cypress**: Considered but Playwright preferred for better Next.js integration

---

## Summary of Decisions

| Area | Decision | Key Rationale |
|------|----------|---------------|
| **Framework** | Next.js 15 App Router | Unified frontend/backend, optimal server-side rendering |
| **Search** | In-memory keyword index | Sub-10ms response time, simplicity |
| **Storage** | JSON files | No database complexity, sufficient for scale |
| **Authentication** | API key (env variable) | Stateless, simple, sufficient for V1 |
| **Performance** | Multi-layered caching | Meets <10ms search, <50ms API targets |
| **Icon Integration** | Scrape + AI metadata | Automated, scalable, rich keywords |
| **Testing** | Vitest + Playwright | Fast, modern, comprehensive coverage |

---

## Open Questions & Future Considerations

### V1 Scope (Must Resolve):
- ✅ None - all decisions made for V1 implementation

### Post-V1 Enhancements (Deferred):
- **Rate limiting**: Add rate limiting middleware if abuse detected
- **Semantic search**: Evaluate vector embeddings for semantic icon search
- **Multiple icon sources**: Design abstraction for additional providers beyond Terrastruct
- **Admin UI**: Web interface for managing icons (currently script-based)
- **Icon customization**: Support for recoloring, resizing icons
- **Analytics**: Track popular search queries for optimization

---

**Phase 0 Complete**: All technical decisions resolved. Proceed to Phase 1 (Design & Contracts).
