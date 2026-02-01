# Implementation Plan: Icon Search Tool

**Branch**: `001-icon-search-tool` | **Date**: February 1, 2026 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-icon-search-tool/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Build an icon search and hosting platform (icons.aidiagrammaker.com) that provides a fast, searchable REST API for discovering icons based on multi-word queries. The system will host custom branded icons locally and reference third-party icon libraries (Terrastruct) via URL references. Primary use case is enabling AI Diagram Maker's LLM-based diagram generation to automatically include contextually appropriate icons.

**Technical Approach**: Next.js 15 App Router with TypeScript, in-memory search index for sub-10ms response times, JSON-based metadata storage, shadcn/ui components for admin UI, stateless REST API design.

## Technical Context

**Language/Version**: TypeScript (latest) with strict mode enabled  
**Primary Dependencies**: 
- Next.js latest (App Router) - Framework
- React latest - UI library
- Shadcn UI - Component library (consistent with main app)
- Tailwind CSS - Styling
- Radix UI - Accessible component primitives
- Zod - Runtime validation (inferred from Next.js best practices)

**Storage**: JSON files for icon metadata (icons.json, categories.json) - no database required for V1  
**Testing**: Vitest for unit tests, Playwright for E2E (inferred from Next.js ecosystem)  
**Target Platform**: Web (server-side rendering via Vercel or similar Node.js hosting)  
**Project Type**: Web application (Next.js App Router with API routes as backend)  
**Performance Goals**: 
- Search API response time: <10ms (95th percentile)
- Application cold start: <2 seconds
- Icon metadata load: <100ms
- API endpoint response: <50ms (95th percentile)
- Support 1,000 concurrent users

**Constraints**: 
- Stateless RESTful API design (horizontally scalable)
- In-memory search index (requires memory <50MB)
- JSON-based storage only (no database)
- Icon library size: ~500 Terrastruct icons + custom icons (<10,000 total)

**Scale/Scope**: 
- Initial scope: ~500 icons from Terrastruct + custom branded icons
- API endpoints: 3 (search, get by ID, list categories)
- Admin features: Icon import pipeline (CLI/script based)
- No web UI for V1 (API-only, potential admin UI later)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### Principle Alignment Review

| Principle | Status | Notes |
|-----------|--------|-------|
| **1. Understand Before Modifying** | ✅ N/A | New project - no existing codebase to understand |
| **2. Reuse Over Reinvent** | ✅ PASS | Using established Next.js patterns, shadcn/ui component library, standard REST API conventions |
| **3. Service-Oriented Architecture** | ✅ PASS | Plan follows UI → API Routes → Services → Data Layer separation |
| **4. Simplicity First** | ✅ PASS | JSON storage (no database), in-memory search, minimal infrastructure |
| **5. Performance & Speed** | ✅ PASS | Targets align: <10ms search, <2s startup, <100ms metadata load, <50ms API response |
| **6. UI Consistency** | ✅ PASS | shadcn/ui component library specified for all UI components |
| **7. Documentation Organization** | ✅ PASS | All documentation will be saved in `/docs/` folder |

### Architecture Standards Compliance

| Standard | Status | Implementation |
|----------|--------|----------------|
| **Data Storage** | ✅ PASS | JSON files (icons.json, categories.json) as specified |
| **Search Implementation** | ✅ PASS | In-memory keyword index built at startup |
| **Icon Storage Strategy** | ✅ PASS | Referenced (Terrastruct URLs) + Hosted (public/icons/) |
| **API Design** | ✅ PASS | Next.js 15 API routes, RESTful, stateless |
| **Configuration Management** | ✅ PASS | Environment variables + config.json with lazy loading |
| **TypeScript Standards** | ✅ PASS | Strict mode enabled, explicit types, prefer interface over type |

### Gates Summary

**Status**: ✅ **ALL GATES PASSED**

No violations detected. The technical approach aligns with all constitutional principles:
- Simplicity prioritized (JSON over database, in-memory over external search engine)
- Performance targets match constitution benchmarks
- Architecture follows mandated layer separation
- UI consistency guaranteed through shadcn/ui requirement
- Stateless design enables horizontal scaling

