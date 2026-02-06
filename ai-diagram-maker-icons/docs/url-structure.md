# URL Structure and Directory Organization

## Domain
`icons.aidiagrammaker.com`

## URL Patterns

### 1. Direct Icon Access (CDN-served)
```
https://icons.aidiagrammaker.com/icons/{category}/{filename}.svg
```

**Examples:**
- `https://icons.aidiagrammaker.com/icons/aws/ec2-instance.svg`
- `https://icons.aidiagrammaker.com/icons/tech/postgresql.svg`
- `https://icons.aidiagrammaker.com/icons/arrows/arrow-right-curved.svg`

### 2. API Endpoints

#### Search Icons
```
POST https://icons.aidiagrammaker.com/api/icons/search
Content-Type: application/json
x-api-key: {your-api-key}

{
  "query": "database",
  "category": "tech",
  "limit": 20
}
```

#### Get Icon by ID
```
GET https://icons.aidiagrammaker.com/api/icons/{icon-id}
x-api-key: {your-api-key}
```

#### List Categories
```
GET https://icons.aidiagrammaker.com/api/categories
x-api-key: {your-api-key}
```

#### Get Icons by Category
```
GET https://icons.aidiagrammaker.com/api/icons/category/{category-name}
x-api-key: {your-api-key}
```

## Categories

Based on `lib/types/icon.ts`:

1. **arrows** - Arrow graphics for diagrams
2. **aws** - Amazon Web Services icons
3. **azure** - Microsoft Azure icons
4. **dev** - Development tools and utilities
5. **emotions** - Emotion and face icons
6. **essentials** - Essential UI elements and shapes
7. **gcp** - Google Cloud Platform icons
8. **icons** - Generic/uncategorized icons
9. **images** - General images
10. **infra** - Infrastructure icons
11. **social** - Social media platform icons
12. **tech** - Technology, databases, frameworks

## Directory Structure

```
public/
└── icons/
    ├── aws/
    │   ├── ec2-instance.svg
    │   ├── lambda.svg
    │   ├── s3-bucket.svg
    │   └── rds.svg
    ├── azure/
    │   ├── virtual-machine.svg
    │   └── blob-storage.svg
    ├── gcp/
    │   ├── compute-engine.svg
    │   └── cloud-storage.svg
    ├── tech/
    │   ├── postgresql.svg
    │   ├── mongodb.svg
    │   ├── redis.svg
    │   ├── typescript.svg
    │   ├── python.svg
    │   └── react.svg
    ├── arrows/
    │   ├── arrow-right.svg
    │   ├── arrow-curved.svg
    │   └── arrow-dashed.svg
    ├── essentials/
    │   ├── circle.svg
    │   ├── square.svg
    │   └── star.svg
    ├── social/
    │   └── github.svg
    ├── dev/
    │   └── vscode.svg
    ├── emotions/
    │   └── smile.svg
    ├── infra/
    │   └── server.svg
    └── icons/
        └── generic-icon.svg
```

**Note:** Files are placed directly in the category folder. Subcategory is stored in metadata only for filtering/searching.

## Custom Icon URL Format

When creating custom icons, the URL in `icons-custom.json` should be:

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

**Note:** The `subcategory` field is used for filtering and search, but not in the URL path.

## CDN Caching Strategy

All icons in `/public/icons/` will be:
- Served via Vercel Edge Network (150+ global locations)
- Cached with `Cache-Control: public, max-age=31536000, immutable`
- Automatically distributed to nearest edge location
- Support CORS for cross-origin requests

## File Naming Conventions

### Filename Format
```
{descriptive-name}.svg
```

### Rules
1. Use lowercase with hyphens
2. Be descriptive but concise
3. Avoid special characters
4. Use `.svg` extension for vector graphics

### Examples
- ✅ `postgresql-database.svg`
- ✅ `ec2-instance.svg`
- ✅ `arrow-right-curved.svg`
- ✅ `react-framework.svg`
- ❌ `PostgreSQL_Database.svg` (no uppercase)
- ❌ `ec2 instance.svg` (no spaces)
- ❌ `arrow->.svg` (no special chars)

## Migration Path

### Current State
- Terrastruct icons: Hosted on `icons.terrastruct.com` (external)
- Custom icons: Will be hosted locally in `public/icons/`

### Deployment
1. All static files in `public/icons/` automatically served via Vercel CDN
2. No additional configuration needed for basic CDN
3. Optimizations added via `next.config.js` and `vercel.json`
