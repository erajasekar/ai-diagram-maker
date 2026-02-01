# Tasks: Icon Search Tool

**Feature Branch**: `001-icon-search-tool`  
**Date**: February 1, 2026  
**Input**: Design documents from `/specs/001-icon-search-tool/`

**MVP Scope**: Import script for icons + Search API with authentication + Deployment-ready code

**Tests**: NO unit tests for MVP (deferred to later phase per user request)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- All paths relative to `ai-diagram-maker-icons/` project root

---

## Phase 1: Setup (Project Initialization)

**Purpose**: Initialize Next.js 15 project with required dependencies

- [X] T001 Initialize Next.js 15 project with TypeScript, App Router, and Tailwind CSS in ai-diagram-maker-icons/
- [X] T002 Install dependencies: zod, @radix-ui/react-*, class-variance-authority, clsx, tailwind-merge
- [X] T003 [P] Configure TypeScript strict mode in tsconfig.json
- [X] T004 [P] Configure Tailwind CSS with shadcn/ui preset in tailwind.config.ts
- [X] T005 [P] Create .env.example with API_KEY, NODE_ENV, PORT variables
- [X] T006 Create data/ directory and initialize empty JSON files (icons-terrastruct.json, icons-custom.json, categories.json)
- [X] T007 Create public/icons/custom/ directory for locally hosted custom icons
- [X] T008 [P] Configure next.config.js for production deployment (Vercel-ready)
- [X] T009 [P] Update .gitignore to exclude .env.local, data/*.json (except examples), node_modules

---

## Phase 2: Foundational (Core Infrastructure)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T010 [P] Define Icon entity schema with Zod validation in lib/types/icon.ts
- [X] T011 [P] Define Category, SearchRequest, SearchResult, ApiError schemas in lib/types/api.ts
- [X] T012 [P] Define storage file schemas (IconsDataFile, CategoriesDataFile) in lib/types/storage.ts
- [X] T013 Create configuration loader with environment variables in lib/config/index.ts
- [X] T014 Implement API key validation middleware in lib/utils/auth.ts
- [X] T015 [P] Create error response helper functions in lib/utils/errors.ts
- [X] T016 [P] Create JSON file reader/writer utilities in lib/utils/file-operations.ts

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 2 - Icon Import Pipeline (Priority: P2) 🎯 DATA FOUNDATION

**Goal**: Import Terrastruct icons and support custom icon imports to populate searchable icon library

**Independent Test**: Run import scripts and verify icons-terrastruct.json and icons-custom.json contain valid icon metadata with keywords and categories

**Why First**: Must populate icon data before search API has anything to search

### Implementation for User Story 2

- [X] T017 [P] [US2] Create icon ID generator utility in lib/utils/id-generator.ts
- [X] T018 [P] [US2] Create keyword normalization utility (lowercase, trim) in lib/utils/text-utils.ts
- [X] T019 [US2] Implement Terrastruct icon scraper in scripts/import-terrastruct.ts (fetch icon list from icons.terrastruct.com)
- [X] T020 [US2] Add AI metadata generation function in scripts/lib/generate-metadata.ts (uses Claude API to generate keywords, categories from icon names)
- [X] T021 [US2] Implement category assignment logic in scripts/lib/categorize-icons.ts
- [X] T022 [US2] Add icon data validation and storage in scripts/lib/save-icons.ts (writes to data/icons-terrastruct.json)
- [X] T023 [US2] Implement custom icon import script in scripts/import-custom.ts (scans public/icons/custom/, generates or loads metadata)
- [X] T024 [US2] Create category aggregation script in scripts/lib/generate-categories.ts (reads all icon sources, outputs categories.json)
- [X] T025 [US2] Add package.json scripts: "import:terrastruct" and "import:custom"
- [X] T026 [US2] Create manual metadata override support in scripts/lib/metadata-overrides.ts (reads custom-metadata.json if exists)

**Checkpoint**: Icon import pipeline complete - data files can be populated

---

## Phase 4: User Story 1 - API-Based Icon Search (Priority: P1) 🎯 CORE MVP

**Goal**: Provide fast (<10ms) REST API for searching icons by keywords, with category/source filtering

**Independent Test**: POST to /api/icons/search with query "database" returns relevant database icons in under 10ms with proper authentication

### Implementation for User Story 1

- [ ] T027 [P] [US1] Implement icon storage service in lib/services/icon-storage.ts (loads all icons-*.json files, merges in memory)
- [ ] T028 [US1] Implement in-memory search index builder in lib/utils/search-index.ts (builds keywordMap, categoryMap, sourceMap at startup)
- [ ] T029 [US1] Implement search algorithm with ranking in lib/services/icon-search.ts (tokenize query, lookup in index, rank by relevance)
- [ ] T030 [US1] Add search filters (category, source, limit) in lib/services/icon-search.ts
- [ ] T031 [US1] Implement POST /api/icons/search endpoint in app/api/icons/search/route.ts (validate SearchRequest, call search service, return SearchResult)
- [ ] T032 [US1] Add API key authentication to search endpoint in app/api/icons/search/route.ts
- [ ] T033 [US1] Add request validation with Zod in app/api/icons/search/route.ts
- [ ] T034 [US1] Add error handling (400, 401, 500) with ApiError format in app/api/icons/search/route.ts
- [ ] T035 [US1] Add performance timing (measure search execution time) in lib/services/icon-search.ts

**Checkpoint**: Icon search API complete - can search icons via REST API

---

## Phase 5: User Story 3 - Icon Retrieval by ID (Priority: P3)

**Goal**: Retrieve specific icon metadata by ID and list all categories

**Independent Test**: GET /api/icons/{id} returns full icon metadata, GET /api/categories returns category list with counts

### Implementation for User Story 3

- [ ] T036 [US3] Implement getIconById function in lib/services/icon-storage.ts (lookup in iconData map)
- [ ] T037 [US3] Implement listCategories function in lib/services/icon-storage.ts (returns categories with counts)
- [ ] T038 [US3] Implement GET /api/icons/[id]/route.ts endpoint (validate ID, call getIconById, return Icon or 404)
- [ ] T039 [US3] Add API key authentication to icon detail endpoint in app/api/icons/[id]/route.ts
- [ ] T040 [US3] Implement GET /api/categories endpoint in app/api/categories/route.ts (call listCategories, return categories)
- [ ] T041 [US3] Add API key authentication to categories endpoint in app/api/categories/route.ts

**Checkpoint**: All core API endpoints complete - full REST API functional

---

## Phase 6: Polish & Deployment Readiness

**Purpose**: Prepare for production deployment to Vercel

- [ ] T042 Create root layout with metadata in app/layout.tsx
- [ ] T043 Create home page with API documentation links in app/page.tsx
- [ ] T044 Add global styles in app/globals.css
- [ ] T045 [P] Create comprehensive README.md with setup instructions, API usage examples, deployment guide
- [ ] T046 [P] Create API documentation in docs/api.md with curl examples for all endpoints
- [ ] T047 [P] Create deployment guide in docs/deployment.md (Vercel-specific instructions)
- [ ] T048 Verify search index builds correctly at application startup (add console logs)
- [ ] T049 [P] Add health check endpoint GET /api/health in app/api/health/route.ts
- [ ] T050 Validate all environment variables are documented in .env.example
- [ ] T051 Run build command (npm run build) and fix any TypeScript/build errors
- [ ] T052 Test all API endpoints locally with valid/invalid API keys
- [ ] T053 Verify Vercel deployment configuration (vercel.json if needed)
- [ ] T054 Create sample .env.local with placeholder values for local development

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup (Phase 1) - BLOCKS all user stories
- **US2 Import (Phase 3)**: Depends on Foundational (Phase 2) - BLOCKS US1 (need data to search)
- **US1 Search (Phase 4)**: Depends on Foundational (Phase 2) AND US2 (Phase 3) - Core MVP functionality
- **US3 Retrieval (Phase 5)**: Depends on Foundational (Phase 2) AND US2 (Phase 3) - Can run parallel to US1
- **Polish (Phase 6)**: Depends on US1, US2, US3 completion

### Critical Path for MVP

```
Setup (T001-T009)
  ↓
Foundational (T010-T016) ← BLOCKING
  ↓
US2 Import (T017-T026) ← MUST COMPLETE FIRST (generates data)
  ↓
US1 Search (T027-T035) ← CORE MVP
  ↓ (parallel possible)
US3 Retrieval (T036-T041)
  ↓
Polish & Deploy (T042-T054)
```

### User Story Dependencies

- **User Story 2 (Import)**: Must complete FIRST - generates data files needed by US1 and US3
- **User Story 1 (Search)**: Depends on US2 completion (needs populated icons-*.json files)
- **User Story 3 (Retrieval)**: Depends on US2 completion (needs populated icons-*.json files), can run parallel to US1

### Within Each Phase

- Tasks marked **[P]** can run in parallel (different files, no dependencies)
- Within US2: T017-T018 parallel, then T019-T024 sequential (each builds on metadata generation), T025-T026 parallel
- Within US1: T027-T028 sequential (storage before index), T029-T030 sequential (index before search logic), T031-T035 sequential (service before endpoint)
- Within US3: T036-T037 parallel, T038-T039 sequential, T040-T041 sequential
- Phase 6: T042-T047 can mostly run in parallel, T048-T054 should be sequential validation steps

### Parallel Opportunities

**Phase 1 (Setup)**: T003, T004, T005, T008, T009 can all run in parallel after T001-T002

**Phase 2 (Foundational)**: T010, T011, T012, T015, T016 can all run in parallel after T013

**Phase 3 (US2 Import)**:
```bash
# Batch 1 (parallel):
Task T017: "Create icon ID generator utility"
Task T018: "Create keyword normalization utility"

# Batch 2 (sequential): T019 → T020 → T021 → T022 (Terrastruct pipeline)
# Batch 3 (parallel after Batch 2):
Task T023: "Implement custom icon import script"
Task T026: "Create manual metadata override support"
# Then: T024 → T025 (sequential)
```

**Phase 5 (US3 Retrieval)**:
```bash
# Batch 1 (parallel):
Task T036: "Implement getIconById function"
Task T037: "Implement listCategories function"
```

**Phase 6 (Polish)**:
```bash
# Batch 1 (parallel):
Task T042: "Create root layout"
Task T043: "Create home page"
Task T044: "Add global styles"
Task T045: "Create README.md"
Task T046: "Create API documentation"
Task T047: "Create deployment guide"
```

---

## Implementation Strategy

### MVP First (Fastest Path to Working Product)

1. **Complete Phase 1**: Setup (T001-T009) → Project initialized
2. **Complete Phase 2**: Foundational (T010-T016) → Infrastructure ready
3. **Complete Phase 3**: US2 Import (T017-T026) → Can import icons
4. **Run import script**: `npm run import:terrastruct` → Populate data
5. **Complete Phase 4**: US1 Search (T027-T035) → Search API working
6. **Complete Phase 5**: US3 Retrieval (T036-T041) → Full REST API
7. **Complete Phase 6**: Polish (T042-T054) → Deploy to Vercel

**STOP and VALIDATE** after Phase 4: Test search API independently with curl/Postman

### Incremental Delivery Checkpoints

- **Checkpoint 1** (After Phase 2): Foundation ready → Can start building features
- **Checkpoint 2** (After Phase 3 + import run): Data populated → Can test data structure
- **Checkpoint 3** (After Phase 4): Search API working → Can demo core functionality (MVP!)
- **Checkpoint 4** (After Phase 5): Full REST API → Can deploy beta version
- **Checkpoint 5** (After Phase 6): Production-ready → Deploy to Vercel at icons.aidiagrammaker.com

### Validation Steps

After Phase 3 (Import):
```bash
npm run import:terrastruct
# Verify data/icons-terrastruct.json contains ~500 icons
# Verify data/categories.json has categories with counts
```

After Phase 4 (Search API):
```bash
npm run dev
curl -X POST -H "x-api-key: $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"query":"database","limit":5}' \
  http://localhost:3000/api/icons/search
# Verify response time < 10ms
# Verify relevant database icons returned
```

After Phase 6 (Polish):
```bash
npm run build
# Verify no build errors
# Verify all TypeScript types compile
```

---

## Task Summary

**Total Tasks**: 54

**Tasks by Phase**:
- Phase 1 (Setup): 9 tasks
- Phase 2 (Foundational): 7 tasks (BLOCKING)
- Phase 3 (US2 Import): 10 tasks
- Phase 4 (US1 Search): 9 tasks (CORE MVP)
- Phase 5 (US3 Retrieval): 6 tasks
- Phase 6 (Polish): 13 tasks

**Tasks by User Story**:
- US2 (Icon Import): 10 tasks (P2, but must complete first)
- US1 (Search API): 9 tasks (P1, core MVP)
- US3 (Icon Retrieval): 6 tasks (P3, rounds out REST API)
- Infrastructure: 29 tasks (setup + foundational + polish)

**Parallel Opportunities**: 17 tasks marked [P] can run in parallel within their phase

**Suggested MVP Scope** (Minimum Deployable Product):
- Phases 1-5 (T001-T041): Core functionality complete
- Phase 6 tasks T042-T047 (documentation): Can be done alongside development
- Phase 6 tasks T048-T054 (validation): Required for production deployment

**Estimated Complexity**: Medium
- **Primary Language**: TypeScript
- **Framework**: Next.js 15 App Router
- **Lines of Code**: ~2,000-3,000 (estimated)
- **Files**: ~25-30 source files
- **External Dependencies**: Terrastruct icon availability, Claude API for metadata generation

---

## Notes

- **No tests in MVP**: Per user request, all automated testing deferred to post-MVP phase
- **API key validation required**: Must implement before deployment
- **Vercel deployment ready**: All tasks ensure Vercel compatibility
- **Data must come first**: Phase 3 (Import) blocks Phase 4 (Search) - can't search empty data
- **Performance target**: Search must respond in <10ms (validate in Phase 4)
- **Separate JSON files**: Use icons-terrastruct.json, icons-custom.json (not a single icons.json) per storage strategy
- **In-memory index**: Built once at application startup from all icon source files
- **Stateless API**: No session management, API key validated per request
- **Environment variables**: Store API_KEY in .env.local (never commit)

---

## Ready to Implement

**Next Steps**:
1. Start with Phase 1 (Setup) - initialize Next.js project
2. Complete Phase 2 (Foundational) - build core infrastructure
3. Import icons (Phase 3) - populate data directory
4. Build search API (Phase 4) - core MVP functionality
5. Add retrieval endpoints (Phase 5) - complete REST API
6. Polish and deploy (Phase 6) - go live on Vercel

**Command to Start**:
```bash
cd ai-diagram-maker-icons
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir
```

**This tasks.md is immediately executable** - each task has specific file paths and clear acceptance criteria.
