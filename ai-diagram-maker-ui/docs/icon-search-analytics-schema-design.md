# Icon Search Analytics Database Schema

**Date**: February 9, 2026  
**Status**: Implementation Plan  
**Purpose**: Track icon search metrics to expand icon library based on customer usage

---

## Overview

This document provides a comprehensive database schema design to track icon search metrics for the AI Diagram Maker icon feature. The schema enables tracking of successful icon matches (with URLs), missing icon requests, and search patterns to inform strategic expansion of the icon library.

## Business Goals

1. **Track Search Volume**: Measure which icons are searched most frequently
2. **Identify Missing Icons**: Count and prioritize requests for icons not in the library
3. **Measure Success Rate**: Track percentage of successful vs. failed icon searches
4. **Inform Library Expansion**: Data-driven decisions on which icons to add next
5. **Monitor Performance**: Track API response times and system health

---

## Database Schema Design

### 1. IconSearchLog - Track Every Search Request

This table logs every icon search request, whether successful or not.

**Fields:**
- `id` - Unique identifier (cuid)
- `query` - The search term used (indexed for analytics)
- `wasSuccessful` - Boolean indicating if icon was found
- `iconUrl` - The icon URL returned (null if not found)
- `responseTimeMs` - Search API response time
- `source` - Where search originated ('enrichment', 'manual', 'api')
- `userId` - Optional user reference for usage patterns
- `diagramId` - Optional diagram reference to understand context
- `createdAt` - Timestamp for trend analysis

**Purpose:**
- Track all search requests for volume analysis
- Measure search success rate
- Identify popular icon searches
- Performance monitoring

**Indexes:**
- `query` - Fast lookup for aggregation
- `wasSuccessful` - Filter by success/failure
- `createdAt` - Time-series analysis
- `userId` - User-specific patterns
- Composite: `(wasSuccessful, createdAt)` - Trend analysis
- Composite: `(query, wasSuccessful)` - Query success tracking

### 2. IconSearchAggregation - Pre-computed Search Statistics

Daily aggregated statistics for efficient reporting.

**Fields:**
- `id` - Unique identifier
- `query` - Search term
- `date` - Aggregation date (daily)
- `successfulSearches` - Count of successful searches
- `failedSearches` - Count of failed searches
- `totalSearches` - Total search count
- `uniqueUsers` - Count of unique users
- `mostCommonIconUrl` - Most returned icon URL
- `iconUrlCount` - Count of most common URL
- `avgResponseTimeMs` - Average response time
- `createdAt` - Record creation timestamp
- `updatedAt` - Last update timestamp

**Purpose:**
- Fast analytics queries without scanning full log
- Daily/weekly/monthly trend reports
- Identify high-demand missing icons
- Performance trends

**Indexes:**
- Unique: `(query, date)` - One record per query per day
- `date` - Time range queries
- `failedSearches DESC` - Find most requested missing icons
- `totalSearches DESC` - Find most popular searches
- `query` - Query-specific analytics

### 3. MissingIconRequest - Track Missing Icons with Context

Detailed tracking of icon requests that failed, with workflow management.

**Fields:**
- `id` - Unique identifier
- `query` - The missing icon search term (unique)
- `nodeLabel` - The D2 node label (may differ from query)
- `nodeId` - The D2 node ID for context
- `diagramType` - Type of diagram (architecture, flowchart, etc.)
- `requestCount` - Incremented on duplicate requests
- `lastRequestedAt` - Most recent request timestamp
- `userId` - Optional user reference
- `priority` - Calculated priority score (optional)
- `status` - 'pending', 'in_progress', 'completed', 'ignored'
- `resolvedIconUrl` - Icon URL when added to library
- `resolvedAt` - When icon was added
- `notes` - Admin notes for icon sourcing
- `createdAt` - First request timestamp
- `updatedAt` - Last modification

**Purpose:**
- Prioritize icon additions based on demand
- Track fulfillment of icon requests
- Understand usage context (diagram type)
- Workflow for expanding icon library

