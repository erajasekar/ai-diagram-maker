# Fuzzy Search Implementation with Fuse.js

**Document Version:** 1.0  
**Date:** February 2, 2026  
**Status:** Design Proposal

## Executive Summary

This document outlines the implementation of fuzzy search functionality using Fuse.js to replace the current token-based exact matching system. The goal is to provide typo-tolerant, multi-field search across icon names, keywords, and subcategories without requiring users to specify subcategory filters explicitly.

---

## 1. Current State Analysis

### 1.1 Current Implementation

The existing search system (`lib/services/icon-search.ts`) uses:

- **Token-based exact matching**: Query is split into tokens, each token must match exactly
- **Inverted index**: Map of keywords → icon IDs for O(1) lookups
- **AND logic**: All query tokens must match (intersection)
- **Partial matching**: Only during ranking phase (substring matches)
- **No typo tolerance**: "databse" won't match "database"

**Indexed Fields:**
- Icon name (tokenized)
- Keywords array
- ❌ **Subcategory NOT indexed** (not searchable at all)

### 1.2 Limitations

1. **No fuzzy matching**: Typos and variations not handled
2. **Subcategory not searchable**: Subcategory field is NOT indexed at all (neither for search nor filter)
3. **Strict token matching**: "aws lambda" requires both tokens to match exactly
4. **Poor UX for discovery**: Users must know exact terminology
5. **Missing search field**: Subcategory contains valuable search terms (e.g., "compute", "storage") that aren't findable

### 1.3 Performance Characteristics

- **Search speed**: ~1-5ms for 1500+ icons
- **Memory**: ~2-4MB for search index
- **Initialization**: ~50-100ms to build index

---

## 2. Goals & Requirements

### 2.1 Functional Requirements

1. **Typo tolerance**: "aws lamda" should match "AWS Lambda"
2. **Multi-field search**: Search across name, keywords, AND subcategory simultaneously
3. **Weighted relevance**: Name matches > keyword matches > subcategory matches
4. **Maintain performance**: Search should complete in < 50ms for 1500 icons
5. **Backward compatibility**: Existing API contract remains compatible (subcategory filter removed)
6. **Optional filters**: Category and source filters still work
7. **Subcategory searchable only**: Subcategory used for fuzzy matching, NOT as a filter parameter

### 2.2 Non-Functional Requirements

- **Memory overhead**: Keep total memory < 10MB
- **Bundle size**: Add minimal client-side weight (Fuse.js is ~12KB gzipped)
- **Initialization time**: < 200ms for index building
- **Search latency**: < 50ms p99 for typical queries

---

## 3. Fuse.js Overview

### 3.1 Why Fuse.js?

- ✅ **Lightweight**: 12KB gzipped, zero dependencies
- ✅ **Fuzzy matching**: Levenshtein distance-based scoring
- ✅ **Multi-field search**: Built-in support for searching multiple fields
- ✅ **Configurable**: Fine-tune thresholds, weights, and behavior
- ✅ **Battle-tested**: Used by VS Code, Webpack docs, many production apps
- ✅ **TypeScript support**: First-class TypeScript definitions

### 3.2 Key Concepts

- **Threshold**: Controls fuzziness (0.0 = exact, 1.0 = match anything)
- **Keys**: Fields to search with optional weights
- **Distance**: Number of characters different (lower = better match)
- **Score**: 0.0 (perfect) to 1.0 (no match)

---

## 4. Proposed Architecture

### 4.1 High-Level Design

```
┌─────────────────────────────────────────────────────────────┐
│                    IconSearchService                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────┐         ┌──────────────────┐         │
│  │   Fuse.js       │         │  Filter Maps     │         │
│  │   Instance      │         │  (category,      │         │
│  │                 │         │   subcategory,   │         │
│  │  • Search all   │         │   source)        │         │
│  │    icons        │         │                  │         │
│  │  • Fuzzy match  │         │  • Fast O(1)     │         │
│  │  • Multi-field  │         │    filtering     │         │
│  └─────────────────┘         └──────────────────┘         │
│         │                            │                      │
│         ▼                            ▼                      │
│  ┌──────────────────────────────────────────────┐         │
│  │         Combined Results + Ranking            │         │
│  └──────────────────────────────────────────────┘         │
│                        │                                    │
└────────────────────────┼────────────────────────────────────┘
                         ▼
                  Paginated Response
```

### 4.2 Search Flow

