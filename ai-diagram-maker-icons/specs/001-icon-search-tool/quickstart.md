# Quickstart Guide: Icon Search Tool

**Last Updated**: February 1, 2026  
**Target Audience**: Developers setting up the Icon Search Tool for development

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v20.x or later (LTS recommended)
- **npm**: v10.x or later (comes with Node.js)
- **Git**: For version control
- **Code editor**: VS Code recommended (with TypeScript support)

---

## Initial Setup

### 1. Clone Repository

```bash
# Clone the AI Diagram Maker monorepo
git clone https://github.com/your-org/ai-diagram-maker.git
cd ai-diagram-maker/ai-diagram-maker-icons

# Checkout the feature branch
git checkout 001-icon-search-tool
```

### 2. Install Dependencies

```bash
# Install all npm packages
npm install

# This installs:
# - Next.js 15+ (App Router)
# - React 19+
# - TypeScript
# - Shadcn UI components
# - Tailwind CSS
# - Zod (validation)
# - Testing libraries (Vitest, Playwright)
```

### 3. Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env.local

# Edit .env.local with your settings
```

**Required Environment Variables**:

```bash
# .env.local

# API Authentication
API_KEY=your-secret-api-key-here

# Application Settings
NODE_ENV=development
PORT=3000

# Icon Sources (optional)
TERRASTRUCT_ICONS_URL=https://icons.terrastruct.com
```

**Security Note**: Never commit `.env.local` to version control. It's already in `.gitignore`.

### 4. Initialize Data Files

```bash
# Create data directory
mkdir -p data

# Create empty icon data files (separate file per source)
echo '{"version":"1.0","source":"terrastruct","generatedAt":"'$(date -u +"%Y-%m-%dT%H:%M:%SZ")'","iconCount":0,"icons":[]}' > data/icons-terrastruct.json
echo '{"version":"1.0","source":"custom","generatedAt":"'$(date -u +"%Y-%m-%dT%H:%M:%SZ")'","iconCount":0,"icons":[]}' > data/icons-custom.json

# Create empty categories file (aggregated from all sources)
echo '{"version":"1.0","categories":[]}' > data/categories.json
```

**Note**: We use separate files per icon source (`icons-{source}.json`) for easier import management and better version control. See `storage-strategy-analysis.md` for detailed rationale.

---

## Running the Application

### Development Server

```bash
# Start Next.js development server
npm run dev

# Server starts at http://localhost:3000
# API endpoints available at http://localhost:3000/api
```

**Development Features**:
- Hot module reloading (HMR)
- Fast refresh for React components
- TypeScript type checking on save
- Automatic port allocation if 3000 is busy

### Production Build

```bash
# Build optimized production bundle
npm run build

# Start production server
npm start
```

---

## Testing API Endpoints

### Using curl

**Search Icons** (POST method):
```bash
curl -X POST \
  -H "x-api-key: your-secret-api-key-here" \
  -H "Content-Type: application/json" \
  -d '{"query":"database","limit":5}' \
  "http://localhost:3000/api/icons/search"
```

**Search with Filters**:
```bash
curl -X POST \
  -H "x-api-key: your-secret-api-key-here" \
  -H "Content-Type: application/json" \
  -d '{"query":"cloud storage","category":"cloud","source":"terrastruct","limit":10}' \
  "http://localhost:3000/api/icons/search"
```

**Get Icon by ID**:
```bash
curl -H "x-api-key: your-secret-api-key-here" \
  "http://localhost:3000/api/icons/terrastruct-database-postgres-7f3a91"
```

**List Categories**:
```bash
curl -H "x-api-key: your-secret-api-key-here" \
  "http://localhost:3000/api/categories"
```

### Using Postman or Insomnia

1. Import the OpenAPI spec: `specs/001-icon-search-tool/contracts/openapi.yaml`
2. Set the `x-api-key` header in your environment
3. Test all endpoints interactively

---

## Importing Icons

### Import Terrastruct Icons

```bash
# Run the Terrastruct import script
npm run import:terrastruct