**Indexes:**
- Unique: `query` - One record per missing query
- `requestCount DESC` - Find most demanded icons
- `status` - Filter pending requests
- `lastRequestedAt` - Recent activity
- Composite: `(status, requestCount DESC)` - Priority queue

---

## Implementation in Prisma Schema

Add the following to `prisma/schema.prisma`:

```prisma
// Icon search analytics for library expansion
model IconSearchLog {
  id              String    @id @default(cuid())
  query           String    // The search term used
  wasSuccessful   Boolean   // Whether an icon was found
  iconUrl         String?   // Icon URL if found, null otherwise
  responseTimeMs  Int?      // API response time
  source          String    @default("enrichment") // 'enrichment', 'manual', 'api'
  
  // Optional context
  userId          String?
  diagramId       String?
  
  createdAt       DateTime  @default(now()) @db.Timestamptz(6)
  
  // Relations (optional, using String instead of relation for flexibility)
  user            Users?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  diagram         Diagram?  @relation(fields: [diagramId], references: [id], onDelete: SetNull)
  
  @@index([query])
  @@index([wasSuccessful])
  @@index([createdAt])
  @@index([userId])
  @@index([wasSuccessful, createdAt])
  @@index([query, wasSuccessful])
}

model IconSearchAggregation {
  id                  String    @id @default(cuid())
  query               String
  date                DateTime  @db.Date
  
  // Counts
  successfulSearches  Int       @default(0)
  failedSearches      Int       @default(0)
  totalSearches       Int       @default(0)
  uniqueUsers         Int       @default(0)
  
  // Common results
  mostCommonIconUrl   String?
  iconUrlCount        Int       @default(0)
  
  // Performance
  avgResponseTimeMs   Int?
  
  createdAt           DateTime  @default(now()) @db.Timestamptz(6)
  updatedAt           DateTime  @updatedAt @db.Timestamptz(6)
  
  @@unique([query, date])
  @@index([date])
  @@index([failedSearches(sort: Desc)])
  @@index([totalSearches(sort: Desc)])
  @@index([query])
}

model MissingIconRequest {
  id                String    @id @default(cuid())
  query             String    @unique // The search term that failed
  
  // Context information
  nodeLabel         String?   // Original node label
  nodeId            String?   // Node ID from D2
  diagramType       String?   // 'architecture', 'flowchart', 'sequence', etc.
  
  // Demand tracking
  requestCount      Int       @default(1)
  lastRequestedAt   DateTime  @db.Timestamptz(6)
  
  // Prioritization
  priority          Int?      // Calculated priority score (higher = more important)
  
  // Fulfillment tracking
  status            String    @default("pending") // 'pending', 'in_progress', 'completed', 'ignored'
  resolvedIconUrl   String?   // Icon URL when added to library
  resolvedAt        DateTime? @db.Timestamptz(6)
  notes             String?   @db.Text // Admin notes
  
  // Optional user context
  userId            String?
  user              Users?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  
  createdAt         DateTime  @default(now()) @db.Timestamptz(6)
  updatedAt         DateTime  @updatedAt @db.Timestamptz(6)
  
  @@index([requestCount(sort: Desc)])
  @@index([status])
  @@index([lastRequestedAt])
  @@index([status, requestCount(sort: Desc)])
  @@index([query])
}
```

**Don't forget to update the Users and Diagram models with relations:**

```prisma
model Users {
  // ... existing fields ...
  
  // Icon analytics relationships
  iconSearchLogs       IconSearchLog[]
  missingIconRequests  MissingIconRequest[]
}

model Diagram {
  // ... existing fields ...
  
  // Icon analytics relationship
  iconSearchLogs       IconSearchLog[]
}
```

---

## Code Integration Points

### 1. Create Icon Analytics Service

New file: `src/lib/services/icon-analytics.ts`