```
1. User Query: "aws lambda"
           ↓
2. Apply Filters (category, subcategory, source)
   → Get filtered icon subset
           ↓
3. Fuse.js Fuzzy Search
   → Search name (weight: 3)
   → Search keywords (weight: 2)
   → Search subcategory (weight: 1)
           ↓
4. Sort by Fuse.js Score (ascending, 0.0 = best)
           ↓
5. Apply Pagination (offset, limit)
           ↓
6. Return Results
```

### 4.3 Component Changes

| Component | Change Type | Description |
|-----------|-------------|-------------|
| `lib/services/icon-search.ts` | **Major refactor** | Replace inverted index with Fuse.js |
| `lib/utils/search-index.ts` | **Modify** | Keep filter maps, remove keyword map |
| `lib/types/api.ts` | **No change** | API contract remains unchanged |
| `package.json` | **Add dependency** | Add `fuse.js` |

---

## 5. Implementation Details

### 5.1 Fuse.js Configuration

```typescript
const fuseOptions: Fuse.IFuseOptions<Icon> = {
  // Threshold: 0.0 (exact) to 1.0 (match anything)
  // Recommended: 0.3-0.4 for good balance
  threshold: 0.4,
  
  // Location: where in string match was found (lower = better)
  location: 0,
  
  // Distance: how far from location to search
  distance: 100,
  
  // Min match char length
  minMatchCharLength: 2,
  
  // Include score in results
  includeScore: true,
  
  // Include matched indices (for highlighting)
  includeMatches: false,
  
  // Search keys with weights
  keys: [
    {
      name: 'name',
      weight: 3.0,  // Highest priority
    },
    {
      name: 'keywords',
      weight: 2.0,  // Medium priority
    },
    {
      name: 'subcategory',
      weight: 1.0,  // Lower priority (but still searchable)
    },
  ],
  
  // Use extended search for advanced queries (optional)
  useExtendedSearch: false,
  
  // Tokenization
  ignoreLocation: false,
  
  // Field length norm
  fieldNormWeight: 1.0,
};
```

### 5.2 Service Refactor

#### Current Structure
```typescript
class IconSearchService {
  private searchIndex: SearchIndex | null = null;
  
  async search(request: SearchRequest): Promise<SearchResult> {
    // Token-based exact matching
    // Inverted index lookup
    // Custom ranking
  }
}
```

#### New Structure
```typescript
import Fuse from 'fuse.js';

class IconSearchService {
  private fuse: Fuse<Icon> | null = null;
  private filterMaps: FilterMaps | null = null;
  
  async initialize(): Promise<void> {
    const icons = await iconStorage.getAllIcons();
    
    // Initialize Fuse.js
    this.fuse = new Fuse(icons, FUSE_OPTIONS);
    
    // Build filter maps (category, subcategory, source)
    this.filterMaps = buildFilterMaps(icons);
  }
  
  async search(request: SearchRequest): Promise<SearchResult> {
    // 1. Get icons to search (apply filters first if present)
    let iconsToSearch = await this.getFilteredIcons(request);
    
    // 2. Perform fuzzy search with Fuse.js
    const results = this.fuse.search(request.query, {
      limit: request.limit + request.offset, // Get enough for pagination
    });
    
    // 3. Extract icons from results
    const icons = results
      .slice(request.offset, request.offset + request.limit)
      .map(result => result.item);
    
    // 4. Return formatted response
    return {
      icons,
      total: results.length,
      query: request.query,
      took: elapsedTime,
    };
  }
  
  private async getFilteredIcons(request: SearchRequest): Promise<Icon[]> {
    // Pre-filter by category and source if specified
    // Subcategory is NOT filtered - only used for fuzzy search
    // This narrows down the search space
  }
}
```

### 5.3 Filter Maps Structure

Keep efficient O(1) filtering for category/subcategory/source:

```typescript
interface FilterMaps {
  categoryMap: Map<string, Set<string>>;      // category → icon IDs
  sourceMap: Map<string, Set<string>>;        // source → icon IDs
  iconData: Map<string, Icon>;                // icon ID → Icon
  
  // Note: subcategoryMap removed - subcategory is only used for fuzzy search
}

function buildFilterMaps(icons: Icon[]): FilterMaps {
  // Build maps for efficient filtering
  // This allows pre-filtering before Fuse.js search
  // Subcategory is NOT included here - it's only searchable via Fuse.js
}
```

### 5.4 Search Optimization Strategy

