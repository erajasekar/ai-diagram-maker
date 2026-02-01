# Data Model: Icon Search Tool

**Phase**: 1 (Design & Contracts)  
**Date**: February 1, 2026  
**Purpose**: Define entities, relationships, and validation rules

---

## Entity Diagram

```
┌─────────────────┐
│     Icon        │
├─────────────────┤
│ id: string      │ PK
│ name: string    │
│ keywords: []    │
│ category: string│ ──┐
│ storageSource   │   │
│ url: string     │   │
│ attribution     │   │
│ license: string │   │
│ importedAt: ISO │   │
└─────────────────┘   │
                      │
                      │ belongs to
                      │
                      ▼
              ┌─────────────────┐
              │    Category     │
              ├─────────────────┤
              │ id: string      │ PK
              │ name: string    │
              │ iconCount: int  │
              └─────────────────┘
```

---

## Core Entities

### 1. Icon

**Purpose**: Represents a visual graphic that can be inserted into diagrams.

**Attributes**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `id` | string | ✅ | Unique, format: `{source}-{slug}-{hash}` | Unique identifier (e.g., "terrastruct-database-a1b2c3") |
| `name` | string | ✅ | 1-100 chars, no special chars except spaces/hyphens | Human-readable display name (e.g., "Database Server") |
| `keywords` | string[] | ✅ | 1-50 keywords, each 2-30 chars | Search terms including synonyms (e.g., ["database", "db", "storage", "sql"]) |
| `category` | string | ✅ | Must exist in Category.id | Category classification (e.g., "database", "server", "cloud") |
| `storageSource` | string | ✅ | Enum: "terrastruct" \| "local" \| "custom" | Indicates where icon is stored |
| `url` | string | ✅ | Valid HTTP(S) URL or relative path | Icon file URL (CDN for Terrastruct, local path for custom) |
| `attribution` | string | ✅ | 1-200 chars | Attribution text (e.g., "Terrastruct", "Custom Branded") |
| `license` | string | ✅ | 1-50 chars | License type (e.g., "MIT", "Apache-2.0", "Proprietary") |
| `importedAt` | string | ✅ | ISO 8601 timestamp | When icon was imported (e.g., "2026-02-01T12:00:00Z") |

**Validation Rules**:
```typescript
const IconSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(100),
  keywords: z.array(z.string().min(2).max(30)).min(1).max(50),
  category: z.string().min(1),
  storageSource: z.enum(['terrastruct', 'local', 'custom']),
  url: z.string().url().or(z.string().startsWith('/')),
  attribution: z.string().min(1).max(200),
  license: z.string().min(1).max(50),
  importedAt: z.string().datetime()
})
```

**Indexes**:
- Primary: `id`
- Inverted index: `keywords[]` → `id[]` (for fast search)
- Index: `category` → `id[]` (for category filtering)
- Index: `storageSource` → `id[]` (for source filtering)

**State Transitions**: N/A (immutable after import for V1)

**Example**:
```json
{
  "id": "terrastruct-database-postgres-7f3a91",
  "name": "PostgreSQL Database",
  "keywords": ["database", "db", "postgres", "postgresql", "sql", "storage", "data"],
  "category": "database",
  "storageSource": "terrastruct",
  "url": "https://icons.terrastruct.com/dev/postgresql.svg",
  "attribution": "Terrastruct",
  "license": "MIT",
  "importedAt": "2026-02-01T10:30:00Z"
}
```

---

### 2. Category

**Purpose**: Represents a classification grouping for icons.

**Attributes**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `id` | string | ✅ | Unique, lowercase, kebab-case | Category identifier (e.g., "database", "cloud-provider") |
| `name` | string | ✅ | 1-50 chars | Human-readable display name (e.g., "Database", "Cloud Provider") |
| `iconCount` | number | ✅ | Integer ≥ 0 | Number of icons in this category |

**Validation Rules**:
```typescript
const CategorySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(50),
  iconCount: z.number().int().min(0)
})
```