```typescript
import { prisma } from '@/lib/prisma'

/**
 * Log an icon search request
 */
export async function logIconSearch(data: {
  query: string
  wasSuccessful: boolean
  iconUrl: string | null
  responseTimeMs?: number
  userId?: string
  diagramId?: string
  source?: string
}) {
  try {
    await prisma.iconSearchLog.create({ 
      data: {
        query: data.query,
        wasSuccessful: data.wasSuccessful,
        iconUrl: data.iconUrl,
        responseTimeMs: data.responseTimeMs,
        userId: data.userId,
        diagramId: data.diagramId,
        source: data.source || 'enrichment'
      }
    })
  } catch (error) {
    // Don't fail the icon search if logging fails
    console.error('RAJA Failed to log icon search:', error)
  }
}

/**
 * Track a missing icon request (upsert with increment)
 */
export async function trackMissingIcon(data: {
  query: string
  nodeLabel?: string
  nodeId?: string
  diagramType?: string
  userId?: string
}) {
  try {
    await prisma.missingIconRequest.upsert({
      where: { query: data.query },
      update: {
        requestCount: { increment: 1 },
        lastRequestedAt: new Date(),
        // Update context fields if provided and not already set
        ...(data.nodeLabel && { nodeLabel: data.nodeLabel }),
        ...(data.nodeId && { nodeId: data.nodeId }),
        ...(data.diagramType && { diagramType: data.diagramType })
      },
      create: {
        query: data.query,
        nodeLabel: data.nodeLabel,
        nodeId: data.nodeId,
        diagramType: data.diagramType,
        userId: data.userId,
        lastRequestedAt: new Date(),
        requestCount: 1
      }
    })
  } catch (error) {
    // Don't fail the icon search if tracking fails
    console.error('RAJA Failed to track missing icon:', error)
  }
}

/**
 * Get top missing icons by request count
 */
export async function getTopMissingIcons(limit: number = 50) {
  return prisma.missingIconRequest.findMany({
    where: { status: 'pending' },
    orderBy: { requestCount: 'desc' },
    take: limit,
    select: {
      id: true,
      query: true,
      requestCount: true,
      lastRequestedAt: true,
      nodeLabel: true,
      diagramType: true,
      createdAt: true
    }
  })
}

/**
 * Aggregate icon search logs for a specific date
 */
export async function aggregateIconSearchesForDate(date: Date) {
  const startOfDay = new Date(date)
  startOfDay.setHours(0, 0, 0, 0)
  
  const endOfDay = new Date(date)
  endOfDay.setHours(23, 59, 59, 999)
  
  // Get all searches for the day grouped by query
  const searchesByQuery = await prisma.iconSearchLog.groupBy({
    by: ['query'],
    where: {
      createdAt: {
        gte: startOfDay,
        lt: endOfDay
      }
    },
    _count: {
      _all: true
    }
  })
  
  // For each query, calculate detailed statistics
  for (const group of searchesByQuery) {
    const queryStats = await prisma.iconSearchLog.groupBy({
      by: ['wasSuccessful', 'iconUrl'],
      where: {
        query: group.query,
        createdAt: {
          gte: startOfDay,
          lt: endOfDay
        }
      },
      _count: {
        _all: true
      },
      _avg: {
        responseTimeMs: true
      }
    })
    
    const successfulSearches = queryStats
      .filter(s => s.wasSuccessful)
      .reduce((sum, s) => sum + s._count._all, 0)
    
    const failedSearches = queryStats
      .filter(s => !s.wasSuccessful)
      .reduce((sum, s) => sum + s._count._all, 0)
    
    // Find most common icon URL
    const iconUrlCounts = queryStats
      .filter(s => s.wasSuccessful && s.iconUrl)
      .map(s => ({ iconUrl: s.iconUrl, count: s._count._all }))
      .sort((a, b) => b.count - a.count)
    
    const mostCommonIconUrl = iconUrlCounts[0]?.iconUrl || null
    const iconUrlCount = iconUrlCounts[0]?.count || 0
    
    // Calculate average response time
    const avgResponseTimeMs = Math.round(
      queryStats.reduce((sum, s) => sum + (s._avg.responseTimeMs || 0), 0) / queryStats.length
    )
    
    // Get unique users
    const uniqueUsersResult = await prisma.iconSearchLog.groupBy({
      by: ['userId'],
      where: {
        query: group.query,
        userId: { not: null },
        createdAt: {
          gte: startOfDay,
          lt: endOfDay
        }
      }
    })
    
    // Upsert aggregation record
    await prisma.iconSearchAggregation.upsert({
      where: {
        query_date: {
          query: group.query,
          date: startOfDay
        }
      },
      update: {
        successfulSearches,
        failedSearches,
        totalSearches: successfulSearches + failedSearches,
        uniqueUsers: uniqueUsersResult.length,
        mostCommonIconUrl,
        iconUrlCount,
        avgResponseTimeMs,
        updatedAt: new Date()
      },
      create: {
        query: group.query,
        date: startOfDay,
        successfulSearches,
        failedSearches,
        totalSearches: successfulSearches + failedSearches,
        uniqueUsers: uniqueUsersResult.length,
        mostCommonIconUrl,
        iconUrlCount,
        avgResponseTimeMs
      }
    })
  }
}

/**
 * Get icon search statistics for a date range
 */
export async function getIconSearchStats(startDate: Date, endDate: Date) {
  const aggregations = await prisma.iconSearchAggregation.findMany({
    where: {
      date: {
        gte: startDate,
        lte: endDate
      }
    },
    orderBy: [
      { totalSearches: 'desc' }
    ]
  })
  
  const totalStats = await prisma.iconSearchAggregation.aggregate({
    where: {
      date: {
        gte: startDate,
        lte: endDate
      }
    },
    _sum: {
      successfulSearches: true,
      failedSearches: true,
      totalSearches: true
    }
  })
  
  return {
    aggregations,
    summary: {
      totalSearches: totalStats._sum.totalSearches || 0,
      successfulSearches: totalStats._sum.successfulSearches || 0,
      failedSearches: totalStats._sum.failedSearches || 0,
      successRate: totalStats._sum.totalSearches 
        ? ((totalStats._sum.successfulSearches || 0) / totalStats._sum.totalSearches * 100).toFixed(2) + '%'
        : '0%'
    }
  }
}
```