# This will:
# 1. Scrape icons.terrastruct.com
# 2. Generate metadata using AI (Claude)
# 3. Update data/icons.json
# 4. Rebuild categories.json
```

**Script Location**: `scripts/import-terrastruct.ts`

**Expected Output**:
```
Fetching Terrastruct icon list...
Found 523 icons
Generating metadata for icon 1/523: database.svg
...
Import complete: 523 icons added
Updated categories: database (42), server (38), cloud (55), ...
Saved to data/icons.json
```

### Import Custom Icons

```bash
# Add custom SVG icons to the directory
mkdir -p public/icons/custom
cp /path/to/your-icons/*.svg public/icons/custom/

# Run the custom icon import script
npm run import:custom

# This will:
# 1. Scan public/icons/custom/ directory
# 2. Generate metadata (AI-based or manual)
# 3. Update data/icons.json
```

**Manual Metadata** (optional):

Create `public/icons/custom/metadata.json`:
```json
{
  "my-custom-icon.svg": {
    "name": "Custom Brand Icon",
    "keywords": ["brand", "logo", "custom"],
    "category": "business"
  }
}
```

---

## Project Structure

```
ai-diagram-maker-icons/
├── app/                    # Next.js App Router
│   ├── api/                # API routes (backend)
│   │   ├── icons/
│   │   │   ├── route.ts    # GET /api/icons (search)
│   │   │   └── [id]/
│   │   │       └── route.ts # GET /api/icons/:id
│   │   └── categories/
│   │       └── route.ts    # GET /api/categories
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Home page
│
├── lib/                    # Shared code
│   ├── services/           # Business logic
│   │   ├── icon-search.ts  # Search service
│   │   └── icon-storage.ts # Data access
│   ├── types/              # TypeScript types
│   └── utils/              # Helper functions
│       └── search-index.ts # In-memory index
│
├── scripts/                # Admin scripts
│   ├── import-terrastruct.ts
│   └── import-custom.ts
│
├── data/                   # JSON data storage
│   ├── icons-terrastruct.json  # Terrastruct icons (~500)
│   ├── icons-custom.json       # Custom branded icons
│   └── categories.json         # Category index (aggregated)
│
├── public/
│   └── icons/              # Locally hosted icons
│       └── custom/         # Custom branded icons
│
├── tests/                  # Test files
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
└── docs/                   # Documentation
```

---

## Running Tests

### Unit Tests

```bash
# Run unit tests with Vitest
npm test

# Run with coverage
npm run test:coverage

# Watch mode (re-run on file changes)
npm run test:watch
```

**Test Locations**:
- `tests/unit/` - Unit tests for services, utils
- Example: `tests/unit/search-index.test.ts`

### Integration Tests

```bash
# Run integration tests
npm run test:integration
```

**Test Locations**:
- `tests/integration/` - API endpoint tests
- Example: `tests/integration/api-icons.test.ts`

### E2E Tests

```bash
# Install Playwright browsers (first time only)
npx playwright install

# Run E2E tests
npm run test:e2e

# Run with UI (visual test runner)
npm run test:e2e:ui
```

**Test Locations**:
- `tests/e2e/` - End-to-end workflow tests

---

## Common Development Tasks

### Add a New Icon Category

1. Update `lib/types/icon.ts` with new category enum value
2. Run import scripts to categorize icons
3. Verify in `data/categories.json`

### Update Search Algorithm

1. Edit `lib/utils/search-index.ts`
2. Update ranking logic in `rankResults()` function
3. Run tests: `npm run test:unit -- search-index.test.ts`

### Add New API Endpoint

1. Create route file: `app/api/[endpoint]/route.ts`
2. Implement GET/POST handlers
3. Add validation with Zod
4. Update OpenAPI spec: `specs/001-icon-search-tool/contracts/openapi.yaml`
5. Add integration test

### Rebuild Search Index

The search index is built automatically at application startup. To force a rebuild:

```bash
# Restart the development server
npm run dev
```

Or programmatically:
```typescript
// lib/services/icon-search.ts
import { rebuildSearchIndex } from '@/lib/utils/search-index'

await rebuildSearchIndex()
```

---

## Troubleshooting

### Issue: "API key authentication failed"

**Cause**: Missing or invalid `x-api-key` header

**Solution**:
1. Check `.env.local` has `API_KEY` set
2. Restart dev server after changing env vars
3. Verify header in API requests

### Issue: "No icons found" (empty search results)

**Cause**: Icon data files are empty or not loaded

**Solution**:
1. Run icon import script: `npm run import:terrastruct`
2. Verify `data/icons-terrastruct.json` and/or `data/icons-custom.json` contain icons
3. Check server logs for loading errors from any source file

### Issue: "Search is slow" (>10ms response time)

**Cause**: Search index not built or inefficient algorithm

**Solution**:
1. Verify index is built at startup (check logs)
2. Ensure `data/icons.json` is not too large (>10,000 icons)
3. Profile with `console.time()` to identify bottleneck

### Issue: TypeScript errors in IDE

**Cause**: Type definitions not loaded

**Solution**:
```bash
# Restart TypeScript server in VS Code
Cmd+Shift+P → "TypeScript: Restart TS Server"

# Or reinstall dependencies
rm -rf node_modules
npm install
```

### Issue: "Port 3000 already in use"

**Solution**:
```bash
# Use a different port
PORT=3001 npm run dev

# Or kill the process using port 3000
lsof -ti:3000 | xargs kill
```

---

## Development Workflow

### Typical Development Cycle

1. **Start dev server**: `npm run dev`
2. **Make code changes**: Edit files in `app/`, `lib/`, etc.
3. **Test changes**: Manually test via curl or browser
4. **Run tests**: `npm test` (unit tests)
5. **Commit changes**: Follow conventional commits format
   ```bash
   git add .
   git commit -m "feat(search): add synonym matching"
   ```
6. **Push to branch**: `git push origin 001-icon-search-tool`

### Code Quality Checks

Before committing, run:

```bash
# Linting
npm run lint

# Type checking
npm run type-check

# Format code
npm run format

# Run all checks
npm run check:all
```

---

## Next Steps

### Immediate Tasks

1. ✅ Set up development environment
2. ⬜ Run Terrastruct icon import
3. ⬜ Test all API endpoints
4. ⬜ Add unit tests for search service
5. ⬜ Deploy to staging environment

### Learning Resources

- **Next.js 15 Docs**: https://nextjs.org/docs
- **TypeScript Handbook**: https://www.typescriptlang.org/docs/
- **Shadcn UI**: https://ui.shadcn.com/
- **Tailwind CSS**: https://tailwindcss.com/docs
- **Vitest**: https://vitest.dev/

### Documentation

- **API Documentation**: `docs/api.md`
- **Architecture Overview**: `docs/architecture.md`
- **Deployment Guide**: `docs/deployment.md`
- **Constitution**: `.specify/memory/constitution.md`

---

## Getting Help

### Internal Resources

- **Project Constitution**: `.specify/memory/constitution.md` (coding standards)
- **Feature Spec**: `specs/001-icon-search-tool/spec.md`
- **Implementation Plan**: `specs/001-icon-search-tool/plan.md`
- **Data Model**: `specs/001-icon-search-tool/data-model.md`

### Contact

- **Maintainer**: Raja
- **Repository**: ai-diagram-maker-icons
- **Branch**: 001-icon-search-tool

---

**You're all set!** 🚀

Start the development server with `npm run dev` and begin building the Icon Search Tool.