**Indexes**:
- Primary: `id`

**Derivation**:
- `iconCount` is computed from Icon records (not stored redundantly, but cached for performance)

**Example**:
```json
{
  "id": "database",
  "name": "Database",
  "iconCount": 42
}
```

---

### 3. SearchRequest (Request DTO)

**Purpose**: Represents a POST request body to search for icons.

**Attributes**:

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `query` | string | ✅ | 1-200 chars | Search query string (e.g., "cloud database") |
| `category` | string | ❌ | Must exist in Category.id | Filter by category |
| `source` | string | ❌ | Enum: "terrastruct" \| "local" \| "custom" | Filter by storage source |
| `limit` | number | ❌ | Integer 1-100, default: 20 | Maximum results to return |
| `offset` | number | ❌ | Integer ≥ 0, default: 0 | Pagination offset (future) |

**Validation Rules**:
```typescript
const SearchRequestSchema = z.object({
  query: z.string().min(1).max(200),
  category: z.string().optional(),
  source: z.enum(['terrastruct', 'local', 'custom']).optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0).optional()
})
```

**Example**:
```json
{
  "query": "database server",
  "category": "database",
  "limit": 10
}
```

**Note**: Search uses POST method (not GET) to support complex search criteria and avoid URL length limitations.

---

### 4. SearchResult (Response DTO)

**Purpose**: Represents the output of an icon search.

**Attributes**:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `icons` | Icon[] | ✅ | Array of matched Icon entities |
| `total` | number | ✅ | Total number of matches (for pagination) |
| `query` | string | ✅ | Original search query |
| `took` | number | ✅ | Search execution time in milliseconds |

**Validation Rules**:
```typescript
const SearchResultSchema = z.object({
  icons: z.array(IconSchema),
  total: z.number().int().min(0),
  query: z.string(),
  took: z.number().min(0)
})
```

**Example**:
```json
{
  "icons": [
    {
      "id": "terrastruct-database-postgres-7f3a91",
      "name": "PostgreSQL Database",
      "keywords": ["database", "db", "postgres", "postgresql"],
      "category": "database",
      "storageSource": "terrastruct",
      "url": "https://icons.terrastruct.com/dev/postgresql.svg",
      "attribution": "Terrastruct",
      "license": "MIT",
      "importedAt": "2026-02-01T10:30:00Z"
    }
  ],
  "total": 1,
  "query": "postgres",
  "took": 3.2
}
```

---

### 5. ApiError (Response DTO)

**Purpose**: Standardized error response format.

**Attributes**:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `error` | string | ✅ | Error code (e.g., "UNAUTHORIZED", "NOT_FOUND") |
| `message` | string | ✅ | Human-readable error message |
| `details` | object | ❌ | Additional error context (e.g., validation errors) |

**Example**:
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

---

## Relationships

### Icon → Category (Many-to-One)

- Each Icon belongs to exactly one Category
- A Category can have zero or more Icons
- Enforced via: `Icon.category` must exist in `Category.id`
- Deletion: If a Category is removed, all Icons in that Category must be reassigned

---

## Storage Schema

**Storage Strategy**: Separate files per source (see `storage-strategy-analysis.md` for rationale)

### Files: `data/icons-{source}.json`

Each icon source has its own file:
- `data/icons-terrastruct.json` - Terrastruct icons (~500 icons)
- `data/icons-custom.json` - Custom branded icons
- `data/icons-local.json` - Locally hosted icons (if any)

```typescript
interface IconsDataFile {
  version: string           // Schema version (e.g., "1.0")
  source: string            // Source identifier (e.g., "terrastruct")
  generatedAt: string       // ISO timestamp of last generation
  iconCount: number         // Number of icons in this file
  icons: Icon[]             // Array of icons from this source
}
```

