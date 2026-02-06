# URL Structure Change - Simplified Icon Paths

## Summary

The icon URL structure has been **simplified** to remove subcategories from the path.

## Changes

### Old Structure (❌ Deprecated)
```
https://icons.aidiagrammaker.com/icons/{category}/{subcategory}/{filename}.svg
```

**Example:**
```
https://icons.aidiagrammaker.com/icons/tech/database/postgresql.svg
```

### New Structure (✅ Current)
```
https://icons.aidiagrammaker.com/icons/{category}/{filename}.svg
```

**Example:**
```
https://icons.aidiagrammaker.com/icons/tech/postgresql.svg
```

## What This Means

### 1. File Storage
Icons are now stored **directly in category folders**:

```bash
# Old structure
public/icons/tech/database/postgresql.svg
public/icons/aws/compute/ec2-instance.svg

# New structure
public/icons/tech/postgresql.svg
public/icons/aws/ec2-instance.svg
```

### 2. Metadata
The `subcategory` field **still exists** in icon metadata for filtering and search:

```json
{
  "id": "custom-postgresql-db-a1b2c3",
  "name": "PostgreSQL Database",
  "category": "tech",
  "subcategory": "database",  // ← Still here for filtering
  "url": "/icons/tech/postgresql.svg"  // ← But not in URL
}
```

### 3. API Filtering
You can still filter by subcategory via API query parameters:

```bash
# Get all tech icons with subcategory=database
GET /api/icons/category/tech?subcategory=database

# Search with category filter
POST /api/icons/search
{
  "query": "database",
  "category": "tech"
}
```

## Benefits

1. **Simpler URLs** - Easier to remember and type
2. **Flat file structure** - Easier to manage files
3. **Flexible categorization** - Subcategory in metadata allows multiple tags
4. **Faster access** - One less directory level

## Migration Guide

### If You Have Existing Icons

```bash
# 1. Flatten the directory structure
# Move all icons from subdirectories to category root

# Example for tech category
mv public/icons/tech/database/*.svg public/icons/tech/
mv public/icons/tech/languages/*.svg public/icons/tech/
mv public/icons/tech/frameworks/*.svg public/icons/tech/

# Remove empty subdirectories
rm -rf public/icons/tech/database
rm -rf public/icons/tech/languages
rm -rf public/icons/tech/frameworks

# 2. Regenerate metadata
npm run sync:custom

# 3. Verify locally
npm run dev
# Test: http://localhost:3000/icons/tech/postgresql.svg

# 4. Commit and deploy
git add public/icons/ data/icons-custom.json
git commit -m "Simplify icon URL structure"
vercel --prod
```

### Handling Filename Conflicts

If you have files with the same name in different subcategories:

```bash
# Old structure (no conflict)
public/icons/tech/database/redis.svg
public/icons/tech/languages/redis.svg

# New structure (conflict! both in tech/)
public/icons/tech/redis.svg  # ← Which one?
```

**Solution:** Use descriptive filenames:

```bash
# Rename to be more specific
public/icons/tech/redis-database.svg
public/icons/tech/redis-language.svg
```

## Code Examples

### Before (Old URLs)
```typescript
// ❌ Old - Don't use
const iconUrl = `https://icons.aidiagrammaker.com/icons/${category}/${subcategory}/${filename}`;

<img src="https://icons.aidiagrammaker.com/icons/tech/database/postgresql.svg" />
```

### After (New URLs)
```typescript
// ✅ New - Use this
const iconUrl = `https://icons.aidiagrammaker.com/icons/${category}/${filename}`;

<img src="https://icons.aidiagrammaker.com/icons/tech/postgresql.svg" />
```

## Files Updated

The following files have been updated to reflect the new URL structure:

### Code Files
- ✅ `scripts/lib/custom-icon-helper.ts` - URL generation functions
- ✅ `scripts/sync-custom-icons.ts` - Directory scanning logic
- ✅ `next.config.js` - Cache header patterns
- ✅ `app/api/icons/category/[category]/route.ts` - API endpoint

### Documentation
- ✅ `docs/url-structure.md`
- ✅ `docs/deployment-guide.md`
- ✅ `docs/quick-reference.md`
- ✅ `docs/integration-examples.md`
- ✅ `docs/DEPLOYMENT_SUMMARY.md`
- ✅ `public/icons/README.md`

### Directory Structure
- ✅ `public/icons/` - Flattened to single level per category

## Testing

Verify the changes work correctly:

```bash
# 1. Type check
npm run type-check

# 2. Build
npm run build

# 3. Test locally
npm run dev

# 4. Test icon access
curl http://localhost:3000/icons/tech/postgresql.svg

# 5. Run sync script
npm run sync:custom
```

## Support

If you encounter any issues with the new URL structure:

1. Check file is in correct location: `public/icons/{category}/{filename}.svg`
2. Run sync script: `npm run sync:custom`
3. Verify URL format: `/icons/{category}/{filename}.svg` (no subcategory)
4. Check documentation: `/docs/url-structure.md`
