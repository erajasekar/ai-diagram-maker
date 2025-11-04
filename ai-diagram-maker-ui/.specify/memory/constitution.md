<!--
Sync Impact Report:
- Version change: none → 1.0.0
- Initial constitution creation for AI Diagram Maker
- Principles established: 7 core principles
- Added sections: Architecture Standards, Development Workflow
- Templates requiring updates:
  ✅ plan-template.md: Constitution Check section compatible
  ✅ spec-template.md: Requirements alignment compatible
  ✅ tasks-template.md: Task categorization compatible
- Follow-up TODOs: None - all placeholders filled
-->

# AI Diagram Maker Constitution

## Core Principles

### I. Understand Before Modifying

**Always examine existing code structure before making changes. Follow established patterns and conventions.**

Every code change MUST begin with understanding:
- Review existing implementations of similar features
- Identify reusable utilities, components, and services
- Follow the same architectural patterns already in use
- Check CLAUDE.md and architecture.md for guidance

**Rationale**: Consistency prevents technical debt. Understanding context prevents duplicate code and architectural drift. The codebase has established patterns (service layer, Prisma functions, shadcn/ui components) that must be respected.

### II. Reuse Over Reinvent

**Check for existing utilities and components before writing new code. Maximize code reuse.**

Before implementing any feature:
- Search for existing implementations in `src/lib/`, `src/components/`, `src/prisma/`
- Use established services: `ai-model-service.ts`, `chat-service.ts`, `d2-compiler.ts`
- Leverage existing Prisma functions from `src/prisma/*Functions.ts`
- Reuse shadcn/ui components from `src/components/ui/`

**Rationale**: The project has mature patterns for AI integration, database operations, and UI components. Reinventing these wastes time and creates maintenance burden. Established abstractions handle edge cases already.

### III. Service-Oriented Architecture

**Maintain clear separation between layers: UI → API Routes → Services → Database.**

Architecture layers MUST be respected:
- **UI Layer** (`src/components/`, `src/app/`): React components, client-side logic
- **API Layer** (`src/app/api/`): Route handlers, authentication, request validation
- **Service Layer** (`src/lib/server/`): Business logic, AI orchestration, compilation
- **Data Layer** (`src/prisma/`): Database operations via Prisma functions

Services MUST NOT:
- Directly access React state or UI components
- Handle HTTP requests/responses (API layer responsibility)
- Contain raw SQL (use Prisma functions)

**Rationale**: This separation enables independent testing, parallel development, and clear ownership. Services can be tested without HTTP mocking. API routes can be modified without touching business logic.

### IV. Cost-Based Credit System Integrity

**Credit calculations MUST reflect actual API costs. Never bypass credit checks for AI operations.**

All AI operations MUST:
- Check credits before execution: `hasCreditsRemaining(userId)`
- Calculate costs using `calculateCreditsFromCost()` from `model-pricing.ts`
- Account for prompt caching (90% cheaper) and output token multipliers (5x)
- Automatically deduct via `createDiagramConversation()` (never manual deduction)

Formula: `1 credit = $0.003 USD` (cost of 1,000 base input tokens)

**Rationale**: Credits are the core business model. Incorrect calculations cause revenue leakage or user frustration. The system must accurately reflect Anthropic/OpenAI pricing including cache reads and output tokens.

### V. Authentication & Authorization

**All credit-consuming and data-modifying operations MUST verify authentication. Support dual auth (session + API keys).**

Authentication requirements:
- **Web UI**: Use `getUser()` from `src/lib/auth.ts` (Supabase session)
- **API Routes**: Use `getUserIdFromRequest()` from `src/lib/server/unified-auth.ts`
- **Public API**: Support API key authentication via headers
- **Credit operations**: Always verify user identity before checks/deductions

Middleware checks API key first, falls back to session authentication.

**Rationale**: Unauthorized access to AI operations causes untracked costs. The dual authentication model supports both web users and programmatic integrations. Security breaches in a credit system are catastrophic.

### VI. UI Consistency & Theme Compliance

**All UI components MUST use shadcn/ui. Follow the application's color palette strictly.**

UI standards:
- Use only shadcn/ui components from `src/components/ui/`
- Follow Tailwind utility classes with project theme configuration
- Maintain clean, polished, professional appearance
- Avoid custom CSS unless absolutely necessary
- Ensure responsive design across screen sizes

**Rationale**: shadcn/ui provides accessibility, consistency, and maintainability. Custom components fragment the design system and create maintenance burden. The application's professional appearance is a competitive advantage.

### VII. Documentation Organization

**All documentation, guides, and markdown files MUST be saved in the `docs/` folder. Never create documentation in the project root.**

Documentation structure:
- Technical guides → `docs/`
- Architecture documentation → `docs/architecture.md`
- Setup guides → `docs/LOCAL_DEV_SETUP.md`, `docs/QUICKSTART.md`
- API documentation → `docs/API_DOCUMENTATION.md`
- Project overview → `CLAUDE.md` (root - special case for AI assistants)
- README.md (root - special case for GitHub)

**Rationale**: Keeping docs organized prevents root directory clutter and makes documentation discoverable. The `docs/` folder is the single source of truth for technical documentation.

## Architecture Standards

### Database Operations

**Use Prisma functions exclusively. Avoid raw SQL unless absolutely necessary.**

Database standards:
- All queries via functions in `src/prisma/*Functions.ts`
- After schema changes: `npx prisma generate` → `npm run db:create-migration`
- Use `DATABASE_URL` (pooler, port 6543) for queries
- Use `SUPABASE_DIRECT_URL` (direct, port 5432) for migrations only
- Never bypass Prisma client for type safety

