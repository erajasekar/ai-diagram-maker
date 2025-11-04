# Prisma Accelerate Setup Guide

This document explains when you need Prisma Accelerate and how to configure it.

## TL;DR

- **Local Development**: ❌ **No Prisma Accelerate needed** - use direct Supabase connection
- **Production (Low Traffic)**: ❌ **No Prisma Accelerate needed** - Supabase pooler is sufficient
- **Production (High Traffic)**: ✅ **Prisma Accelerate recommended** - for global caching and connection pooling

## What is Prisma Accelerate?

Prisma Accelerate is a global database cache and connection pool service that provides:

1. **Connection Pooling**: Efficiently manages database connections
2. **Global Caching**: Caches query results at the edge
3. **Query Performance**: Reduces database load and latency

## Why You DON'T Need It for Local Development

### Direct Connection is Simpler

For local development, you can connect directly to Supabase:

```bash
DATABASE_URL="${SUPABASE_DIRECT_URL}"
```

**Benefits:**
- ✅ Zero additional setup
- ✅ No extra service to configure
- ✅ Direct connection is faster for local development
- ✅ Easier debugging
- ✅ Free (no Prisma Accelerate costs)

### Supabase Already Provides Pooling

Supabase includes PgBouncer (connection pooler) for free:

```bash
# Supabase Pooler URL (includes connection pooling)
SUPABASE_DATABASE_URL="postgresql://postgres.xxxxx:[PASSWORD]@aws-0-region.pooler.supabase.com:6543/postgres"
```

This is sufficient for most applications.

## Current Application Configuration

The application's Prisma schema supports both modes:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")      // Can be Accelerate or direct connection
  directUrl = env("SUPABASE_DIRECT_URL") // Direct connection for migrations
}
```

### For Local Development

Set `DATABASE_URL` to the direct Supabase connection:

```bash
# .env.local
DATABASE_URL="${SUPABASE_DIRECT_URL}"
```

The app will work perfectly without Prisma Accelerate.

### For Production (Basic)

Use Supabase's pooler:

```bash
# .env (Production)
DATABASE_URL="${SUPABASE_DATABASE_URL}"  # Uses pooler on port 6543
```

### For Production (High Traffic)

Use Prisma Accelerate:

```bash
# .env (Production with Accelerate)
DATABASE_URL="prisma://accelerate.prisma-data.net/?api_key=xxxxx"
```

## When to Use Prisma Accelerate

### Consider Prisma Accelerate if:

- ✅ You have **global users** (multi-region deployment)
- ✅ You have **high traffic** (1000+ req/min)
- ✅ You need **query caching** at the edge
- ✅ You have **serverless functions** (Vercel, AWS Lambda)
- ✅ You want to **minimize database connections** in serverless environments

### Skip Prisma Accelerate if:

- ❌ Local development
- ❌ Low traffic (<100 req/min)
- ❌ Single-region deployment
- ❌ Budget constraints
- ❌ Supabase pooler is sufficient

## How to Set Up Prisma Accelerate (Optional)

If you decide you need Prisma Accelerate for production:

### Step 1: Create Prisma Cloud Account

1. Go to [console.prisma.io](https://console.prisma.io)
2. Sign up with GitHub (recommended)
3. Create a new project

### Step 2: Enable Accelerate

1. In Prisma Cloud Console, go to your project
2. Click **"Enable Accelerate"**
3. Choose your plan:
   - **Free**: 1M requests/month
   - **Starter**: $29/month - 10M requests/month
   - **Pro**: Custom pricing

### Step 3: Configure Database Connection

1. Click **"Configure"** in Accelerate settings
2. Enter your Supabase **Direct URL**:
   ```
   postgresql://postgres:[PASSWORD]@db.xxxxx.supabase.co:5432/postgres
   ```
3. Choose your cache strategy (TTL, SWR, etc.)
4. Click **"Generate API Key"**

### Step 4: Get Your Accelerate URL

You'll receive a connection string like:

```
prisma://accelerate.prisma-data.net/?api_key=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Step 5: Update Environment Variables

**For Production:**

```bash
# .env (Production)
DATABASE_URL="prisma://accelerate.prisma-data.net/?api_key=eyJhbGci..."
SUPABASE_DIRECT_URL="postgresql://postgres:[PASSWORD]@db.xxxxx.supabase.co:5432/postgres"
```