### 2. Update Icon Search Service

Modify `src/lib/services/icon-search.ts`:

```typescript
import type { IconSearchResult } from '@/types/icons';
import { ICON_ENRICHMENT_CONFIG } from '@/lib/constants/icons';
import { getCachedIcon, cacheIcon } from '@/lib/utils/icon-cache';
import { logIconSearch, trackMissingIcon } from './icon-analytics';

/**
 * Search for an icon using the semantic search API (via Next.js API route)
 */
async function searchIconAPI(query: string): Promise<string | null> {
    // ... existing implementation ...
}

/**
 * Search for icon URL with caching and intelligent fallbacks
 * Enhanced with analytics tracking
 */
export async function searchIcon(
    query: string,
    options?: {
        userId?: string
        diagramId?: string
        source?: 'enrichment' | 'manual' | 'api'
        nodeLabel?: string
        nodeId?: string
        diagramType?: string
    }
): Promise<string | null> {
    if (!query || query.trim() === '') {
        return null;
    }

    const normalizedQuery = query.trim();
    const startTime = Date.now();

    // Check cache first
    const cached = getCachedIcon(normalizedQuery);
    if (cached !== undefined) {
        console.log(`💾 Cache hit for "${normalizedQuery}": ${cached ? 'found' : 'no result'}`);
        
        // Still log cached results for analytics
        const responseTimeMs = Date.now() - startTime;
        logIconSearch({
            query: normalizedQuery,
            wasSuccessful: cached !== null,
            iconUrl: cached,
            responseTimeMs,
            userId: options?.userId,
            diagramId: options?.diagramId,
            source: options?.source || 'enrichment'
        }).catch(err => console.error('RAJA Failed to log cached icon search:', err));
        
        return cached;
    }

    console.log(`🔍 Searching icon for: "${normalizedQuery}"`);

    // Search using API fuzzy matching
    const iconUrl = await searchIconAPI(normalizedQuery);
    const responseTimeMs = Date.now() - startTime;

    if (iconUrl) {
        console.log(`✅ Icon found for "${normalizedQuery}": ${iconUrl}`);
    } else {
        console.log(`❌ No icon found for "${normalizedQuery}"`);
    }

    // Cache result (even if null)
    cacheIcon(normalizedQuery, iconUrl);

    // Log the search (async, don't block)
    logIconSearch({
        query: normalizedQuery,
        wasSuccessful: iconUrl !== null,
        iconUrl,
        responseTimeMs,
        userId: options?.userId,
        diagramId: options?.diagramId,
        source: options?.source || 'enrichment'
    }).catch(err => console.error('RAJA Failed to log icon search:', err));

    // Track missing icons (async, don't block)
    if (!iconUrl) {
        trackMissingIcon({
            query: normalizedQuery,
            nodeLabel: options?.nodeLabel,
            nodeId: options?.nodeId,
            diagramType: options?.diagramType,
            userId: options?.userId
        }).catch(err => console.error('RAJA Failed to track missing icon:', err));
    }

    return iconUrl;
}

/**
 * Search for multiple icons in parallel
 * Enhanced with analytics tracking
 */
export async function searchIconsBatch(
    queries: string[],
    options?: {
        userId?: string
        diagramId?: string
        source?: 'enrichment' | 'manual' | 'api'
    }
): Promise<Map<string, string | null>> {
    const results = new Map<string, string | null>();

    if (ICON_ENRICHMENT_CONFIG.PARALLEL_REQUESTS) {
        const promises = queries.map(async (query) => {
            const url = await searchIcon(query, options);
            return { query, url };
        });

        const settled = await Promise.allSettled(promises);

        settled.forEach((result) => {
            if (result.status === 'fulfilled') {
                results.set(result.value.query, result.value.url);
            }
        });
    } else {
        // Sequential fallback
        for (const query of queries) {
            const url = await searchIcon(query, options);
            results.set(query, url);
        }
    }

    return results;
}
```