**Option A: Filter First (Recommended)**
```typescript
// 1. Apply filters → narrow down to subset
// 2. Create temporary Fuse instance with subset
// 3. Search the subset
```

**Option B: Search All, Filter After**
```typescript
// 1. Search all icons with Fuse.js
// 2. Filter results by category/subcategory/source
// 3. May be slower for large datasets
```

**Recommendation**: Use **Option A** when filters are present, **Option B** when no filters (search everything).

---

## 6. API Contract Changes

**BREAKING CHANGE**: The `subcategory` filter parameter is removed from the API.

### Updated Request Schema
```typescript
POST /api/icons/search

{
  "query": "aws lambda",
  "category": "aws",          // Optional filter
  "source": "terrastruct",    // Optional filter
  "limit": 20,
  "offset": 0
}
```

**Removed**: `subcategory` filter parameter

**Rationale**: Subcategory is now exclusively used for fuzzy search matching. Users can search for subcategories naturally in the query (e.g., "compute", "storage") without specifying it as a separate filter.

### Response Schema
```typescript
{
  "icons": [...],      // Array of Icon objects
  "total": 42,         // Total matches
  "query": "aws lambda",
  "took": 12.34        // Milliseconds
}
```

**Key Points**: 
- Subcategory is searchable via the query field (fuzzy matched)
- Users can search "compute" and it will match icons in compute subcategories
- No explicit subcategory filter needed

---

## 7. Implementation Steps

### Phase 1: Setup (1 hour)

1. **Install Fuse.js**
   ```bash
   npm install fuse.js
   npm install --save-dev @types/fuse.js  # If needed
   ```

2. **Create Fuse.js configuration file**
   - Location: `lib/config/fuse-config.ts`
   - Export `FUSE_OPTIONS` constant

3. **Create filter maps utility**
   - Location: `lib/utils/filter-maps.ts`
   - Extract filter map building logic

### Phase 2: Refactor Search Service (3-4 hours)

1. **Backup current implementation**
   - Copy `icon-search.ts` to `icon-search.backup.ts`

2. **Refactor `IconSearchService` class**
   - Replace `SearchIndex` with `Fuse<Icon>` + `FilterMaps`
   - Update `initialize()` method
   - Rewrite `search()` method
   - Remove `rankResults()` method (Fuse handles ranking)
   - Remove subcategory filtering logic

3. **Update `search-index.ts`**
   - Remove keyword inverted index logic
   - Remove subcategoryMap (not needed for filtering anymore)
   - Keep categoryMap and sourceMap for filtering
   - Rename to `filter-maps.ts` (optional)

### Phase 3: Testing (2-3 hours)

1. **Unit tests**
   - Test fuzzy matching ("databse" → "database")
   - Test multi-field search (name, keywords, subcategory)
   - Test weighted scoring
   - Test filtering (category, subcategory, source)
   - Test pagination

2. **Integration tests**
   - Test API endpoint `/api/icons/search`
   - Verify response format unchanged
   - Test performance benchmarks

3. **Manual testing**
   - Test common queries
   - Test typos and variations
   - Test edge cases (empty query, special characters)

### Phase 4: Performance Validation (1 hour)

1. **Benchmark search performance**
   - Measure p50, p95, p99 latency
   - Compare to current implementation
   - Verify < 50ms target

2. **Memory profiling**
   - Measure total memory usage
   - Verify < 10MB target

3. **Load testing**
   - Test concurrent searches
   - Verify no memory leaks

### Phase 5: Documentation & Deployment (1 hour)

1. **Update documentation**
   - Update `docs/api.md` with fuzzy search details
   - Add examples of fuzzy matching

2. **Update README**
   - Document Fuse.js integration
   - Add search behavior notes

3. **Deploy & monitor**
   - Deploy to staging
   - Monitor performance metrics
   - Gradual rollout to production

---

## 8. Testing Scenarios

### 8.1 Fuzzy Matching Tests

| Query | Expected Matches | Reason |
|-------|-----------------|--------|
| `"aws lamda"` | AWS Lambda | Typo tolerance |
| `"databse"` | Database icons | Typo tolerance |
| `"postgre"` | PostgreSQL | Partial match |
| `"s3 storage"` | AWS S3 icons | Multi-word |
| `"compute"` | Icons in compute subcategory | Subcategory search |

### 8.2 Multi-Field Search Tests

| Query | Should Match | Field |
|-------|-------------|-------|
| `"lambda"` | AWS Lambda | name |
| `"serverless"` | AWS Lambda | keywords |
| `"compute"` | EC2, Lambda, etc. | subcategory |

