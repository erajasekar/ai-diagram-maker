# Icon Search Analytics Database Schema - Minimal Version

**Date**: February 9, 2026  
**Status**: Implementation Plan  
**Purpose**: Track icon search metrics to expand icon library based on customer usage

---

## Project Structure Compliance

This implementation follows the existing codebase patterns:
- ✅ Prisma functions in `src/prisma/iconAnalyticsFunctions.ts` (same location as `creditFunctions.ts`, `diagramFunctions.ts`)
- ✅ Uses `prismaClient` from `./db` (not from `@/lib/prisma`)
- ✅ Follows existing function patterns with typed interfaces and error handling
- ✅ Uses "RAJA" prefix in console.error for easy debugging log cleanup
- ✅ Minimal schema - only 2 tables, essential fields only

---

## Overview

This document provides a minimal database schema to track icon search metrics. The schema focuses on:
1. **Logging successful searches** with the icon URL used
2. **Tracking missing icon requests** with frequency counts

---

## Database Schema Design

### 1. IconSearchLog - Track Successful Searches with URLs

Logs successful icon searches to understand which icons are used most.

**Fields:**
- `id` - Unique identifier (cuid)
- `query` - The search term used
- `iconUrl` - The icon URL that was returned
- `createdAt` - Timestamp

**Purpose:**
- Track which icon URLs are used when matches are found
- Identify most popular icons
- Simple audit trail

**Indexes:**
- `query` - Fast lookup for analytics
- `iconUrl` - Group by icon URL
- `createdAt` - Time-based queries

### 2. MissingIconRequest - Track Missing Icons with Frequency

Tracks failed icon searches with a counter for demand prioritization.

**Fields:**
- `id` - Unique identifier (cuid)
- `query` - The missing icon search term (unique)
- `requestCount` - Incremented on each request
- `lastRequestedAt` - Most recent request timestamp
- `status` - 'pending', 'completed', 'ignored'
- `resolvedIconUrl` - Icon URL when added to library
- `notes` - Admin notes
- `createdAt` - First request timestamp
- `updatedAt` - Last modification

**Purpose:**
- Count frequency of missing icon requests
- Prioritize icon additions based on demand
- Track when icons are added to library

**Indexes:**
- Unique: `query` - One record per missing query
- `requestCount DESC` - Find most demanded icons
- `status` - Filter pending requests

---

## Prisma Schema Implementation

Add to `prisma/schema.prisma`:

```prisma
// Icon search analytics - minimal version
model IconSearchLog {
  id          String    @id @default(cuid())
  query       String    // The search term used
  iconUrl     String    // Icon URL that was returned
  createdAt   DateTime  @default(now()) @db.Timestamptz(6)
  
  @@index([query])
  @@index([iconUrl])
  @@index([createdAt])
}

model MissingIconRequest {
  id                String    @id @default(cuid())
  query             String    @unique // The search term that failed
  
  // Demand tracking
  requestCount      Int       @default(1)
  lastRequestedAt   DateTime  @db.Timestamptz(6)
  
  // Fulfillment tracking
  status            String    @default("pending") // 'pending', 'completed', 'ignored'
  resolvedIconUrl   String?   // Icon URL when added to library
  notes             String?   @db.Text // Admin notes
  
  createdAt         DateTime  @default(now()) @db.Timestamptz(6)
  updatedAt         DateTime  @updatedAt @db.Timestamptz(6)
  
  @@index([requestCount(sort: Desc)])
  @@index([status])
}
```

---

## Code Integration

### 1. Create Icon Analytics Functions

New file: `src/prisma/iconAnalyticsFunctions.ts`