**Proceed to Phase 0 Research**: ✅ Approved

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
ai-diagram-maker-icons/        # Next.js App Router project
├── app/                       # Next.js App Router directory
│   ├── api/                   # API routes (backend endpoints)
│   │   ├── icons/
│   │   │   ├── route.ts       # GET /api/icons (search)
│   │   │   └── [id]/
│   │   │       └── route.ts   # GET /api/icons/:id
│   │   └── categories/
│   │       └── route.ts       # GET /api/categories
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Home page (future admin UI)
│   └── globals.css            # Global styles
├── components/                # React components (shadcn/ui)
│   ├── ui/                    # shadcn/ui components
│   └── [feature-components]   # Custom components
├── lib/                       # Shared utilities
│   ├── services/              # Business logic layer
│   │   ├── icon-search.ts     # Search service
│   │   ├── icon-storage.ts    # Data access layer
│   │   └── metadata-generator.ts # AI metadata generation
│   ├── types/                 # TypeScript type definitions
│   │   ├── icon.ts
│   │   ├── search.ts
│   │   └── api.ts
│   ├── config/                # Configuration management
│   │   └── index.ts           # Centralized config loader
│   └── utils/                 # Helper functions
│       ├── search-index.ts    # In-memory search index
│       └── validation.ts      # Input validation
├── scripts/                   # Admin scripts
│   ├── import-terrastruct.ts  # Terrastruct icon import
│   ├── import-custom.ts       # Custom icon import
│   └── generate-metadata.ts   # Metadata generation
├── public/
│   └── icons/                 # Locally hosted custom icons
│       └── custom/            # Custom branded icons
├── data/                      # JSON data files
│   ├── icons-terrastruct.json # Terrastruct icons (~500)
│   ├── icons-custom.json      # Custom branded icons
│   └── categories.json        # Category index (aggregated)
├── tests/                     # Test files
│   ├── unit/                  # Unit tests
│   ├── integration/           # Integration tests
│   └── e2e/                   # End-to-end tests
├── docs/                      # Documentation
│   ├── api.md                 # API documentation
│   ├── architecture.md        # Architecture overview
│   └── deployment.md          # Deployment guide
├── config.json                # Application configuration
├── .env.example               # Environment variables template
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
└── README.md
```

**Structure Decision**: Next.js 15 App Router web application structure.

**Rationale**:
- **App Router architecture**: Unified frontend/backend in single Next.js project (no separate backend directory needed)
- **API routes colocated**: `/app/api/` contains RESTful endpoints served by Next.js
- **Service layer separation**: `/lib/services/` encapsulates business logic, keeping API routes thin
- **Data layer abstraction**: `/lib/services/icon-storage.ts` handles JSON file operations
- **Shadcn/ui integration**: `/components/ui/` houses shadcn components for future admin UI
- **Script-based imports**: `/scripts/` contains CLI tools for icon import pipeline
- **Performance optimization**: In-memory search index built from `/data/icons.json` at application startup

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations detected. This section is empty because all constitutional gates passed.

---

## Phase Completion Status

### Phase 0: Outline & Research ✅ COMPLETE

**Artifacts Generated**:
- ✅ `research.md` - Technical decisions and best practices documented
  - Next.js 15 App Router patterns
  - In-memory search index design
  - JSON-based storage strategy
  - API authentication approach
  - Performance optimization techniques
  - Terrastruct integration approach
  - Testing strategy

**Key Decisions**:
- Framework: Next.js 15 App Router (unified frontend/backend)
- Search: In-memory keyword index (O(1) lookups, <10ms target)
- Storage: JSON files (no database complexity)
- Authentication: API key via environment variables
- Icon Integration: Web scraping + AI metadata generation

**Unknowns Resolved**: All technical clarifications resolved. No blockers for Phase 1.

---

### Phase 1: Design & Contracts ✅ COMPLETE

**Artifacts Generated**:
- ✅ `data-model.md` - Entity definitions with validation rules
  - Icon entity (9 fields, Zod schemas)
  - Category entity (3 fields)
  - SearchQuery DTO
  - SearchResult DTO
  - ApiError DTO
  - In-memory index structure
  - Storage file schemas

- ✅ `contracts/openapi.yaml` - REST API specification
  - 3 endpoints: search, get by ID, list categories
  - Complete request/response schemas
  - Error handling specifications
  - Authentication requirements
  - Example requests/responses

- ✅ `quickstart.md` - Developer setup guide
  - Prerequisites and installation
  - Environment configuration
  - Running dev/production servers
  - API testing examples
  - Import script usage
  - Troubleshooting guide
  - Development workflow

- ✅ Agent context updated - Cursor IDE rules file created/updated
  - Technology stack: TypeScript, Next.js 15, React 19, Shadcn UI
  - Storage: JSON files
  - Project type: Web application

**Architecture Decisions**:
- Layered architecture: UI → API Routes → Services → Data Layer
- Service layer: `icon-search.ts`, `icon-storage.ts`, `metadata-generator.ts`
- In-memory search index built at application startup
- RESTful API design with proper HTTP status codes
- Zod validation for all inputs

---

### Post-Design Constitution Check ✅ RE-VALIDATED

**Review Date**: February 1, 2026  
**Review Scope**: All Phase 0 and Phase 1 artifacts

| Check | Status | Verification |
|-------|--------|--------------|
| **Simplicity First** | ✅ PASS | Confirmed: No database, in-memory search, JSON storage |
| **Performance Targets** | ✅ PASS | Confirmed: <10ms search design via O(1) keyword lookups |
| **Service Layer Separation** | ✅ PASS | Confirmed: Services encapsulate logic, API routes are thin |
| **Data Model Integrity** | ✅ PASS | All entities have validation rules, relationships defined |
| **API Contract Completeness** | ✅ PASS | OpenAPI spec covers all endpoints, error cases, auth |
| **TypeScript Standards** | ✅ PASS | Zod schemas enforce strict typing, validation at runtime |
| **Documentation Organization** | ✅ PASS | All docs in `/docs/` (future), specs in `/specs/001-icon-search-tool/` |

**Architecture Validation**:
```
✅ UI Layer: Next.js App Router pages
✅ API Layer: Route handlers in app/api/
✅ Service Layer: lib/services/ (icon-search, icon-storage, metadata-generator)
✅ Data Layer: lib/utils/search-index.ts (abstracts JSON file access)
```

**Design Quality Checks**:
- ✅ Entities have complete attribute definitions
- ✅ Validation rules specified (Zod schemas)
- ✅ API contracts include error cases and auth
- ✅ Performance characteristics documented (O(1) lookups, <10ms)
- ✅ Scalability limits defined (10,000 icons threshold)
- ✅ Migration strategy included for schema evolution

**No New Violations Detected**: Design artifacts adhere to all constitutional principles.

---

## Implementation Readiness Assessment

### Ready for Implementation ✅

**Prerequisites Complete**:
- ✅ Technical decisions finalized
- ✅ Data model defined with validation
- ✅ API contracts specified (OpenAPI)
- ✅ Development environment documented
- ✅ Architecture layers defined
- ✅ Performance targets established

**Next Steps** (Phase 2 - Out of Scope for `/speckit.plan`):
1. **Run `/speckit.tasks`** to break down implementation into tasks
2. **Initialize Next.js project** with TypeScript, Tailwind, Shadcn UI
3. **Implement data layer** (icon-storage service, JSON file readers)
4. **Build search index** (in-memory keyword map)
5. **Implement API routes** (search, get by ID, list categories)
6. **Create import scripts** (Terrastruct scraper, metadata generator)
7. **Write tests** (unit: search index, integration: API endpoints)
8. **Deploy to staging** (Vercel or similar platform)

**Estimated Complexity**: Medium
- **Lines of Code**: ~2,000-3,000 (TypeScript)
- **Files**: ~20-30 source files
- **Tests**: ~15-20 test files
- **Timeline**: Implementation tasks will be defined in Phase 2

---

## Artifacts Summary

| Artifact | Location | Status | Purpose |
|----------|----------|--------|---------|
| **Implementation Plan** | `specs/001-icon-search-tool/plan.md` | ✅ Complete | This document - overall execution plan |
| **Research** | `specs/001-icon-search-tool/research.md` | ✅ Complete | Technical decisions and best practices |
| **Data Model** | `specs/001-icon-search-tool/data-model.md` | ✅ Complete | Entity definitions and validation rules |
| **API Contracts** | `specs/001-icon-search-tool/contracts/openapi.yaml` | ✅ Complete | REST API specification (OpenAPI 3.0) |
| **Quickstart Guide** | `specs/001-icon-search-tool/quickstart.md` | ✅ Complete | Developer setup and workflow guide |
| **Agent Context** | `.cursor/rules/specify-rules.mdc` | ✅ Updated | Cursor IDE context file with tech stack |

---

## Command Complete

**Command**: `/speckit.plan`  
**Feature**: Icon Search Tool  
**Branch**: `001-icon-search-tool`  
**Status**: ✅ **PHASE 0 & PHASE 1 COMPLETE**

**Summary**:
- All technical unknowns resolved through research
- Data model designed with complete validation
- API contracts specified (3 endpoints, OpenAPI format)
- Architecture aligned with constitution principles
- Development environment documented
- Agent context updated with technology stack

**Phase 2 is out of scope** for this command. Run `/speckit.tasks` to break down implementation into actionable tasks.

---

**Generated Artifacts**:
- `/specs/001-icon-search-tool/plan.md` (this file)
- `/specs/001-icon-search-tool/research.md`
- `/specs/001-icon-search-tool/data-model.md`
- `/specs/001-icon-search-tool/contracts/openapi.yaml`
- `/specs/001-icon-search-tool/quickstart.md`
- `.cursor/rules/specify-rules.mdc` (updated)

**Next Command**: `/speckit.tasks` (to create tasks.md and break down implementation)