**Rationale**: Prisma provides type safety, prevents SQL injection, and standardizes database access. Pooler connections prevent serverless connection exhaustion. Direct URLs ensure migration reliability.

### Configuration Management

**Use centralized configuration with lazy loading. Never hardcode environment variables.**

Configuration requirements:
- Import from `src/lib/config.ts` only
- Configuration validates only when accessed (prevents build failures)
- Use `config.ai.provider`, `config.supabase.url`, etc.
- Run `npm run validate-config` before deployment

**Rationale**: Centralized configuration provides clear error messages and prevents scattered env var access. Lazy loading allows builds to succeed without all variables (useful for CI/CD).

### Streaming & Real-Time Compilation

**Use Vercel AI SDK's `streamText` for AI responses. Debounce compilation during streaming.**

Streaming requirements:
- AI responses MUST stream using `streamText()` from Vercel AI SDK
- D2 code extracted incrementally from markdown blocks via `useD2CodeProcessor`
- Compilation debounced to avoid excessive renders
- Only one streaming compilation active (cancels previous)
- Handle compilation errors gracefully without blocking saves

**Rationale**: Streaming provides immediate user feedback and reduces perceived latency. Debouncing prevents WASM compiler thrashing. Incremental extraction enables progressive rendering.

### Version Control & Immutability

**Diagram revisions are immutable. Never update existing DiagramRevision records.**

Versioning rules:
- Every change creates new `DiagramRevision` with auto-incrementing version
- Unique constraint: `(diagramId, version)`
- Compilation errors preserved in revision history
- Rollback capability via revision selection
- Schema designed for future Git integration

**Rationale**: Immutable history enables rollback, audit trails, and collaborative editing. Preserving compilation errors helps debug user issues. This pattern supports planned Git-based version control.

## Development Workflow

### Code Quality Standards

**Write clean, maintainable code with clear abstractions. Use TypeScript strictly.**

Quality requirements:
- TypeScript strict mode enabled (no `any` types without justification)
- Reusable components and utilities favored
- Clear function/variable naming (no abbreviations except standard ones)
- Comments explain "why", not "what" (code should be self-documenting)
- Debug logs MUST include "RAJA" string for easy cleanup

**Rationale**: Clean code reduces onboarding time and maintenance cost. TypeScript catches bugs at compile time. Debug markers enable quick cleanup before production.

### Testing & Validation

**Test critical paths: AI generation, credit calculations, authentication, compilation.**

Testing priorities:
- Credit calculation accuracy (business critical)
- Authentication bypass attempts (security critical)
- D2 compilation error handling (user experience critical)
- AI provider failover (reliability critical)
- Run tests via `npm test` or `npm run test:vitest`

Tests are located in `src/lib/__tests__/` and follow domain-specific organization.

**Rationale**: The credit system, auth, and compilation are revenue/security/UX critical. Bugs in these areas cause immediate business impact. Comprehensive testing prevents regressions.

### API Design

**Follow RESTful conventions. Return structured JSON with consistent error handling.**

API standards:
- Use Next.js API routes in `src/app/api/`
- Authenticate via `getUserIdFromRequest()` before credit operations
- Return `NextResponse.json()` for standard responses
- Return streaming `Response` for AI chat
- Handle errors with appropriate HTTP status codes (401, 403, 429, 500)
- Rate limiting via `src/lib/server/rate-limiter.ts`

**Rationale**: Consistent API design reduces integration friction for external developers. Proper status codes enable client error handling. Rate limiting prevents abuse.

### Environment & Configuration

**Validate environment variables before deployment. Fail fast with clear error messages.**

Environment requirements:
- Required: `DATABASE_URL`, `SUPABASE_DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Required: `AI_PROVIDER` + corresponding API key (`ANTHROPIC_API_KEY` or `OPENAI_API_KEY`)
- Optional with defaults: `CACHE_PROVIDER`, `MAX_REQUESTS_PER_DAY_PER_FINGERPRINT`, `NODE_ENV`
- Validate via `npm run validate-config`

**Rationale**: Missing environment variables cause runtime failures. Early validation with clear messages accelerates debugging. The project's lazy loading prevents build failures while still catching issues early.

## Governance

This constitution supersedes all other development practices and guidelines. When conflicts arise between this document and other guidance (README, comments, etc.), this constitution takes precedence.

### Amendment Process

1. Proposed changes must be documented with rationale
2. Changes require team lead approval (Raja)
3. Version bump follows semantic versioning:
   - **MAJOR**: Backward incompatible governance changes or principle removal
   - **MINOR**: New principles added or material expansions
   - **PATCH**: Clarifications, wording fixes, non-semantic refinements
4. After amendments, update dependent templates and documentation
5. Communicate changes to all contributors

### Compliance & Review

- All pull requests MUST verify compliance with these principles
- Code reviewers MUST check for:
  - Reuse of existing utilities (Principle II)
  - Proper service layer separation (Principle III)
  - Credit check presence before AI operations (Principle IV)
  - Authentication verification (Principle V)
  - UI consistency with shadcn/ui (Principle VI)
  - Documentation organization (Principle VII)
- Complexity violations MUST be justified in PR description
- Use CLAUDE.md for runtime development guidance and architectural patterns

### Enforcement

- Automated checks via ESLint, TypeScript compiler, and Prisma validation
- CI/CD pipeline MUST run: `npm run lint`, `npm run build`, `npm test`, `npm run validate-config`
- Failed compliance checks block merges
- Repeated violations trigger architecture review

**Version**: 1.0.0 | **Ratified**: 2025-11-04 | **Last Amended**: 2025-11-04