```typescript
import { prismaClient } from './db'

/**
 * Icon analytics database operations
 * Following the same pattern as other prisma function files
 */

export interface MissingIconData {
  id: string
  query: string
  requestCount: number
  lastRequestedAt: Date
  createdAt: Date
}

export interface IconUsageData {
  iconUrl: string
  query: string
  count: number
}

/**
 * Log a successful icon search
 */
export async function logSuccessfulIconSearch(query: string, iconUrl: string): Promise<void> {
  try {
    await prismaClient.iconSearchLog.create({ 
      data: { query, iconUrl }
    })
  } catch (error) {
    console.error('RAJA Failed to log icon search:', error)
  }
}

/**
 * Track a missing icon request (upsert with increment)
 */
export async function trackMissingIcon(query: string): Promise<void> {
  try {
    await prismaClient.missingIconRequest.upsert({
      where: { query },
      update: {
        requestCount: { increment: 1 },
        lastRequestedAt: new Date()
      },
      create: {
        query,
        lastRequestedAt: new Date(),
        requestCount: 1
      }
    })
  } catch (error) {
    console.error('RAJA Failed to track missing icon:', error)
  }
}

/**
 * Get top missing icons by request count
 */
export async function getTopMissingIcons(limit: number = 50): Promise<MissingIconData[]> {
  try {
    const results = await prismaClient.missingIconRequest.findMany({
      where: { status: 'pending' },
      orderBy: { requestCount: 'desc' },
      take: limit,
      select: {
        id: true,
        query: true,
        requestCount: true,
        lastRequestedAt: true,
        createdAt: true
      }
    })
    
    return results
  } catch (error) {
    console.error('RAJA Failed to get top missing icons:', error)
    return []
  }
}

/**
 * Get most used icon URLs with their usage count
 */
export async function getMostUsedIcons(limit: number = 100): Promise<IconUsageData[]> {
  try {
    const results = await prismaClient.iconSearchLog.groupBy({
      by: ['iconUrl', 'query'],
      _count: {
        iconUrl: true
      },
      orderBy: {
        _count: {
          iconUrl: 'desc'
        }
      },
      take: limit
    })
    
    return results.map(r => ({
      iconUrl: r.iconUrl,
      query: r.query,
      count: r._count.iconUrl
    }))
  } catch (error) {
    console.error('RAJA Failed to get most used icons:', error)
    return []
  }
}

/**
 * Get total successful search count
 */
export async function getTotalSuccessfulSearches(): Promise<number> {
  try {
    return await prismaClient.iconSearchLog.count()
  } catch (error) {
    console.error('RAJA Failed to get total successful searches:', error)
    return 0
  }
}

/**
 * Get total missing icon request count
 */
export async function getTotalMissingRequests(): Promise<number> {
  try {
    const result = await prismaClient.missingIconRequest.aggregate({
      _sum: { requestCount: true }
    })
    return result._sum.requestCount || 0
  } catch (error) {
    console.error('RAJA Failed to get total missing requests:', error)
    return 0
  }
}

/**
 * Update missing icon request status
 */
export async function updateMissingIconStatus(
  id: string,
  status: string,
  resolvedIconUrl?: string,
  notes?: string
): Promise<boolean> {
  try {
    await prismaClient.missingIconRequest.update({
      where: { id },
      data: {
        status,
        resolvedIconUrl,
        notes
      }
    })
    return true
  } catch (error) {
    console.error('RAJA Failed to update missing icon status:', error)
    return false
  }
}
```

### 2. Update Icon Search Service

Modify `src/lib/services/icon-search.ts`:

```typescript
import type { IconSearchResult } from '@/types/icons';
import { ICON_ENRICHMENT_CONFIG } from '@/lib/constants/icons';
import { getCachedIcon, cacheIcon } from '@/lib/utils/icon-cache';
import { logSuccessfulIconSearch, trackMissingIcon } from '@/prisma/iconAnalyticsFunctions';

async function searchIconAPI(query: string): Promise<string | null> {
    // ... existing implementation ...
}

export async function searchIcon(query: string): Promise<string | null> {
    if (!query || query.trim() === '') {
        return null;
    }

    const normalizedQuery = query.trim();

    // Check cache first
    const cached = getCachedIcon(normalizedQuery);
    if (cached !== undefined) {
        console.log(`💾 Cache hit for "${normalizedQuery}": ${cached ? 'found' : 'no result'}`);
        return cached;
    }

    console.log(`🔍 Searching icon for: "${normalizedQuery}"`);

    // Search using API
    const iconUrl = await searchIconAPI(normalizedQuery);

    if (iconUrl) {
        console.log(`✅ Icon found for "${normalizedQuery}": ${iconUrl}`);
        
        // Log successful search (async, don't block)
        logSuccessfulIconSearch(normalizedQuery, iconUrl)
            .catch(err => console.error('RAJA Failed to log icon search:', err));
    } else {
        console.log(`❌ No icon found for "${normalizedQuery}"`);
        
        // Track missing icon (async, don't block)
        trackMissingIcon(normalizedQuery)
            .catch(err => console.error('RAJA Failed to track missing icon:', err));
    }

    // Cache result (even if null)
    cacheIcon(normalizedQuery, iconUrl);

    return iconUrl;
}

export async function searchIconsBatch(queries: string[]): Promise<Map<string, string | null>> {
    const results = new Map<string, string | null>();

    if (ICON_ENRICHMENT_CONFIG.PARALLEL_REQUESTS) {
        const promises = queries.map(async (query) => {
            const url = await searchIcon(query);
            return { query, url };
        });

        const settled = await Promise.allSettled(promises);

        settled.forEach((result) => {
            if (result.status === 'fulfilled') {
                results.set(result.value.query, result.value.url);
            }
        });
    } else {
        for (const query of queries) {
            const url = await searchIcon(query);
            results.set(query, url);
        }
    }

    return results;
}
```

### 3. Create Admin API Routes