### 3. Update Icon Enrichment Service

Modify `src/lib/services/d2-icon-enrichment.ts` to pass context:

```typescript
// In enrichD2WithIcons function, when calling searchIconsBatch:

export async function enrichD2WithIcons(
    d2Code: string,
    onProgress?: IconProgressCallback,
    context?: {
        userId?: string
        diagramId?: string
    }
): Promise<IconEnrichmentResult> {
    // ... existing code ...
    
    // Search for icons with context
    const iconResults = await searchIconsBatch(queries, {
        userId: context?.userId,
        diagramId: context?.diagramId,
        source: 'enrichment'
    });
    
    // ... rest of implementation ...
}
```

### 4. Create Admin API Routes

**File:** `src/app/api/admin/icon-analytics/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getIconSearchStats } from '@/lib/services/icon-analytics'

export async function GET(request: NextRequest) {
  try {
    // Get date range from query params
    const searchParams = request.nextUrl.searchParams
    const startDate = searchParams.get('startDate') 
      ? new Date(searchParams.get('startDate')!)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
    
    const endDate = searchParams.get('endDate')
      ? new Date(searchParams.get('endDate')!)
      : new Date()
    
    const stats = await getIconSearchStats(startDate, endDate)
    
    return NextResponse.json(stats)
  } catch (error) {
    console.error('Failed to get icon analytics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    )
  }
}
```

**File:** `src/app/api/admin/missing-icons/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getTopMissingIcons } from '@/lib/services/icon-analytics'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '50')
    
    const missingIcons = await getTopMissingIcons(limit)
    
    return NextResponse.json({
      missingIcons,
      total: missingIcons.length
    })
  } catch (error) {
    console.error('Failed to get missing icons:', error)
    return NextResponse.json(
      { error: 'Failed to fetch missing icons' },
      { status: 500 }
    )
  }
}

// Update missing icon status
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, status, resolvedIconUrl, notes } = body
    
    const updated = await prisma.missingIconRequest.update({
      where: { id },
      data: {
        status,
        resolvedIconUrl,
        resolvedAt: status === 'completed' ? new Date() : undefined,
        notes
      }
    })
    
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Failed to update missing icon:', error)
    return NextResponse.json(
      { error: 'Failed to update missing icon' },
      { status: 500 }
    )
  }
}
```

