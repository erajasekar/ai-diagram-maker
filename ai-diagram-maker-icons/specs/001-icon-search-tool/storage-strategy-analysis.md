# Storage Strategy Analysis: Single vs Multiple Files

**Date**: February 1, 2026  
**Issue**: Should we store icons from all sources in one file or separate files per source?

---

## Problem Statement

We need to import icons from multiple sources (Terrastruct, custom local icons, potentially more in the future). The question is:
- **Option A**: Single file `data/icons.json` containing all icons from all sources
- **Option B**: Multiple files `data/icons-{source}.json` (e.g., `icons-terrastruct.json`, `icons-custom.json`)

---

## Option A: Single Merged File

### Structure
```
data/
└── icons.json  (all icons from all sources)
```

### Pros

✅ **Simple search implementation**
- Single file to load at startup
- One in-memory index for all icons
- No need to merge results from multiple sources

✅ **Simple API logic**
- Load once, search once
- No complexity in service layer

✅ **Atomic updates**
- Single source of truth
- No synchronization issues between files

✅ **Easier category aggregation**
- Category counts naturally aggregated across all sources

### Cons

❌ **Import script complexity**
- Must read existing file, merge new icons, avoid duplicates
- Risk of corruption if import fails mid-way
- Need locking mechanism for concurrent imports

❌ **Source-specific operations difficult**
- Hard to refresh just Terrastruct icons without affecting custom icons
- Can't easily "rollback" a single source's import

❌ **Version control conflicts**
- Large file changes = difficult git diffs
- Multiple people importing different sources = merge conflicts

### Implementation Details

**Import Strategy**:
```typescript
// scripts/import-terrastruct.ts
async function importTerrastruct() {
  // 1. Read existing icons.json
  const existingData = await readIconsFile('data/icons.json')
  
  // 2. Remove old Terrastruct icons
  const nonTerrastruct = existingData.icons.filter(
    icon => icon.storageSource !== 'terrastruct'
  )
  
  // 3. Fetch new Terrastruct icons
  const newTerrastruct = await fetchAndGenerateMetadata()
  
  // 4. Merge and save
  const merged = {
    version: "1.0",
    generatedAt: new Date().toISOString(),
    icons: [...nonTerrastruct, ...newTerrastruct]
  }
  
  // 5. Write atomically (temp file + rename)
  await writeFileAtomic('data/icons.json', merged)
}
```

**Atomic Write Pattern**:
```typescript
async function writeFileAtomic(path: string, data: any) {
  const tempPath = `${path}.tmp`
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2))
  await fs.rename(tempPath, path)  // Atomic on most filesystems
}
```

---

## Option B: Separate Files Per Source

### Structure
```
data/
├── icons-terrastruct.json
├── icons-custom.json
└── icons-local.json
```

### Pros

✅ **Source isolation**
- Each import script only touches its own file
- No risk of corrupting other sources' data
- Easy to rollback a single source

✅ **Parallel imports**
- Multiple sources can be imported simultaneously
- No file locking needed

✅ **Better version control**
- Smaller, focused file changes
- Clearer git diffs (only affected source changes)
- Easier to review changes

✅ **Source-specific operations**
- Easy to refresh just Terrastruct icons
- Can disable a source by not loading its file
- Source-specific caching strategies

✅ **Incremental loading**
- Can lazy-load sources on demand (future optimization)
- Selective loading based on filters

### Cons

❌ **Startup complexity**
- Must load and merge multiple files at startup
- Slightly slower startup time (multiple file reads)

❌ **Search implementation complexity**
- Must merge indexes from multiple files
- Duplicate detection across files

❌ **Category aggregation**
- Must aggregate counts across all files
- Slightly more complex logic

❌ **More files to manage**
- Backup/restore involves multiple files
- Deployment must include all files

### Implementation Details

**Startup Loading**:
```typescript
// lib/services/icon-storage.ts
async function loadAllIcons(): Promise<Icon[]> {
  const sources = ['terrastruct', 'custom', 'local']
  const allIcons: Icon[] = []
  
  for (const source of sources) {
    const filePath = `data/icons-${source}.json`
    if (await fileExists(filePath)) {
      const data = await readIconsFile(filePath)
      allIcons.push(...data.icons)
    }
  }
  
  // Check for duplicate IDs across sources
  const ids = new Set<string>()
  for (const icon of allIcons) {
    if (ids.has(icon.id)) {
      throw new Error(`Duplicate icon ID: ${icon.id}`)
    }
    ids.add(icon.id)
  }
  
  return allIcons
}
```

