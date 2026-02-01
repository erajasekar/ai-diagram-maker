# Icon Search Tool

A fast, searchable REST API for discovering icons based on keyword queries. Built with Next.js 15, TypeScript, and Tailwind CSS.

## Features

- **Fast Search API**: Sub-10ms search response times using in-memory indexing
- **Multiple Icon Sources**: Support for Terrastruct icons and custom icons
- **AI-Powered Metadata**: Automatic keyword and category generation
- **RESTful API**: Three endpoints for search, retrieval, and category listing
- **Type-Safe**: Full TypeScript support with Zod validation

## Quick Start

### Prerequisites

- Node.js v20.x or later
- npm v10.x or later

### Installation

```bash
# Install dependencies
npm install

# Create environment variables
cp .env.example .env.local
# Edit .env.local and set your API_KEY

# Run development server
npm run dev
```

The application will be available at `http://localhost:3000`.

### Import Icons

Before using the search API, you need to populate the icon library:

```bash
# Import Terrastruct icons
npm run import:terrastruct

# Import custom icons (add SVG files to public/icons/custom/ first)
npm run import:custom
```

## Project Structure

```
ai-diagram-maker-icons/
├── app/                    # Next.js App Router
│   ├── api/                # API routes
│   ├── layout.tsx          # Root layout
│   └── page.tsx            # Home page
├── lib/                    # Shared code
│   ├── config/             # Configuration
│   ├── services/           # Business logic
│   ├── types/              # TypeScript types
│   └── utils/              # Helper functions
├── scripts/                # Import scripts
│   ├── import-terrastruct.ts
│   ├── import-custom.ts
│   └── lib/                # Script utilities
├── data/                   # JSON data storage
│   ├── icons-terrastruct.json
│   ├── icons-custom.json
│   └── categories.json
└── public/
    └── icons/
        └── custom/         # Custom icon files
```

## API Endpoints

### Search Icons

```bash
POST /api/icons/search
Content-Type: application/json
x-api-key: your-api-key

{
  "query": "database",
  "category": "database",
  "limit": 10
}
```

### Get Icon by ID

```bash
GET /api/icons/{id}
x-api-key: your-api-key
```

### List Categories

```bash
GET /api/categories
x-api-key: your-api-key
```

## Development

```bash
# Run development server
npm run dev

# Type checking
npm run type-check

# Build for production
npm run build

# Start production server
npm start
```

## Documentation

- **Feature Specification**: `specs/001-icon-search-tool/spec.md`
- **Implementation Plan**: `specs/001-icon-search-tool/plan.md`
- **API Documentation**: `specs/001-icon-search-tool/contracts/openapi.yaml`
- **Quickstart Guide**: `specs/001-icon-search-tool/quickstart.md`

## Implementation Status

### ✅ Completed (Phases 1-3)

- [X] **Phase 1**: Project initialization and setup
- [X] **Phase 2**: Core infrastructure (types, utilities, config)
- [X] **Phase 3**: Icon import pipeline (scripts and metadata generation)

### ⏳ Remaining

- [ ] **Phase 4**: Search API implementation (T027-T035)
- [ ] **Phase 5**: Icon retrieval by ID (T036-T041)
- [ ] **Phase 6**: Polish and deployment (T042-T054)

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **UI Components**: Shadcn UI
- **Storage**: JSON files (no database)

## License

Proprietary - AI Diagram Maker
