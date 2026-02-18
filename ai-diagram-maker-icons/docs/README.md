# Documentation

Complete documentation for the AI Diagram Maker Icon Service.

## Quick Start

- **[Quick Reference](quick-reference.md)** - Command cheat sheet and common tasks
- **[URL Structure](url-structure.md)** - Icon URL patterns and directory organization
- **[Deployment Summary](DEPLOYMENT_SUMMARY.md)** - Quick deployment overview

## Deployment & Integration

- **[Deployment Guide](deployment-guide.md)** - Complete deployment instructions for Vercel
- **[Integration Examples](integration-examples.md)** - Code examples (React, TypeScript, Python)
- **[API Documentation](api.md)** - Complete REST API reference
- **[Smart Search API](smart-search-api.md)** - AI-powered intelligent icon selection
- **[API Update Guide](api-update-guide.md)** - Step-by-step workflow for adding or changing endpoints (OpenAPI spec, Zod schemas, client codegen)

## Setup & Configuration

- **[LLM Metadata Setup](SETUP-LLM-METADATA.md)** - Configure AI-powered metadata generation
- **[Quick Start Categories](QUICK-START-CATEGORIES.md)** - Category system overview

## Technical Documentation

- **[Implementation Summary](IMPLEMENTATION-SUMMARY.md)** - Architecture and design decisions
- **[Test Architecture](test-architecture.md)** - Testing strategy and structure
- **[Fuzzy Search Implementation](fuzzy-search-implementation.md)** - Search algorithm details
- **[Smart Search Implementation](smart-search-implementation.md)** - AI-powered icon selection implementation
- **[LLM Metadata Generation](llm-metadata-generation.md)** - AI metadata generation process
- **[Category & Subcategory Implementation](category-subcategory-implementation.md)** - Category system design
- **[Category Extraction Examples](category-extraction-examples.md)** - URL parsing examples
- **[Constitution Quick Reference](constitution-quick-reference.md)** - Design principles

## Getting Started

### For Users (Icon Integration)

1. Read [URL Structure](url-structure.md) to understand icon URLs
2. Review [Integration Examples](integration-examples.md) for your language/framework
3. Use [API Documentation](api.md) for dynamic icon search

### For Developers (Contributing Icons)

1. Read [Quick Reference](quick-reference.md) for adding icons
2. Follow [URL Structure](url-structure.md) for file organization
3. See `public/icons/README.md` for detailed instructions

### For Deployment

1. Start with [Deployment Summary](DEPLOYMENT_SUMMARY.md) for overview
2. Follow [Deployment Guide](deployment-guide.md) step-by-step
3. Configure domain as `icons.aidiagrammaker.com`

## URL Structure Overview

```
https://icons.aidiagrammaker.com/icons/{category}/{filename}.svg
```

**Examples:**
- `https://icons.aidiagrammaker.com/icons/tech/postgresql.svg`
- `https://icons.aidiagrammaker.com/icons/aws/ec2-instance.svg`
- `https://icons.aidiagrammaker.com/icons/arrows/arrow-right.svg`

## Directory Structure

```
public/icons/
├── aws/          - Amazon Web Services
├── azure/        - Microsoft Azure
├── gcp/          - Google Cloud Platform
├── tech/         - Technology & Tools
├── arrows/       - Arrow Graphics
├── essentials/   - Essential UI Elements
├── social/       - Social Media
├── dev/          - Development Tools
├── emotions/     - Emotion Icons
├── infra/        - Infrastructure
├── icons/        - Generic Icons
└── images/       - General Images
```

## API Endpoints

All endpoints require `x-api-key` header for authentication.

### Search Icons
```bash
POST /api/icons/search
```

### Get Icon by ID
```bash
GET /api/icons/{icon-id}
```

### Get Icons by Category
```bash
GET /api/icons/category/{category}?subcategory=database
```

### List Categories
```bash
GET /api/categories
```

See [API Documentation](api.md) for complete details.

## Contributing

To add new icons:

```bash
# 1. Add icon file to category directory
cp my-icon.svg public/icons/tech/

# 2. Generate metadata
npm run sync:custom

# 3. Test locally
npm run dev

# 4. Commit and deploy
git add public/icons/ data/icons-custom.json
git commit -m "Add new tech icon"
vercel --prod
```

## Support

For questions or issues:

1. Check [Quick Reference](quick-reference.md) for common tasks
2. Review [Deployment Guide](deployment-guide.md) troubleshooting section
3. See [Integration Examples](integration-examples.md) for code samples