**Example** (`data/icons-terrastruct.json`):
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
      "keywords": ["database", "db"],
      "category": "database",
      "storageSource": "terrastruct",
      "url": "https://icons.terrastruct.com/database.svg",
      "attribution": "Terrastruct",
      "license": "MIT",
      "importedAt": "2026-02-01T10:00:00Z"
    }
  ]
}
```

**Loading Strategy**:
At application startup, all source files are loaded and merged:
```typescript
const sources = ['terrastruct', 'custom', 'local']
const allIcons = []

for (const source of sources) {
  const data = await loadIconsFile(`data/icons-${source}.json`)
  allIcons.push(...data.icons)
}

// Validate no duplicate IDs across sources
validateUniqueIds(allIcons)
```

**Benefits of Separate Files**:
- ✅ Import scripts only touch their own file (no merge logic)
- ✅ Easy to refresh a single source without affecting others
- ✅ Better version control (smaller diffs, clearer attribution)
- ✅ Parallel imports possible
- ✅ Source-specific rollback capability

---

### File: `data/categories.json`

```typescript
interface CategoriesDataFile {
  version: string           // Schema version (e.g., "1.0")
  categories: Category[]    // Array of all categories
}
```

**Example**:
```json
{
  "version": "1.0",
  "categories": [
    {
      "id": "database",
      "name": "Database",
      "iconCount": 42
    },
    {
      "id": "server",
      "name": "Server",
      "iconCount": 38
    }
  ]
}
```

---

## In-Memory Index Structure

### Search Index (Built at Startup)

```typescript
interface SearchIndex {
  // Keyword → Icon IDs mapping (inverted index)
  keywordMap: Map<string, Set<string>>
  
  // Category → Icon IDs mapping
  categoryMap: Map<string, Set<string>>
  
  // Storage Source → Icon IDs mapping
  sourceMap: Map<string, Set<string>>
  
  // Icon ID → Full Icon metadata
  iconData: Map<string, Icon>
  
  // Metadata
  totalIcons: number
  lastBuiltAt: Date
}
```

**Index Building Algorithm**:
1. Load `data/icons.json`
2. For each icon:
   - Tokenize `name` and `keywords[]`
   - For each token, add icon ID to `keywordMap[token]`
   - Add icon ID to `categoryMap[icon.category]`
   - Add icon ID to `sourceMap[icon.storageSource]`
   - Store full icon in `iconData[icon.id]`
3. Normalize all keywords to lowercase
4. Record `lastBuiltAt` timestamp

**Memory Estimate**:
- 500 icons × ~2KB metadata = ~1MB
- Keyword map: ~5,000 keywords × 50 bytes = ~250KB
- Total: ~1.5-2MB for 500 icons

---

## Validation Summary

### Required Validations

| Entity | Validation Type | Rules |
|--------|----------------|-------|
| **Icon** | Schema | Zod schema enforcement on import |
| **Icon** | Business | `category` must exist in `categories.json` |
| **Icon** | Business | `id` must be globally unique |
| **Icon** | Business | `url` must be accessible (optional health check) |
| **SearchQuery** | Schema | Zod schema enforcement on API request |
| **SearchQuery** | Business | `category` filter must exist if provided |
| **Category** | Schema | Zod schema enforcement |
| **Category** | Business | `id` must be globally unique |

---

## Migration Strategy (Future)

When schema changes are needed:

1. **Version field**: Increment `version` in data files
2. **Backward compatibility**: Read handler supports multiple versions
3. **Migration script**: Provide script to transform old format to new format
4. **Validation**: Validate data integrity after migration

**Example Migration**:
```typescript
// scripts/migrate-data.ts
function migrateV1ToV2(data: IconsDataFileV1): IconsDataFileV2 {
  return {
    version: "2.0",
    generatedAt: new Date().toISOString(),
    icons: data.icons.map(icon => ({
      ...icon,
      // Add new field with default value
      newField: "default"
    }))
  }
}
```

---

**Phase 1 (Data Model) Complete**: All entities defined with validation rules and relationships.