### 5. Create Aggregation Cron Job

**File:** `scripts/aggregate-icon-searches.ts`

```typescript
import { aggregateIconSearchesForDate } from '@/lib/services/icon-analytics'

async function main() {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  
  console.log(`Aggregating icon searches for ${yesterday.toDateString()}...`)
  
  await aggregateIconSearchesForDate(yesterday)
  
  console.log('✅ Aggregation complete')
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Aggregation failed:', error)
    process.exit(1)
  })
```

Add to `package.json`:
```json
{
  "scripts": {
    "db:aggregate-icon-searches": "tsx scripts/aggregate-icon-searches.ts"
  }
}
```

---

## Data Flow Diagram

```mermaid
graph TD
    User[User creates diagram] --> Enrich[Icon Enrichment Service]
    Enrich --> Search[Icon Search Service]
    Search --> Cache{Check Cache}
    Cache -->|Hit| LogCached[Log cached result]
    Cache -->|Miss| API[Icon Search API]
    API --> Result{Icon Found?}
    Result -->|Yes| LogSuccess[Log IconSearchLog wasSuccessful=true]
    Result -->|No| LogFail[Log IconSearchLog wasSuccessful=false]
    LogFail --> TrackMissing[Upsert MissingIconRequest +1]
    LogSuccess --> CacheResult[Cache Icon URL]
    LogCached --> Return[Return Icon URL]
    CacheResult --> Return
    TrackMissing --> Return
    
    Cron[Daily Cron Job] --> Aggregate[Aggregate IconSearchLog]
    Aggregate --> Update[Update IconSearchAggregation]
    
    Admin[Admin Dashboard] --> Query[Query Analytics API]
    Query --> TopMissing[GET /api/admin/missing-icons]
    Query --> Trends[GET /api/admin/icon-analytics]
    Admin --> Manage[Manage Missing Icons]
    Manage --> UpdateStatus[PATCH /api/admin/missing-icons]
```

---

## Analytics Queries Examples

### Most Requested Missing Icons

```typescript
const topMissing = await prisma.missingIconRequest.findMany({
  where: { status: 'pending' },
  orderBy: { requestCount: 'desc' },
  take: 50,
  select: {
    query: true,
    requestCount: true,
    lastRequestedAt: true,
    diagramType: true,
    nodeLabel: true
  }
})
```

### Search Success Rate Over Time

```typescript
const successRate = await prisma.iconSearchAggregation.aggregate({
  where: {
    date: {
      gte: new Date('2026-01-01'),
      lt: new Date('2026-02-01')
    }
  },
  _sum: {
    successfulSearches: true,
    failedSearches: true,
    totalSearches: true
  }
})

const rate = (successRate._sum.successfulSearches! / successRate._sum.totalSearches! * 100).toFixed(2)
console.log(`Success rate: ${rate}%`)
```

### Most Popular Icon URLs

```typescript
const popularIcons = await prisma.iconSearchLog.groupBy({
  by: ['iconUrl'],
  where: {
    wasSuccessful: true,
    iconUrl: { not: null },
    createdAt: { gte: thirtyDaysAgo }
  },
  _count: {
    iconUrl: true
  },
  orderBy: {
    _count: {
      iconUrl: 'desc'
    }
  },
  take: 100
})
```

### Daily Search Volume Trend

```typescript
const dailyVolume = await prisma.iconSearchAggregation.groupBy({
  by: ['date'],
  where: {
    date: {
      gte: thirtyDaysAgo,
      lte: today
    }
  },
  _sum: {
    totalSearches: true,
    successfulSearches: true,
    failedSearches: true
  },
  orderBy: {
    date: 'asc'
  }
})
```

---

## Migration Steps

1. **Add models to schema**
   ```bash
   # Edit prisma/schema.prisma
   # Add IconSearchLog, IconSearchAggregation, MissingIconRequest models
   # Update Users and Diagram models with relations
   ```

