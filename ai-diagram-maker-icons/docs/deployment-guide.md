# Deployment Guide for icons.aidiagrammaker.com

## Overview

This guide covers deploying your icon service to Vercel with optimized CDN delivery for custom icons hosted at `icons.aidiagrammaker.com`.

## Architecture

### Icon Sources

1. **Terrastruct Icons** (External CDN)
   - Hosted on: `icons.terrastruct.com`
   - Metadata only stored locally
   - No bandwidth cost to your Vercel deployment

2. **Custom Icons** (Local CDN via Vercel)
   - Stored in: `public/icons/`
   - Served via: Vercel Edge Network (150+ locations)
   - Automatically cached and distributed globally

### URL Structure

```
Domain: icons.aidiagrammaker.com

Static Icons (CDN):
├── /icons/aws/ec2-instance.svg
├── /icons/tech/postgresql.svg
└── /icons/arrows/arrow-right-curved.svg

API Endpoints:
├── POST /api/icons/search
├── GET  /api/icons/{icon-id}
├── GET  /api/icons/category/{category}?subcategory=database
└── GET  /api/categories
```

## Pre-Deployment Setup

### 1. Add Custom Icons

Add your icon files to the appropriate category directory:

```bash
# Example directory structure
public/icons/
├── aws/
│   ├── ec2-instance.svg
│   ├── lambda.svg
│   └── s3-bucket.svg
├── tech/
│   ├── postgresql.svg
│   ├── mongodb.svg
│   └── react.svg
└── arrows/
    ├── arrow-right.svg
    └── arrow-curved.svg
```

### 2. Sync Metadata

Run the sync script to generate/update metadata:

```bash
npm run sync:custom
```

This will:
- Scan `public/icons/` directory
- Generate metadata for new icons
- Update `data/icons-custom.json`
- Validate icon files and metadata

### 3. Build and Test Locally

```bash
# Type check
npm run type-check

# Run tests
npm test

# Build for production
npm run build

# Test production build locally
npm start
```

## Vercel Deployment

### Step 1: Install Vercel CLI

```bash
npm i -g vercel
```

### Step 2: Login to Vercel

```bash
vercel login
```

### Step 3: Deploy

```bash
# Preview deployment
vercel

# Production deployment
vercel --prod
```

### Step 4: Configure Custom Domain

1. Go to your project settings in Vercel dashboard
2. Navigate to **Domains**
3. Add `icons.aidiagrammaker.com`
4. Follow DNS configuration instructions:

```
Type: CNAME
Name: icons
Value: cname.vercel-dns.com
```

### Step 5: Set Environment Variables

In Vercel dashboard, add:

```env
# API Authentication
API_KEY_HASH=<your-hashed-api-key>

# AI Services (for metadata generation)
ANTHROPIC_API_KEY=<your-anthropic-key>
OPENAI_API_KEY=<your-openai-key>
```

## CDN Configuration

### Automatic Optimizations (Already Configured)

Your `next.config.js` and `vercel.json` are already configured with:

1. **Aggressive Caching**
   ```
   Cache-Control: public, max-age=31536000, immutable
   ```
   - Icons cached for 1 year
   - Immutable flag prevents revalidation

2. **CORS Headers**
   ```
   Access-Control-Allow-Origin: *
   ```
   - Icons accessible from any domain
   - Required for cross-origin diagram apps

3. **Compression**
   ```
   compress: true
   ```
   - Automatic gzip/brotli compression
   - Reduces bandwidth by 70-90% for SVGs

4. **Edge Network**
   - All static assets automatically distributed
   - 150+ global edge locations
   - ~50ms response time globally

### Cache Invalidation

When you deploy new versions:

1. **Vercel automatically invalidates** old caches
2. New deployment = new immutable URLs
3. No manual cache clearing needed

## Performance Optimization

### 1. Image Formats

For PNG/JPG icons, consider converting to SVG or WebP:

```bash
# Install sharp for image optimization
npm install sharp --save-dev
```

### 2. SVG Optimization

Optimize SVG files before adding:

```bash
# Install SVGO
npm install -g svgo

# Optimize SVGs
svgo public/icons/**/*.svg
```

### 3. Bundle Size

Monitor your bundle:

```bash
npm run build

# Check .next/server output
```

## Monitoring

### Vercel Analytics

Enable in Vercel dashboard:
1. Go to **Analytics**
2. Enable **Web Analytics**
3. Enable **Speed Insights**

### Custom Monitoring

Add to your API endpoints:

```typescript
// Track response times
console.log(`[PERFORMANCE] Icon search took ${duration}ms`);
```