**File:** `src/app/api/admin/missing-icons/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { getTopMissingIcons, updateMissingIconStatus } from '@/prisma/iconAnalyticsFunctions'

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

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, status, resolvedIconUrl, notes } = body
    
    const success = await updateMissingIconStatus(id, status, resolvedIconUrl, notes)
    
    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update missing icon' },
        { status: 500 }
      )
    }
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to update missing icon:', error)
    return NextResponse.json(
      { error: 'Failed to update missing icon' },
      { status: 500 }
    )
  }
}
```

**File:** `src/app/api/admin/icon-stats/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { 
  getMostUsedIcons, 
  getTotalSuccessfulSearches, 
  getTotalMissingRequests 
} from '@/prisma/iconAnalyticsFunctions'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const limit = parseInt(searchParams.get('limit') || '100')
    
    // Get total counts and most used icons in parallel
    const [totalSearches, totalMissing, mostUsed] = await Promise.all([
      getTotalSuccessfulSearches(),
      getTotalMissingRequests(),
      getMostUsedIcons(limit)
    ])
    
    return NextResponse.json({
      totalSearches,
      totalMissingRequests: totalMissing,
      mostUsedIcons: mostUsed
    })
  } catch (error) {
    console.error('Failed to get icon stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    )
  }
}
```

---

## Data Flow

```mermaid
graph TD
    User[User creates diagram] --> Search[Icon Search Service]
    Search --> Cache{Check Cache}
    Cache -->|Hit| Return[Return Icon URL]
    Cache -->|Miss| API[Icon Search API]
    API --> Result{Icon Found?}
    Result -->|Yes| LogSuccess[Log to IconSearchLog]
    Result -->|No| TrackMissing[Upsert MissingIconRequest +1]
    LogSuccess --> CacheResult[Cache Icon URL]
    TrackMissing --> CacheNull[Cache null]
    CacheResult --> Return
    CacheNull --> Return
    
    Admin[Admin] --> GetMissing[GET /api/admin/missing-icons]
    Admin --> GetStats[GET /api/admin/icon-stats]
    Admin --> UpdateStatus[PATCH /api/admin/missing-icons]
```

---

## Key Analytics Queries

### 1. Most Requested Missing Icons

```typescript
import { getTopMissingIcons } from '@/prisma/iconAnalyticsFunctions'

const topMissing = await getTopMissingIcons(50)
```

### 2. Total Search Volume

```typescript
import { getTotalSuccessfulSearches, getTotalMissingRequests } from '@/prisma/iconAnalyticsFunctions'

const totalSearches = await getTotalSuccessfulSearches()
const totalMissingRequests = await getTotalMissingRequests()
```

### 3. Most Popular Icon URLs

```typescript
import { getMostUsedIcons } from '@/prisma/iconAnalyticsFunctions'

const popularIcons = await getMostUsedIcons(100)
```

### 4. Success Rate

```typescript
import { getTotalSuccessfulSearches, getTotalMissingRequests } from '@/prisma/iconAnalyticsFunctions'

const successful = await getTotalSuccessfulSearches()
const failed = await getTotalMissingRequests()
const total = successful + failed
const successRate = total > 0 ? (successful / total * 100).toFixed(2) + '%' : '0%'
```

---

## Migration Steps

1. **Add models to schema**
   ```bash
   # Edit prisma/schema.prisma
   # Add IconSearchLog and MissingIconRequest models
   ```

2. **Create migration**
   ```bash
   npm run db:create-migration
   # Name it: add_icon_analytics
   ```

3. **Run migration**
   ```bash
   npm run db:run-migration
   npx prisma generate
   ```

4. **Implement code**
   - Create `src/lib/services/icon-analytics.ts`
   - Update `src/lib/services/icon-search.ts`
   - Create admin API routes

5. **Test**
   - Create diagrams with icons
   - Verify logs are created
   - Check missing icon tracking
   - Test admin APIs

---

## Implementation Checklist

- [x] Add Prisma models to `prisma/schema.prisma`
- [ ] Create migration: `npm run db:create-migration` (requires database access)
- [ ] Run migration: `npm run db:run-migration` (requires database access)
- [ ] Generate Prisma client: `npx prisma generate` (after migration)
- [x] Create `src/prisma/iconAnalyticsFunctions.ts`
- [x] Update `src/lib/services/icon-search.ts` with analytics calls
- [x] Create `src/app/api/admin/missing-icons/route.ts`
- [x] Create `src/app/api/admin/icon-stats/route.ts`
- [ ] Test icon search logging (after migration)
- [ ] Test missing icon tracking (after migration)
- [ ] Test admin API endpoints (after migration)

**See [icon-analytics-migration-steps.md](./icon-analytics-migration-steps.md) for detailed migration instructions.**

---

**Last Updated**: February 9, 2026
