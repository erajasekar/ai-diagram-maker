# Icon Analytics Migration Steps

## Implementation Status

✅ **Completed:**
- Added Prisma models to `prisma/schema.prisma`
- Created `src/prisma/iconAnalyticsFunctions.ts`
- Updated `src/lib/services/icon-search.ts` with analytics logging
- Created admin API routes:
  - `src/app/api/admin/missing-icons/route.ts`
  - `src/app/api/admin/icon-stats/route.ts`

⏳ **Pending: Database Migration**

## TypeScript Errors (Expected)

You will see TypeScript errors for the new Prisma models until you run the migration and regenerate the Prisma client:

```
Property 'iconSearchLog' does not exist on type 'PrismaClient'
Property 'missingIconRequest' does not exist on type 'PrismaClient'
```

These errors will be resolved after running `npm run db:generate` (step 4 below).

## Running the Migration

When you're ready to apply the database changes, run:

```bash
# 1. Create migration file
npm run db:create-migration
# When prompted, name it: add_icon_analytics

# 2. Review the generated SQL in:
# prisma/migrations/[timestamp]_add_icon_analytics/migration.sql

# 3. Apply the migration
npm run db:run-migration

# 4. Generate Prisma client (TypeScript types)
npm run db:generate
```

## What Will Be Created

The migration will create two new tables:

### IconSearchLog
- Logs successful icon searches with the URL used
- Fields: id, query, iconUrl, createdAt
- Indexes on: query, iconUrl, createdAt

### MissingIconRequest
- Tracks failed icon searches with frequency count
- Fields: id, query, requestCount, lastRequestedAt, status, resolvedIconUrl, notes, createdAt, updatedAt
- Unique constraint on: query
- Indexes on: requestCount DESC, status

## Testing After Migration

1. **Test icon search logging:**
   - Create a diagram with icons enabled
   - Check that IconSearchLog entries are created

2. **Test missing icon tracking:**
   - Try a search that won't find an icon
   - Verify MissingIconRequest is created/incremented

3. **Test admin APIs:**
   ```bash
   # Get top missing icons
   curl http://localhost:3000/api/admin/missing-icons?limit=10
   
   # Get icon stats
   curl http://localhost:3000/api/admin/icon-stats
   
   # Update missing icon status
   curl -X PATCH http://localhost:3000/api/admin/missing-icons \
     -H "Content-Type: application/json" \
     -d '{"id":"<icon-id>","status":"completed","resolvedIconUrl":"https://...","notes":"Added to library"}'
   ```

## Analytics Queries

After migration, you can query analytics:

```typescript
import { 
  getTopMissingIcons, 
  getMostUsedIcons,
  getTotalSuccessfulSearches,
  getTotalMissingRequests 
} from '@/prisma/iconAnalyticsFunctions'

// Get top 50 most requested missing icons
const topMissing = await getTopMissingIcons(50)

// Get most used icon URLs
const mostUsed = await getMostUsedIcons(100)

// Get totals
const successCount = await getTotalSuccessfulSearches()
const missingCount = await getTotalMissingRequests()
const successRate = ((successCount / (successCount + missingCount)) * 100).toFixed(2) + '%'
```

## Rollback (if needed)

If you need to rollback the migration:

```bash
# This will undo the last migration
npx prisma migrate resolve --rolled-back [migration-name]

# Then remove the migration folder
rm -rf prisma/migrations/[timestamp]_add_icon_analytics
```