View logs in Vercel dashboard or use:

```bash
vercel logs
```

## Scaling Considerations

### Current Setup (Good for Most Use Cases)

- ✅ Serverless Functions (auto-scaling)
- ✅ Edge Network CDN (global distribution)
- ✅ Aggressive caching (minimal origin hits)
- ✅ No database (JSON files, fast reads)

### When to Consider Upgrades

Consider upgrading if you experience:

1. **>10GB bandwidth/month on icons**
   - Consider: Cloudflare R2 + CDN (no egress fees)
   - Cost: ~$0.015/GB storage, $0 egress

2. **>100k API requests/day**
   - Consider: Vercel Pro plan ($20/month)
   - Includes: More generous limits

3. **Need for analytics/logging**
   - Consider: Add Vercel Analytics
   - Or integrate: PostHog, Mixpanel

4. **Very large icon library (>10k icons)**
   - Consider: Move to database (Vercel Postgres)
   - Or: Use search service (Algolia, Meilisearch)

## Backup and Recovery

### Backup Data

Your critical data is in Git:
- `data/icons-custom.json` - metadata
- `public/icons/` - icon files

Ensure both are committed:

```bash
git add data/icons-custom.json
git add public/icons/
git commit -m "Update custom icons"
git push
```

### Disaster Recovery

If deployment fails:

```bash
# Rollback to previous deployment
vercel rollback

# Or redeploy from specific commit
git checkout <commit-hash>
vercel --prod
```

## Testing Production

### Health Check

```bash
curl https://icons.aidiagrammaker.com/api/health
```

### Icon Access

```bash
# Direct icon access (should be cached)
curl -I https://icons.aidiagrammaker.com/icons/tech/postgresql.svg

# Should show:
# Cache-Control: public, max-age=31536000, immutable
# X-Vercel-Cache: HIT (after first request)
```

### API Test

```bash
# Search icons
curl -X POST https://icons.aidiagrammaker.com/api/icons/search \
  -H "x-api-key: your-api-key" \
  -H "Content-Type: application/json" \
  -d '{"query": "database", "limit": 5}'

# Get category
curl -X GET https://icons.aidiagrammaker.com/api/icons/category/tech \
  -H "x-api-key: your-api-key"
```

## Continuous Deployment

### GitHub Integration

1. Connect repository to Vercel
2. Every push to `main` = production deployment
3. Every PR = preview deployment

### Automated Workflow

```yaml
# .github/workflows/deploy.yml (optional)
name: Deploy to Vercel

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run build
      - run: npm test
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
```

## Troubleshooting

### Icons Not Loading

1. **Check file exists**
   ```bash
   ls -la public/icons/tech/postgresql.svg
   ```

2. **Verify metadata**
   ```bash
   cat data/icons-custom.json | grep postgresql
   ```

3. **Check deployment**
   ```bash
   vercel ls
   ```

### Slow Response Times

1. **Check Vercel region**
   - Ensure `"regions": ["iad1"]` is appropriate
   - Consider multi-region for global users

2. **Check cache headers**
   ```bash
   curl -I https://icons.aidiagrammaker.com/icons/tech/postgresql.svg
   ```

3. **Monitor function execution**
   ```bash
   vercel logs --follow
   ```

### Build Failures

1. **Check TypeScript errors**
   ```bash
   npm run type-check
   ```

2. **Check build locally**
   ```bash
   npm run build
   ```

3. **View build logs**
   ```bash
   vercel logs --build
   ```

## Cost Estimation

### Vercel Free Tier (Hobby)
- ✅ Unlimited deployments
- ✅ 100GB bandwidth/month
- ✅ Serverless function execution
- ✅ Edge Network CDN
- ❌ No commercial use

### Vercel Pro ($20/month)
- ✅ Commercial use
- ✅ 1TB bandwidth/month
- ✅ Advanced analytics
- ✅ Team collaboration

### Estimated Costs (Pro Plan)

For **10,000 API requests/day** with **1,000 icon downloads/day**:

- Function executions: ~300k/month = $0 (within limits)
- Bandwidth: ~50GB/month = $0 (within 1TB limit)
- **Total: $20/month (Pro plan)**

## Next Steps

1. ✅ Deploy to Vercel
2. ✅ Configure `icons.aidiagrammaker.com` domain
3. ✅ Test icon delivery and caching
4. ✅ Monitor performance and costs
5. 📝 Document API for consumers
6. 📝 Create integration guides for diagram apps

## Support

- Vercel Docs: https://vercel.com/docs
- Next.js Docs: https://nextjs.org/docs
- Project Issues: [Your GitHub Issues URL]
