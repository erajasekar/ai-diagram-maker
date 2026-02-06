# Quick Reference Guide

## Domain
`icons.aidiagrammaker.com`

## Directory Structure for Custom Icons

```bash
public/icons/{category}/{filename}.svg
```

### Example
```bash
public/icons/tech/postgresql.svg
→ URL: https://icons.aidiagrammaker.com/icons/tech/postgresql.svg
```

## Categories

| Category | Description | Example Icons |
|----------|-------------|--------------|
| `aws` | Amazon Web Services | ec2-instance.svg, lambda.svg, s3-bucket.svg, rds.svg |
| `azure` | Microsoft Azure | virtual-machine.svg, blob-storage.svg |
| `gcp` | Google Cloud Platform | compute-engine.svg, cloud-storage.svg |
| `tech` | Technology & Tools | postgresql.svg, mongodb.svg, redis.svg, react.svg |
| `arrows` | Arrow Graphics | arrow-right.svg, arrow-curved.svg, arrow-dashed.svg |
| `essentials` | Essential UI Elements | circle.svg, square.svg, star.svg |
| `social` | Social Media | github.svg, twitter.svg, linkedin.svg |
| `dev` | Development Tools | vscode.svg, docker.svg, git.svg |
| `emotions` | Emotion Icons | smile.svg, happy.svg, sad.svg |
| `infra` | Infrastructure | server.svg, network.svg, firewall.svg |
| `icons` | Generic/Misc | generic-icon.svg |
| `images` | General Images | placeholder.svg |

**Note:** Icons are organized by category only. Subcategory info is in metadata for filtering.

## Common Commands

### Add New Icons
```bash
# 1. Add SVG file to category directory
cp my-icon.svg public/icons/tech/

# 2. Sync metadata
npm run sync:custom

# 3. Commit changes
git add public/icons/ data/icons-custom.json
git commit -m "Add new tech icon"
```

### Deploy
```bash
# Preview
vercel

# Production
vercel --prod
```

### Test Locally
```bash
npm run dev
# Visit: http://localhost:3000/icons/tech/postgresql.svg
```

## API Endpoints

### Search Icons
```bash
POST /api/icons/search
Headers: x-api-key: your-key
Body: {
  "query": "database",
  "category": "tech",
  "limit": 10
}
```

### Get by Category
```bash
GET /api/icons/category/tech?subcategory=database&limit=50
Headers: x-api-key: your-key
```

### Get by ID
```bash
GET /api/icons/custom-postgresql-a1b2c3
Headers: x-api-key: your-key
```

### List Categories
```bash
GET /api/categories
Headers: x-api-key: your-key
```

## Icon Naming Conventions

### File Names
- ✅ `postgresql-database.svg`
- ✅ `ec2-instance.svg`
- ✅ `curved-arrow-right.svg`
- ❌ `PostgreSQL Database.svg`
- ❌ `ec2 instance.svg`

### Rules
1. Lowercase only
2. Hyphens for spaces
3. Descriptive but concise
4. No special characters

## URL Examples

### Direct Access (Fast CDN)
```
https://icons.aidiagrammaker.com/icons/aws/ec2-instance.svg
https://icons.aidiagrammaker.com/icons/tech/postgresql.svg
https://icons.aidiagrammaker.com/icons/arrows/arrow-right-curved.svg
```

### API Access (Searchable)
```
https://icons.aidiagrammaker.com/api/icons/search
https://icons.aidiagrammaker.com/api/icons/category/tech
https://icons.aidiagrammaker.com/api/categories
```

## Cache Headers

All icons served with:
```
Cache-Control: public, max-age=31536000, immutable
Access-Control-Allow-Origin: *
```

## Icon Metadata Structure

```json
{
  "id": "custom-postgresql-db-a1b2c3",
  "name": "PostgreSQL Database",
  "keywords": ["database", "postgresql", "sql", "db"],
  "category": "tech",
  "subcategory": "database",
  "storageSource": "local",
  "url": "/icons/tech/postgresql-db.svg",
  "attribution": "AI Diagram Maker",
  "license": "MIT",
  "importedAt": "2026-02-05T12:00:00Z"
}
```

**Note:** `subcategory` is for filtering/search only, not used in URL path.

## Troubleshooting

### Icon Not Found (404)
1. Check file exists: `ls public/icons/tech/postgresql.svg`
2. Run sync: `npm run sync:custom`
3. Check URL matches file structure (no subcategory in path)

### Slow Loading
1. Verify cache headers: `curl -I <icon-url>`
2. Should show: `X-Vercel-Cache: HIT` after first load
3. Check edge location proximity

### API Errors
1. Verify API key in header: `x-api-key`
2. Check endpoint URL
3. View logs: `vercel logs --follow`
