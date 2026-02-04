# Icon Search Tool

A fast, searchable REST API for discovering icons based on multi-word queries. Built for the AI Diagram Maker ecosystem to enable automatic icon insertion in generated diagrams.

## Features

- **Fast Search**: Sub-10ms response time with in-memory search index
- **Rich Metadata**: Keywords, categories, and attribution for every icon
- **Multiple Sources**: Supports Terrastruct icons and custom branded icons
- **RESTful API**: Stateless design with API key authentication
- **Production Ready**: Optimized for Vercel deployment

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn
- API key (set in `.env.local`)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd ai-diagram-maker-icons

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local and add your API_KEY

# Import icon data (required before first run)
npm run import:terrastruct

# Start development server
npm run dev
```

The API will be available at `http://localhost:3000`

### Testing the API

#### Option 1: Using Postman (Recommended)

Import the included Postman collection for easy testing:

```bash
# 1. Import postman-collection.json into Postman
# 2. Import postman-environment.json for local testing
# 3. Select "Icon Search Tool - Local" environment
# 4. Run any request to test

# See POSTMAN-GUIDE.md for detailed instructions
```

#### Option 2: Using curl

```bash
# Search for icons
curl -X POST http://localhost:3000/api/icons/search \
  -H "x-api-key: dev-test-key-12345" \
  -H "Content-Type: application/json" \
  -d '{"query":"database","limit":5}'

# Get icon by ID
curl http://localhost:3000/api/icons/terrastruct-postgresql-c26c23 \
  -H "x-api-key: dev-test-key-12345"

# List all categories
curl http://localhost:3000/api/categories \
  -H "x-api-key: dev-test-key-12345"

# Health check (no auth required)
curl http://localhost:3000/api/health
```

#### Option 3: Using test script

```bash
# Automated testing script
./test-api.sh
```

## API Endpoints

### Search Icons
**POST** `/api/icons/search`

Search for icons by keywords with optional filters.

**Request Body:**
```json
{
  "query": "database server",
  "category": "database",  // optional
  "source": "terrastruct", // optional
  "limit": 10,             // optional, default 20
  "offset": 0              // optional, default 0
}
```

**Response:**
```json
{
  "icons": [...],
  "total": 42,
  "query": "database server",
  "took": 3.2
}
```

### Get Icon by ID
**GET** `/api/icons/{id}`

Retrieve a specific icon's metadata.

**Response:**
```json
{
  "id": "terrastruct-database-postgres-7f3a91",
  "name": "PostgreSQL Database",
  "keywords": ["database", "db", "postgres"],
  "category": "database",
  "storageSource": "terrastruct",
  "url": "https://icons.terrastruct.com/dev/postgresql.svg",
  "attribution": "Terrastruct",
  "license": "MIT",
  "importedAt": "2026-02-01T10:30:00Z"
}
```

### List Categories
**GET** `/api/categories`

Get all icon categories with counts.

**Response:**
```json
{
  "categories": [
    {
      "id": "database",
      "name": "Database",
      "iconCount": 42
    }
  ],
  "total": 8
}
```

### Health Check
**GET** `/api/health`

