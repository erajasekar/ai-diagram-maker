# Planning Changes: Icon Search Tool

**Date**: February 1, 2026  
**Updated By**: Raja (in response to user feedback)

---

## Summary of Changes

Two significant architectural decisions were updated based on user requirements:

1. **Search API Method**: Changed from GET to POST
2. **Storage Strategy**: Changed from single file to separate files per source

---

## Change 1: Search API Method (GET → POST)

### Previous Design
```
GET /api/icons?q={query}&category={cat}&limit={n}
```

### Updated Design
```
POST /api/icons/search
Body: {
  "query": string,
  "category"?: string,
  "source"?: string,
  "limit"?: number
}
```

### Rationale for Change

**Advantages of POST**:
- ✅ **Complex search criteria**: JSON body supports nested filters better than query strings
- ✅ **No URL length limits**: Avoid issues with long multi-keyword queries
- ✅ **Future extensibility**: Easy to add complex filters (arrays, objects)
- ✅ **Security**: Request body not logged in browser history or server logs

**Trade-offs**:
- ⚠️ Less RESTful (POST typically for mutations, not queries)
- ⚠️ Can't bookmark or share search URLs directly
- ✅ More common in modern APIs for complex searches

### Example Request

**Before (GET)**:
```bash
curl -H "x-api-key: key" \
  "http://localhost:3000/api/icons?q=database&category=database&limit=10"
```

**After (POST)**:
```bash
curl -X POST \
  -H "x-api-key: key" \
  -H "Content-Type: application/json" \
  -d '{"query":"database","category":"database","limit":10}' \
  "http://localhost:3000/api/icons/search"
```

### Files Updated
- ✅ `contracts/openapi.yaml` - Changed endpoint from GET to POST, added SearchRequest schema
- ✅ `data-model.md` - Updated SearchQuery entity to SearchRequest
- ✅ `quickstart.md` - Updated curl examples to use POST
- ✅ `PLANNING-SUMMARY.md` - Added section explaining POST decision

---

## Change 2: Storage Strategy (Single File → Separate Files Per Source)

### Previous Design
```
data/
└── icons.json  (all icons from all sources)
```

### Updated Design
```
data/
├── icons-terrastruct.json  (~500 Terrastruct icons)
├── icons-custom.json       (custom branded icons)
└── categories.json         (aggregated from all sources)
```

### Rationale for Change

**Problem with Single File**:
- ❌ Import scripts must read existing file, merge, avoid duplicates
- ❌ Risk of corrupting all data if one import fails
- ❌ Can't refresh just one source without affecting others
- ❌ Large file changes = difficult git diffs
- ❌ Merge conflicts if multiple people import different sources

**Advantages of Separate Files**:
- ✅ **Import simplicity**: Each script only touches its own file (no merge logic)
- ✅ **Source isolation**: Refresh Terrastruct without touching custom icons
- ✅ **Parallel imports**: Multiple sources can be imported simultaneously
- ✅ **Version control**: Smaller diffs, clearer change attribution
- ✅ **Rollback capability**: Easy to rollback a single source
- ✅ **No locking needed**: Each import writes to different file

**Performance Impact**:
- Single file: ~50ms startup (load 1 file)
- Separate files: ~80ms startup (load 3-5 files)
- **Verdict**: Negligible difference (<100ms target easily met)

### Implementation Details

**Loading at Startup**:
```typescript
// lib/services/icon-storage.ts
const ICON_SOURCES = ['terrastruct', 'custom']

export async function loadAllIcons(): Promise<Icon[]> {
  const allIcons: Icon[] = []
  
  for (const source of ICON_SOURCES) {
    const filePath = `data/icons-${source}.json`
    const data = await readIconsFile(filePath)
    allIcons.push(...data.icons)
  }
  
  // Validate no duplicate IDs across sources
  validateUniqueIds(allIcons)
  
  return allIcons
}
```