**Import Strategy**:
```typescript
// scripts/import-terrastruct.ts
async function importTerrastruct() {
  // 1. Fetch new Terrastruct icons
  const newIcons = await fetchAndGenerateMetadata()
  
  // 2. Write to source-specific file
  const data = {
    version: "1.0",
    source: "terrastruct",
    generatedAt: new Date().toISOString(),
    icons: newIcons
  }
  
  // 3. Write atomically (no need to read other files!)
  await writeFileAtomic('data/icons-terrastruct.json', data)
}
```

**Search Index Building**:
```typescript
// lib/utils/search-index.ts
export function buildSearchIndex(icons: Icon[]): SearchIndex {
  // Same logic regardless of file structure
  // Icons are already merged from all sources
  const keywordMap = new Map<string, Set<string>>()
  
  for (const icon of icons) {
    // ... build index as before
  }
  
  return { keywordMap, iconData: new Map(icons.map(i => [i.id, i])) }
}
```

---

## Option C: Hybrid Approach (Separate + Cached Merged)

### Structure
```
data/
├── icons-terrastruct.json    (source files)
├── icons-custom.json
├── icons-local.json
└── icons-merged.json         (generated cache)
```

### Strategy

1. Import scripts write to source-specific files
2. Post-import hook generates `icons-merged.json`
3. Application loads `icons-merged.json` at startup
4. If merged file missing/stale, regenerate from sources

### Pros

✅ **Best of both worlds**
- Simple import (source isolation)
- Fast startup (single file load)
- Source-specific operations easy

✅ **Rollback capability**
- Keep source files as source of truth
- Regenerate merged file anytime

### Cons

❌ **Build step complexity**
- Need merge script/process
- Cache invalidation logic required

❌ **Disk space**
- Data duplicated (sources + merged)
- Not significant for icon metadata (~5-10MB total)

---

## Performance Comparison

### Startup Time (Loading Icons)

| Approach | File Count | Read Operations | Parse Operations | Merge Operations | Estimated Time |
|----------|------------|-----------------|------------------|------------------|----------------|
| **Single File** | 1 | 1 | 1 | 0 | ~50ms (5000 icons) |
| **Separate Files** | 3-5 | 3-5 | 3-5 | 1 | ~80ms (5000 icons) |
| **Hybrid** | 1 (merged) | 1 | 1 | 0 | ~50ms (same as single) |

**Analysis**: Negligible difference (<100ms target easily met by all approaches)

### Import Operation

| Approach | Read Required | Merge Logic | Write Operations | Concurrency Safe |
|----------|---------------|-------------|------------------|------------------|
| **Single File** | ✅ Yes (existing icons) | ✅ Yes (filter + merge) | 1 | ❌ No (needs locking) |
| **Separate Files** | ❌ No | ❌ No | 1 | ✅ Yes |
| **Hybrid** | ❌ No | ⚠️ Post-hook | 2 (source + merged) | ✅ Yes |

**Analysis**: Separate files significantly simpler for import operations

### Search Performance

All approaches identical after startup (in-memory index from merged data).

---

## Recommended Solution: **Option B (Separate Files Per Source)**

### Rationale

1. **Import simplicity wins**
   - Most important criterion for maintainability
   - Import scripts are run by admins, startup is automated
   - Parallel imports possible (future: multiple sources added simultaneously)

2. **Source isolation is valuable**
   - Easy to refresh just one source (e.g., Terrastruct updates weekly)
   - Rollback without affecting other sources
   - Clear audit trail (git history shows which source changed)

3. **Scalability**
   - Future: Add more sources without impacting existing ones
   - Future: Lazy loading of optional sources
   - Future: Source-specific caching/CDN strategies

4. **Startup cost is negligible**
   - 80ms vs 50ms doesn't matter for <2s cold start target
   - Modern async I/O makes multiple file reads fast
   - One-time cost at startup

5. **Version control benefits**
   - Smaller diffs for code reviews
   - Clearer change attribution
   - Reduced merge conflicts in team environment

### Implementation Plan

**File Structure**:
```
data/
├── icons-terrastruct.json    # ~500 Terrastruct icons
├── icons-custom.json         # Custom branded icons
└── categories.json           # Aggregated categories (generated)
```