Check API health status (no authentication required).

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-02-01T12:00:00Z",
  "uptime": 12345,
  "icons": {
    "total": 523,
    "lastIndexed": "2026-02-01T11:00:00Z"
  }
}
```

## Authentication

All API endpoints (except `/api/health`) require an API key passed via the `x-api-key` header:

```bash
curl -H "x-api-key: your-api-key-here" https://icons.aidiagrammaker.com/api/icons/search
```

## Icon Import Scripts

### Import Terrastruct Icons

```bash
# Import with AI-powered metadata generation
npm run import:terrastruct
```

Fetches all icons from [icons.terrastruct.com](https://icons.terrastruct.com) and generates rich metadata using Claude AI.

**Features:**
- 🤖 **AI-Generated Keywords**: Claude (via Vercel AI SDK) creates 3-6 high-quality search terms
- 🔒 **Type-Safe Output**: Structured output with Zod schemas ensures consistent quality
- 📁 **Smart Categorization**: Intelligent category inference from AI-generated keywords
- 🔄 **Graceful Fallback**: Works without API key using rule-based heuristics
- ⚡ **One-Time Processing**: Results cached in JSON files for fast runtime performance

See [LLM Metadata Setup Guide](./docs/SETUP-LLM-METADATA.md) for configuration details.

### Import Custom Icons

```bash
npm run import:custom
```

Scans `public/icons/custom/` directory and generates metadata for custom branded icons.

### Test AI Metadata Generation

```bash
# Test the LLM integration
npm run test:llm
```

Runs sample metadata generation to verify Claude API integration.

## Project Structure

```
ai-diagram-maker-icons/
├── app/
│   ├── api/                   # API route handlers
│   │   ├── icons/
│   │   │   ├── search/        # POST /api/icons/search
│   │   │   └── [id]/          # GET /api/icons/:id
│   │   ├── categories/        # GET /api/categories
│   │   └── health/            # GET /api/health
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Home page
│   └── globals.css            # Global styles
├── lib/
│   ├── services/              # Business logic
│   │   ├── icon-search.ts     # Search service
│   │   └── icon-storage.ts    # Data access layer
│   ├── types/                 # TypeScript types
│   ├── utils/                 # Helper functions
│   └── config/                # Configuration
├── scripts/                   # Import scripts
│   ├── import-terrastruct.ts
│   ├── import-custom.ts
│   └── lib/                   # Script utilities
├── data/                      # JSON data files
│   ├── icons-terrastruct.json
│   ├── icons-custom.json
│   └── categories.json
├── public/
│   └── icons/
│       └── custom/            # Custom hosted icons
└── docs/                      # Documentation
    ├── api.md
    └── deployment.md
```

## Development

### Build

```bash
npm run build
```

### Type Checking

```bash
npm run type-check
```

### Linting

```bash
npm run lint
```

## Deployment

See [docs/deployment.md](./docs/deployment.md) for detailed deployment instructions for Vercel and other platforms.

### Quick Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables
vercel env add API_KEY
```

## Configuration

### Environment Variables

Create a `.env.local` file with the following variables:

```env
# Required: API key for authentication
API_KEY=your-secure-api-key-here

# Optional: Node environment (default: development)
NODE_ENV=development

# Optional: Anthropic API key for metadata generation
ANTHROPIC_API_KEY=your-anthropic-key
```

See `.env.example` for a complete reference.

## Performance

- **Search Response Time**: < 10ms (95th percentile)
- **Cold Start**: < 2 seconds
- **Memory Usage**: ~2-3MB for 500 icons
- **Concurrent Users**: Supports 1,000+ concurrent requests

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Runtime**: Node.js 18+
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Deployment**: Vercel

## Documentation

### Getting Started
- [LLM Metadata Setup Guide](./docs/SETUP-LLM-METADATA.md) - Quick setup for AI metadata generation
- [API Documentation](./docs/api.md) - Detailed API reference
- [Deployment Guide](./docs/deployment.md) - Deployment instructions

### Technical Deep Dives
- [LLM Metadata Generation](./docs/llm-metadata-generation.md) - AI-powered metadata system
- [Fuzzy Search Implementation](./docs/fuzzy-search-implementation.md) - Search algorithm details
- [Architecture](./specs/001-icon-search-tool/plan.md) - Technical architecture
- [Data Model](./specs/001-icon-search-tool/data-model.md) - Entity definitions

## License

MIT License - see LICENSE file for details

## Contributing

This project is part of the AI Diagram Maker ecosystem. For contribution guidelines, please refer to the main project repository.

## Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/your-org/ai-diagram-maker/issues)
- Documentation: [Full docs](./docs/)
- Email: support@aidiagrammaker.com