### 8.3 Filtering Tests

```javascript
// Test 1: Category filter
{ query: "lambda", category: "aws" }
// Should only return AWS icons

// Test 2: Subcategory search (no filter, just query)
{ query: "storage" }
// Should find icons in storage subcategories via fuzzy match

// Test 3: Combined filters
{ query: "icon", category: "aws", source: "terrastruct" }
// Should return AWS icons from Terrastruct only
```

### 8.4 Edge Cases

- Empty query: `""` → Should return error or all icons?
- Special characters: `"aws@#$"` → Should normalize
- Very long query: 200 character limit
- Unicode: `"データベース"` → Should handle gracefully

---

## 9. Performance Benchmarks

### 9.1 Target Metrics

| Metric | Current | Target | Acceptable |
|--------|---------|--------|-----------|
| Search latency (p50) | ~2ms | < 20ms | < 50ms |
| Search latency (p99) | ~5ms | < 50ms | < 100ms |
| Memory usage | ~3MB | < 8MB | < 10MB |
| Initialization time | ~80ms | < 150ms | < 200ms |

### 9.2 Load Test Scenarios

1. **Sequential searches**: 100 queries back-to-back
2. **Concurrent searches**: 10 simultaneous queries
3. **Cold start**: First search after initialization
4. **Memory leak test**: 1000 searches, measure memory growth

---

## 10. Configuration Tuning

### 10.1 Threshold Tuning

Start with `threshold: 0.4` and adjust based on results:

- **0.2-0.3**: Strict matching, fewer false positives
- **0.4-0.5**: Balanced (recommended)
- **0.6-0.7**: Very fuzzy, more false positives

### 10.2 Weight Tuning

Current recommendation:
- Name: `3.0` (highest priority)
- Keywords: `2.0` (medium priority)
- Subcategory: `1.0` (lower priority)

Adjust based on user feedback and analytics.

### 10.3 Field-Specific Tuning

Consider these advanced options if needed:

```typescript
keys: [
  {
    name: 'name',
    weight: 3.0,
    // Exact matches in name get huge boost
  },
  {
    name: 'keywords',
    weight: 2.0,
    // Array field: searches each keyword
  },
  {
    name: 'subcategory',
    weight: 1.0,
    // Lower priority but still findable
  },
]
```

---

## 11. Rollback Plan

### 11.1 Risk Mitigation

1. **Keep old implementation**: Don't delete `icon-search.backup.ts`
2. **Feature flag**: Use environment variable to toggle between implementations
3. **A/B testing**: Run both in parallel, compare results

### 11.2 Rollback Procedure

If issues arise:

1. **Revert git commit**
   ```bash
   git revert <commit-hash>
   ```

2. **Environment variable toggle**
   ```typescript
   const USE_FUZZY_SEARCH = process.env.USE_FUZZY_SEARCH === 'true';
   
   if (USE_FUZZY_SEARCH) {
     return new FuseSearchService();
   } else {
     return new LegacySearchService();
   }
   ```

3. **Hot fix**: Copy `icon-search.backup.ts` → `icon-search.ts`

---

## 12. Future Enhancements

### 12.1 Short-term (Next Sprint)

1. **Search analytics**: Log popular queries
2. **Synonym support**: Map "db" → "database"
3. **Query suggestions**: "Did you mean...?"

### 12.2 Medium-term (Next Quarter)

1. **Personalization**: Learn from user click patterns
2. **Search highlighting**: Show matched portions
3. **Advanced filters**: Date ranges, license types

### 12.3 Long-term (Future)

1. **Semantic search**: Vector embeddings with AI
2. **Image similarity**: Find visually similar icons
3. **Multi-language**: Support non-English queries

---

## 13. Success Criteria

### 13.1 Launch Criteria

- [ ] All unit tests passing
- [ ] Integration tests passing
- [ ] Performance benchmarks met
- [ ] No increase in error rate
- [ ] Documentation updated

### 13.2 Post-Launch Metrics

Track for 2 weeks:
- Search latency (p50, p95, p99)
- Search success rate (% with results)
- Average results per query
- User engagement (clicks on results)
- Error rate

### 13.3 Success Indicators

- ✅ 95%+ searches return results
- ✅ p99 latency < 50ms
- ✅ No user complaints about relevance
- ✅ Increased click-through rate on results

---

## 14. Resources

### 14.1 Documentation