**Keep Local Development Simple:**

```bash
# .env.local (Local)
DATABASE_URL="${SUPABASE_DIRECT_URL}"
```

### Step 6: Update Prisma Client (Already Done)

The application already uses the Accelerate extension:

```typescript
// src/prisma/db.ts
import { withAccelerate } from "@prisma/extension-accelerate";

const createPrismaClient = () => {
  return new PrismaClient().$extends(withAccelerate());
};
```

No code changes needed!

### Step 7: Deploy

Deploy your application with the new `DATABASE_URL` environment variable.

## Performance Comparison

### Direct Connection (Local Dev)

```
Query Time: ~50ms (no caching)
Connection: Direct to Supabase
Best for: Local development, debugging
```

### Supabase Pooler (Production Basic)

```
Query Time: ~50ms (no caching)
Connection: Pooled via PgBouncer
Best for: Low-medium traffic, single region
```

### Prisma Accelerate (Production Advanced)

```
Query Time: ~5-10ms (with cache hit)
Connection: Global edge caching
Best for: High traffic, multi-region, serverless
```

## Cost Analysis

### Direct Connection + Supabase Pooler (Current Setup)

| Component | Cost |
|-----------|------|
| Supabase Free Tier | $0/month (up to 500MB DB) |
| Supabase Pro | $25/month (8GB DB, 100GB bandwidth) |
| Prisma Accelerate | $0/month (not used) |
| **Total** | **$0-25/month** |

### With Prisma Accelerate

| Component | Cost |
|-----------|------|
| Supabase Free Tier | $0/month |
| Supabase Pro | $25/month |
| Prisma Accelerate Free | $0/month (1M requests) |
| Prisma Accelerate Starter | $29/month (10M requests) |
| **Total** | **$25-54/month** |

## Recommendation for This Project

### Development Environment

**Use Direct Connection**

```bash
DATABASE_URL="${SUPABASE_DIRECT_URL}"
```

**Why:**
- Simplest setup
- No extra costs
- Easier debugging
- Sufficient for local testing

### Production Environment (Starting Out)

**Use Supabase Pooler**

```bash
DATABASE_URL="${SUPABASE_DATABASE_URL}"  # Port 6543 pooler
```

**Why:**
- Free connection pooling
- Handles 100-500 concurrent connections
- Sufficient for most applications
- No additional cost

### Production Environment (High Scale)

**Use Prisma Accelerate**

```bash
DATABASE_URL="prisma://accelerate.prisma-data.net/?api_key=..."
```

**Why:**
- Global caching reduces latency
- Better for serverless (Vercel Functions)
- Handles massive scale
- Worth the cost at high traffic

## Migration Path

You can migrate from direct connection → pooler → Accelerate as you scale:

1. **Week 1-4** (Local Dev): Direct connection
2. **Month 1-3** (Launch): Supabase pooler
3. **Month 3+** (Scale): Evaluate Prisma Accelerate based on traffic

## Summary

| Use Case | Recommended Setup | DATABASE_URL |
|----------|------------------|--------------|
| Local Development | Direct Connection | `${SUPABASE_DIRECT_URL}` |
| Production (Low Traffic) | Supabase Pooler | `${SUPABASE_DATABASE_URL}` |
| Production (High Traffic) | Prisma Accelerate | `prisma://accelerate...` |

## Questions?

### Do I need to change code to switch?

No! Just change the `DATABASE_URL` environment variable. The application already supports all three modes.

### Can I use Accelerate for local development?

Yes, but it's not recommended. It adds complexity and latency for local development.

### What if I'm not sure?

Start with **direct connection** for local dev. Deploy to production with **Supabase pooler**. Add Prisma Accelerate only when you see performance issues.

### How do I know if I need Accelerate?

Monitor these metrics:
- **Response time** > 500ms consistently
- **Database connections** > 100 concurrent
- **Traffic** > 1000 req/min
- **Global users** across multiple regions

If you see these, consider Prisma Accelerate.

---

## Further Reading

- [Prisma Accelerate Documentation](https://www.prisma.io/docs/accelerate)
- [Supabase Connection Pooling](https://supabase.com/docs/guides/database/connecting-to-postgres#connection-pooler)
- [Prisma Connection Management](https://www.prisma.io/docs/guides/performance-and-optimization/connection-management)