2. **Create migration**
   ```bash
   npm run db:create-migration
   # When prompted, name it: add_icon_analytics_tables
   ```

3. **Review generated SQL**
   ```bash
   # Check prisma/migrations/[timestamp]_add_icon_analytics_tables/migration.sql
   ```

4. **Run migration**
   ```bash
   npm run db:run-migration
   ```

5. **Generate Prisma Client**
   ```bash
   npx prisma generate
   ```

6. **Implement services**
   - Create `src/lib/services/icon-analytics.ts`
   - Update `src/lib/services/icon-search.ts`
   - Update `src/lib/services/d2-icon-enrichment.ts`

7. **Create API routes**
   - `src/app/api/admin/icon-analytics/route.ts`
   - `src/app/api/admin/missing-icons/route.ts`

8. **Create aggregation script**
   - `scripts/aggregate-icon-searches.ts`
   - Add to package.json scripts

9. **Test the implementation**
   - Create test diagrams with icons
   - Verify logs are created
   - Check missing icon tracking
   - Test admin APIs

10. **Setup cron job** (optional)
    - Configure daily aggregation in production
    - Use Vercel Cron or similar

---

## Performance Considerations

### Write Performance

**IconSearchLog Inserts:**
- Wrapped in try-catch to not block icon search
- Async (non-blocking) - uses `.catch()` for error handling
- Consider batching during high traffic (100+ req/sec)

**MissingIconRequest Upserts:**
- Single upsert per unique query
- Increment counter efficiently
- Index on query field for fast lookups

**Aggregation:**
- Run as background job (not real-time)
- Process previous day's data
- Use database GROUP BY for efficiency

### Read Performance

**Dashboard Queries:**
- Use IconSearchAggregation (pre-computed)
- Add database indexes for common filters
- Consider Redis cache for top missing icons

**API Response Times:**
- Target < 100ms for analytics endpoints
- Limit result sets (pagination)
- Add query result caching

### Data Retention

**IconSearchLog:**
- Keep for 90 days
- Archive to cold storage after 90 days
- Consider partitioning by month

**IconSearchAggregation:**
- Keep indefinitely (small size)
- Pre-aggregated for efficient storage

**MissingIconRequest:**
- Keep until resolved
- Archive completed/ignored after 6 months

---

## Future Enhancements

### 1. Machine Learning Integration
- Use search patterns to predict icon needs
- Suggest similar icons when exact match not found
- Cluster similar queries to identify themes

### 2. A/B Testing
- Track which icons users keep vs. remove
- Measure icon quality and relevance
- Test different icon matching algorithms

### 3. User Feedback
- Allow users to report missing icons directly
- Thumbs up/down on icon relevance
- Suggest alternative icons

### 4. Icon Usage Analytics
- Track which icons remain in final diagrams
- Identify icons that get removed frequently
- Measure icon "stickiness"

### 5. Real-time Dashboard
- Live feed of icon searches
- Alert when new missing icon hits threshold
- WebSocket updates for admin panel

### 6. Automated Icon Sourcing
- Integration with icon APIs (IconFinder, Flaticon, etc.)
- Automated icon quality check
- Batch import workflow

---

## Example Implementation Checklist

- [ ] Add Prisma models to schema.prisma
- [ ] Update Users and Diagram models with relations
- [ ] Create and run migration
- [ ] Implement icon-analytics.ts service
- [ ] Update icon-search.ts with analytics calls
- [ ] Update d2-icon-enrichment.ts to pass context
- [ ] Create admin API routes
- [ ] Create aggregation script
- [ ] Add npm script for aggregation
- [ ] Test icon search logging
- [ ] Test missing icon tracking
- [ ] Test aggregation script
- [ ] Test admin APIs
- [ ] Document API endpoints
- [ ] Setup production cron job
- [ ] Create admin dashboard UI (optional)

---

**Last Updated**: February 9, 2026  
**Next Review**: After initial implementation and first week of data collection
