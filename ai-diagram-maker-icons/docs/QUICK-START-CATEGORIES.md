# Quick Start: Category & Subcategory

## What Changed?

Icons now have **two categorization fields** instead of one:

```typescript
{
  "id": "terrastruct-amazon-athena-xyz",
  "name": "Amazon Athena",
  "category": "aws",              // ← Direct from URL path
  "subcategory": "aws-analytics",  // ← category + second path segment
  "keywords": ["database", "analytics", "athena"],
  // ... other fields
}
```

## Key Benefits

✅ **Zero Manual Mapping**: Categories extracted automatically from URLs  
✅ **Natural Organization**: `aws`, `azure`, `gcp`, `dev`, `tech`, etc.  
✅ **Granular Filtering**: Filter by broad category or specific subcategory  
✅ **Future-Proof**: New icon sources work automatically  

## Quick Examples

### URL Extraction

| Icon URL | Category | Subcategory |
|----------|----------|-------------|
| `icons.terrastruct.com/aws/Analytics/Amazon-Athena.svg` | `aws` | `aws-analytics` |
| `icons.terrastruct.com/dev/docker.svg` | `dev` | `dev` |
| `icons.terrastruct.com/azure/Compute Service Color/VM.svg` | `azure` | `azure-compute-service-color` |

### API Usage

```bash
# Filter by AWS only
curl "http://localhost:3000/api/icons/search?q=database&category=aws"

# Filter by AWS Analytics specifically
curl "http://localhost:3000/api/icons/search?q=database&subcategory=aws-analytics"

# Get all categories with subcategories
curl "http://localhost:3000/api/categories"
```

## Re-import Icons

```bash
# Re-import Terrastruct icons with new schema
npm run import:terrastruct

# Icons will automatically have category/subcategory populated
# No manual mapping required!
```

## Implementation Files

### Core Logic
- **`lib/utils/category-extractor.ts`** - Extraction logic (zero manual mapping)
- **`lib/types/icon.ts`** - Updated schema with subcategory field
- **`lib/types/api.ts`** - API types with subcategory filter

### Updated Services
- **`lib/utils/search-index.ts`** - Added subcategory indexing
- **`lib/services/icon-search.ts`** - Added subcategory filtering
- **`scripts/import-terrastruct.ts`** - Uses automatic extraction

## Expected Category Structure

From the 1,532 Terrastruct icons:

```
Top-level categories:
├── aws (with ~20 subcategories like aws-analytics, aws-compute, etc.)
├── azure (with ~15 subcategories like azure-ai-ml, azure-databases, etc.)
├── gcp (with subcategories like gcp-compute, gcp-storage, etc.)
├── dev (mostly flat: dev)
├── tech (mostly flat: tech)
├── infra (mostly flat: infra)
├── arrows (mostly flat: arrows)
├── essentials (mostly flat: essentials)
├── emotions (mostly flat: emotions)
├── icons (mostly flat: icons)
├── images (mostly flat: images)
└── social (mostly flat: social)
```

## Why This Design?

### Instead of Generic Categories

❌ **Generic approach**: `category: "cloud-provider"`  
✅ **Our approach**: `category: "aws"`, `subcategory: "aws-analytics"`

### Instead of Manual Mapping

❌ **Manual approach**: Maintain category mapping tables  
✅ **Our approach**: Extract directly from URL structure

### Instead of Enums

❌ **Enum approach**: Update schema for every new icon source  
✅ **Our approach**: Free-form strings with validation

## Next Steps

1. **Re-import icons** to populate new fields
2. **Test API filters** with category and subcategory
3. **Update AI Diagram Maker** to use granular filtering
4. **Add more icon sources** (they'll work automatically!)

For detailed implementation docs, see:
- `docs/category-extraction-examples.md` - Real-world examples
- `docs/category-subcategory-implementation.md` - Full implementation details