**Loading Logic** (`lib/services/icon-storage.ts`):
```typescript
const ICON_SOURCES = ['terrastruct', 'custom'] as const

export async function loadAllIcons(): Promise<Icon[]> {
  const allIcons: Icon[] = []
  
  for (const source of ICON_SOURCES) {
    const filePath = path.join(process.cwd(), `data/icons-${source}.json`)
    
    try {
      const fileContent = await fs.readFile(filePath, 'utf-8')
      const data: IconsDataFile = JSON.parse(fileContent)
      
      // Validate schema
      const validatedIcons = data.icons.map(icon => IconSchema.parse(icon))
      allIcons.push(...validatedIcons)
      
      console.log(`✓ Loaded ${validatedIcons.length} icons from ${source}`)
    } catch (error) {
      // Optional file - log warning but continue
      if (error.code !== 'ENOENT') {
        console.warn(`Warning: Failed to load ${source} icons:`, error.message)
      }
    }
  }
  
  // Validate no duplicate IDs across sources
  const idSet = new Set<string>()
  for (const icon of allIcons) {
    if (idSet.has(icon.id)) {
      throw new Error(`Duplicate icon ID across sources: ${icon.id}`)
    }
    idSet.add(icon.id)
  }
  
  return allIcons
}
```

**Import Script Pattern** (`scripts/import-{source}.ts`):
```typescript
// scripts/import-terrastruct.ts
export async function importTerrastruct() {
  console.log('🔍 Fetching Terrastruct icons...')
  const icons = await fetchTerrastructIcons()
  
  console.log('🤖 Generating metadata with AI...')
  const enrichedIcons = await enrichWithMetadata(icons)
  
  const data: IconsDataFile = {
    version: "1.0",
    source: "terrastruct",
    generatedAt: new Date().toISOString(),
    iconCount: enrichedIcons.length,
    icons: enrichedIcons
  }
  
  // Atomic write to source-specific file
  const filePath = 'data/icons-terrastruct.json'
  await writeFileAtomic(filePath, data)
  
  console.log(`✓ Imported ${enrichedIcons.length} Terrastruct icons`)
  
  // Regenerate aggregated categories file
  await regenerateCategories()
}
```

**Category Aggregation** (run after any import):
```typescript
// scripts/utils/regenerate-categories.ts
export async function regenerateCategories() {
  const allIcons = await loadAllIcons()
  
  const categoryMap = new Map<string, number>()
  for (const icon of allIcons) {
    categoryMap.set(
      icon.category,
      (categoryMap.get(icon.category) || 0) + 1
    )
  }
  
  const categories = Array.from(categoryMap.entries()).map(([id, count]) => ({
    id,
    name: capitalizeCategory(id),
    iconCount: count
  }))
  
  await writeFileAtomic('data/categories.json', {
    version: "1.0",
    categories
  })
}
```

### Migration from Single File (if needed)

```typescript
// scripts/migrate-to-separate-files.ts
async function migrateSingleToSeparate() {
  // Read existing icons.json
  const data = await readIconsFile('data/icons.json')
  
  // Group by storage source
  const bySource = new Map<string, Icon[]>()
  for (const icon of data.icons) {
    const source = icon.storageSource
    if (!bySource.has(source)) bySource.set(source, [])
    bySource.get(source)!.push(icon)
  }
  
  // Write separate files
  for (const [source, icons] of bySource) {
    await writeFileAtomic(`data/icons-${source}.json`, {
      version: "1.0",
      source,
      generatedAt: new Date().toISOString(),
      icons
    })
  }
  
  // Backup old file
  await fs.rename('data/icons.json', 'data/icons.json.backup')
}
```

---

## Alternative Recommendation (If Startup Speed Critical): **Option C (Hybrid)**

If the 30ms difference in startup time becomes significant (unlikely), use hybrid approach:
- Import scripts write to source files
- Post-import hook runs `scripts/merge-icons.ts` to generate `icons-merged.json`
- Application loads only `icons-merged.json`

This gives us source isolation + fastest startup, at the cost of:
- Extra build step
- Slightly more disk space (negligible)
- Cache invalidation logic

**Verdict**: Start with Option B. Migrate to Option C only if performance profiling shows startup time issue.

---

## Decision: **Option B - Separate Files Per Source** ✅

**Summary**:
- ✅ Simpler import scripts (no merge logic needed)
- ✅ Source isolation (rollback, parallel imports, clear audit trail)
- ✅ Better version control (smaller diffs, fewer conflicts)
- ✅ Negligible performance cost (80ms vs 50ms for 5000 icons)
- ✅ Future-proof (easy to add new sources)

**Trade-off Accepted**:
- Slightly more complex startup loading logic (load multiple files)
- This is one-time cost and easily manageable

**Next Steps**:
1. Update data-model.md with separate file structure
2. Update quickstart.md with new file layout
3. Update research.md with storage decision