- [Fuse.js Official Docs](https://fusejs.io/)
- [Fuse.js Examples](https://fusejs.io/examples.html)
- [Fuse.js API Reference](https://fusejs.io/api/options.html)

### 14.2 Code Examples

- [Fuse.js GitHub](https://github.com/krisk/fuse)
- [Next.js + Fuse.js Example](https://github.com/vercel/next.js/tree/canary/examples/with-fuse)

### 14.3 Alternative Libraries (Evaluated)

- **FlexSearch**: Faster but less fuzzy matching
- **Lunr.js**: Full-text search, heavier weight
- **MiniSearch**: Good alternative, smaller than Fuse
- **js-search**: Simpler, no fuzzy matching

**Decision**: Fuse.js chosen for best balance of features, size, and fuzzy matching.

---

## 15. Questions & Answers

**Q: Will this break the existing API?**  
A: No, the API contract remains unchanged. Only the search algorithm changes.

**Q: What if Fuse.js is slower than current implementation?**  
A: Pre-filtering and proper configuration should keep performance acceptable. We have rollback options.

**Q: Can users still filter by subcategory explicitly?**  
A: No, subcategory filtering has been removed. Users search for subcategories naturally via the query field (e.g., "compute", "storage") and Fuse.js will fuzzy match against the subcategory field.

**Q: What about client-side search?**  
A: This design is for server-side. Client-side could use the same approach if needed.

**Q: How do we handle 10K+ icons in the future?**  
A: Fuse.js scales well. If needed, we can implement caching or pagination at the search level.

---

## 16. Sign-off

| Role | Name | Date | Approval |
|------|------|------|----------|
| Author | [Your Name] | 2026-02-02 | ✅ |
| Tech Lead | [TBD] | [TBD] | ⏳ |
| Product Owner | [TBD] | [TBD] | ⏳ |

---

## Appendix A: Code Snippets

### A.1 Minimal Fuse.js Example

```typescript
import Fuse from 'fuse.js';

const icons = [
  { name: 'AWS Lambda', keywords: ['serverless', 'compute'], subcategory: 'aws-compute' },
  { name: 'AWS S3', keywords: ['storage', 'bucket'], subcategory: 'aws-storage' },
];

const fuse = new Fuse(icons, {
  threshold: 0.4,
  keys: ['name', 'keywords', 'subcategory'],
});

const results = fuse.search('lamda');
console.log(results);
// [{ item: { name: 'AWS Lambda', ... }, score: 0.15 }]
```

### A.2 Filter-then-Search Pattern

```typescript
async search(request: SearchRequest): Promise<SearchResult> {
  // Step 1: Pre-filter if filters present (category, source only)
  let iconsToSearch = this.getAllIcons();
  
  if (request.category) {
    const categoryIconIds = this.filterMaps.categoryMap.get(request.category);
    iconsToSearch = iconsToSearch.filter(icon => categoryIconIds?.has(icon.id));
  }
  
  if (request.source) {
    const sourceIconIds = this.filterMaps.sourceMap.get(request.source);
    iconsToSearch = iconsToSearch.filter(icon => sourceIconIds?.has(icon.id));
  }
  
  // Note: No subcategory filtering - it's only used for fuzzy search
  
  // Step 2: Create Fuse instance with filtered subset
  const fuse = new Fuse(iconsToSearch, FUSE_OPTIONS);
  
  // Step 3: Search (subcategory is fuzzy matched automatically)
  const results = fuse.search(request.query);
  
  // Step 4: Paginate and return
  return formatResults(results, request);
}
```

### A.3 Environment Variable Toggle

```typescript
// lib/services/icon-search.ts
const USE_FUZZY_SEARCH = process.env.NEXT_PUBLIC_USE_FUZZY_SEARCH === 'true';

export const iconSearch = USE_FUZZY_SEARCH
  ? new FuseIconSearchService()
  : new LegacyIconSearchService();
```

---

## Appendix B: Estimated Effort

| Phase | Tasks | Estimated Time |
|-------|-------|---------------|
| Phase 1: Setup | Install dependencies, config | 1 hour |
| Phase 2: Implementation | Refactor search service | 3-4 hours |
| Phase 3: Testing | Unit + integration tests | 2-3 hours |
| Phase 4: Performance | Benchmarking, optimization | 1 hour |
| Phase 5: Deployment | Docs, deploy, monitor | 1 hour |
| **Total** | | **8-10 hours** |

**Confidence Level**: High (Fuse.js is well-documented and straightforward to integrate)

---

**End of Document**