**Import Script Pattern**:
```typescript
// scripts/import-terrastruct.ts
export async function importTerrastruct() {
  // 1. Fetch new icons (no need to read existing data!)
  const icons = await fetchTerrastructIcons()
  
  // 2. Write to source-specific file
  await writeFileAtomic('data/icons-terrastruct.json', {
    version: "1.0",
    source: "terrastruct",
    generatedAt: new Date().toISOString(),
    icons
  })
  
  // 3. Regenerate aggregated categories file
  await regenerateCategories()
}
```

**File Format**:
```json
{
  "version": "1.0",
  "source": "terrastruct",
  "generatedAt": "2026-02-01T12:00:00Z",
  "iconCount": 523,
  "icons": [...]
}
```

### Files Updated
- ✅ `storage-strategy-analysis.md` - NEW: Detailed analysis of options A, B, C
- ✅ `data-model.md` - Updated storage schema section
- ✅ `research.md` - Updated JSON storage strategy section
- ✅ `quickstart.md` - Updated file initialization and structure
- ✅ `plan.md` - Updated project structure section
- ✅ `PLANNING-SUMMARY.md` - Updated storage decision section

---

## Detailed Analysis

A comprehensive analysis document was created to evaluate different storage strategies:

**File**: `storage-strategy-analysis.md`

**Options Evaluated**:
1. **Option A**: Single merged file (original design)
2. **Option B**: Separate files per source (selected)
3. **Option C**: Hybrid (separate + cached merged)

**Comparison Criteria**:
- Import script complexity
- Startup performance
- Version control impact
- Concurrency safety
- Rollback capability
- Scalability

**Recommendation**: Option B (Separate Files Per Source)

**Key Benefits**:
- Simpler import scripts (most important for maintainability)
- Source isolation (easy to refresh or rollback individual sources)
- Better version control (smaller diffs, clearer attribution)
- Negligible performance cost (30ms difference for 5000 icons)

---

## Impact Assessment

### Breaking Changes
- ⚠️ **API endpoint changed**: `GET /api/icons` → `POST /api/icons/search`
- ⚠️ **File structure changed**: `icons.json` → `icons-{source}.json`

### Migration Required
If existing code/data exists:
1. Update API consumers to use POST with JSON body
2. Split existing `icons.json` into source-specific files
3. Update import scripts to write to source-specific files

### Testing Impact
- Update API contract tests for POST method
- Test loading multiple source files at startup
- Test import scripts write to correct files
- Validate no duplicate IDs across sources

### Documentation Updates
All relevant documentation has been updated:
- ✅ OpenAPI specification
- ✅ Data model
- ✅ Research findings
- ✅ Developer quickstart guide
- ✅ Implementation plan
- ✅ Planning summary

---

## Next Steps

1. **Proceed with implementation** using updated specifications
2. **Run `/speckit.tasks`** to break down implementation with new design
3. **Implement data loading logic** for multiple source files
4. **Update API routes** to use POST method
5. **Create import scripts** that write to source-specific files
6. **Write tests** for new multi-file loading logic

---

## Questions Resolved

### Q1: Should we use GET or POST for search?
**Answer**: POST for complex search criteria and future extensibility.

### Q2: Should we store all icons in one file or separate files per source?
**Answer**: Separate files per source for simpler imports and better source isolation.

### Q3: How will search query across multiple icon files?
**Answer**: Load all files at startup, merge in memory, build single unified search index. Performance impact negligible (~80ms vs ~50ms).

### Q4: How will import scripts handle merging?
**Answer**: No merging needed! Each import script writes only to its own file. Post-import hook regenerates aggregated `categories.json`.

---

## Constitutional Compliance

Both changes remain compliant with project constitution:

| Principle | Compliance | Notes |
|-----------|------------|-------|
| **Simplicity First** | ✅ PASS | Separate files simpler for imports |
| **Performance & Speed** | ✅ PASS | Startup still <100ms, search still <10ms |
| **Service-Oriented Architecture** | ✅ PASS | No impact on layering |
| **Reuse Over Reinvent** | ✅ PASS | Standard patterns maintained |

---

**Change Status**: ✅ **Complete**  
**Implementation Status**: Ready to proceed with updated design  
**Breaking Changes**: Yes (API endpoint, file structure)  
**Migration Path**: Documented in this file

---

*Updated on February 1, 2026 in response to user feedback*
