# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI Diagram Maker is a Next.js 15 SaaS application that generates professional D2 diagrams from natural language descriptions using AI. The app uses a cost-based credit system, workspace organization, and real-time streaming compilation.

**Tech Stack**: Next.js 15 (App Router), React 19, TypeScript, Prisma, PostgreSQL (Supabase), Anthropic Claude/OpenAI, Tailwind CSS, shadcn/ui

## Essential Commands

### Development
```bash
npm run dev                    # Start dev server with Turbopack at localhost:3000
npm run build                  # Build for production
npm start                      # Start production server
npm run lint                   # Run ESLint
```

### Database Operations
```bash
npx prisma generate            # Generate Prisma client (required after schema changes)
npx prisma migrate deploy      # Run migrations
npm run db:create-migration    # Create new migration (dev only)
npm run db:seed-plans          # Seed subscription plans
npm run db:cleanup-diagrams    # Cleanup orphaned diagrams
npm run db:export-report       # Export diagram usage report
```

### Testing
```bash
npm test                       # Run simple tests
npm run test:vitest            # Run Vitest
npm run test:watch             # Run tests in watch mode
npm run test:ui                # Open Vitest UI
```

### Scripts
```bash
npm run validate-config        # Validate environment variables
npm run help                   # Display available scripts
```

## Architecture Overview

### Core Data Flow
1. **User Input** → Chat interface (`DiagramChatPage.tsx`)
2. **API Request** → `/api/chat` (streaming endpoint)
3. **AI Service** → Anthropic Claude or OpenAI via Vercel AI SDK
4. **Credit Check** → Validate user has sufficient credits
5. **Stream Response** → D2 code extracted from markdown blocks
6. **Compilation** → D2 WASM compiler generates SVG
7. **Persistence** → Save as diagram revision with version history
8. **Credit Deduction** → Update credit balance based on actual API cost

### Key Architectural Patterns
- **Service-Oriented**: Clear separation between AI, compilation, billing, and auth services
- **Streaming Pipeline**: Real-time AI responses with incremental compilation
- **Cost-Based Metering**: 1 credit = $0.003 USD (cost of 1,000 base input tokens)
- **Workspace Organization**: Users → Workspaces → Diagrams → DiagramRevisions
- **Dual Compilation**: Client-side (WASM) for instant feedback, server-side for API endpoints
- **Version Control Ready**: Schema designed for future Git integration

## Directory Structure

```
src/
├── app/                       # Next.js App Router
│   ├── api/                   # API routes (serverless functions)
│   │   ├── chat/              # Main AI chat endpoint (streaming)
│   │   ├── compile-d2/        # D2 compilation endpoint
│   │   ├── credits/           # Credit check endpoints
│   │   └── v1/diagrams/       # Public API for external integrations
│   ├── actions/               # Server actions
│   ├── dashboard/             # User dashboard
│   ├── diagram/               # Diagram editor page
│   └── layout.tsx             # Root layout with providers
│
├── components/
│   ├── canvas/                # Diagram rendering (SVG, zoom, export)
│   ├── chat/                  # Chat interface components
│   ├── dashboard/             # Dashboard layout and workspace navigation
│   ├── editor/                # D2 code editor
│   ├── ui/                    # shadcn/ui components
│   └── DiagramChatPage.tsx    # Main diagram creation page
│
├── lib/
│   ├── server/                # Server-side only code
│   │   ├── ai-model-service.ts         # AI model abstraction (Anthropic/OpenAI)
│   │   ├── chat-service.ts             # Main chat orchestrator
│   │   ├── chat-request-processor.ts   # Request preparation
│   │   ├── chat-response-service.ts    # Response generation with streaming
│   │   ├── d2-server-compiler.ts       # Server-side D2 compiler
│   │   ├── unified-auth.ts             # Session + API key authentication
│   │   └── rate-limiter.ts             # Rate limiting (Redis/memory)
│   ├── supabase/              # Supabase client factories (client/server/middleware)
│   ├── cache/                 # Cache implementations (Redis/memory)
│   ├── config.ts              # Centralized config with lazy loading
│   ├── d2-client-compiler.ts  # Client-side WASM compiler
│   ├── model-pricing.ts       # Token pricing and credit calculation
│   └── message-utils.ts       # Message transformation utilities
│
├── prisma/                    # Database functions (NOT schema)
│   ├── userFunctions.ts
│   ├── diagramFunctions.ts
│   ├── workspaceFunctions.ts
│   ├── subscriptionFunctions.ts
│   └── creditFunctions.ts
│
├── hooks/                     # React hooks
│   ├── useChatInterface.ts    # Chat state management
│   ├── useD2CodeProcessor.ts  # D2 extraction from AI streams
│   └── useWorkspaceCache.ts   # Client-side workspace caching
│
└── types/                     # TypeScript type definitions
```

**Important Note**: Database functions are in `src/prisma/`, while the actual schema is in `prisma/schema.prisma` at the project root.

## Critical Design Decisions

### 1. Cost-Based Credit System
Credits are calculated based on actual API cost, not just token count:
- **1 credit = $0.003 USD** (cost of 1,000 base input tokens)
- Cache reads (90% cheaper) use fewer credits
- Output tokens (5x more expensive) properly reflected
- Formula: `credits = Math.ceil(totalCost / 0.003)`

### 2. Dual Authentication
- **Session Auth**: Supabase for web UI (Google OAuth)
- **API Keys**: For programmatic access
- Unified middleware checks API key first, falls back to session

### 3. Streaming Architecture
- AI responses stream in real-time using Vercel AI SDK's `streamText`
- D2 code extracted incrementally from markdown code blocks
- Compilation debounced to avoid excessive renders
- Only one streaming compilation active at a time (cancels previous)

### 4. Configuration Management
- Centralized in `src/lib/config.ts` with lazy loading
- Validates only when accessed (prevents build-time errors)
- Clear error messages for missing/invalid variables
- Usage: `import { config } from '@/lib/config'`

### 5. Diagram Versioning
- Every change creates a new `DiagramRevision` with auto-incrementing version
- Immutable revision history for rollback capability
- Compilation errors preserved but don't block saves
- Unique constraint: `(diagramId, version)`

### 6. Database Connection Strategy
- **Pooler URL** (`DATABASE_URL`): For all queries in serverless functions
- **Direct URL** (`SUPABASE_DIRECT_URL`): For migrations only
- Configured in `prisma/schema.prisma`

## Development Guidelines

### Code Style (from .cursor/rules)
- **Understand before modifying**: Always examine existing code structure first
- **Reuse over reinvent**: Check for existing utilities before writing new code
- **Consistency**: Use shadcn/ui for all UI components
- **Theme compliance**: Follow application's color palette strictly
- **Clean code**: Write maintainable, well-structured code with reusable components
- **Documentation location**: All markdown files go in `docs/` folder (never project root)
- **Debug logging**: Use string "RAJA" in debug logs for easy cleanup

### Database Operations
- Always use Prisma functions from `src/prisma/*Functions.ts`
- Never write raw SQL unless absolutely necessary
- After schema changes: `npx prisma generate` then `npm run db:create-migration`
- Use `directUrl` for migrations, `url` for queries

### Authentication
- Server-side: Use `getUser()` from `src/lib/auth.ts`
- API routes: Use `getUserIdFromRequest()` from `src/lib/server/unified-auth.ts`
- Always check authentication before credit-consuming operations

### Credit Management
- Check credits before AI operations: `hasCreditsRemaining(userId)`
- Credits deducted automatically when conversation saved via `createDiagramConversation()`
- Never manually deduct credits - use the built-in flow

### AI Model Usage
- Access via `AIModelService.getInstance().createModelInstance()`
- Provider configured via `AI_PROVIDER` env var (anthropic/openai)
- Always use streaming for chat: `streamText()` from Vercel AI SDK
- Token usage automatically tracked in response metadata

### D2 Compilation
- Client-side: `compileD2()` from `src/lib/d2-client-compiler.ts`
- Server-side: `compileD2ServerSide()` from `src/lib/server/d2-server-compiler.ts`
- Always handle compilation errors gracefully
- Streaming compilations cancel previous ones automatically

## Environment Variables

### Required
```bash
DATABASE_URL                        # Supabase pooler URL (port 6543)
SUPABASE_DIRECT_URL                # Direct URL for migrations (port 5432)
NEXT_PUBLIC_SUPABASE_URL           # Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY      # Supabase anonymous key

AI_PROVIDER                        # "anthropic" or "openai"
ANTHROPIC_API_KEY                  # If using Anthropic
ANTHROPIC_MODEL                    # e.g., "claude-3-5-sonnet-20241022"
# OR
OPENAI_API_KEY                     # If using OpenAI
OPENAI_MODEL                       # e.g., "gpt-4o-mini"
```

### Optional (with defaults)
```bash
NODE_ENV                           # development | production
ENABLE_MOCK_RESPONSES              # "true" | "false" (default: false)
CACHE_PROVIDER                     # "memory" | "redis" (default: memory)
MAX_REQUESTS_PER_DAY_PER_FINGERPRINT  # Default: 10
NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY  # Default: 3
NEXT_PUBLIC_D2_LAYOUT              # "dagre" | "elk" (default: dagre)
NEXT_PUBLIC_D2_THEME               # "0" (default)
IMAGE_STORAGE_PROVIDER             # "local" | "vercel-blob" | "cloudflare-r2" (default: local). For vercel-blob, set BLOB_READ_WRITE_TOKEN (used automatically by @vercel/blob).
```

Use `npm run validate-config` to check your environment setup.

## Common Operations

### Creating a New API Endpoint
1. Create route file in `src/app/api/[your-endpoint]/route.ts`
2. Export `POST`, `GET`, etc. as async functions
3. Add authentication: `const { userId } = await getUserIdFromRequest(request)`
4. Use services from `src/lib/server/` for business logic
5. Return `NextResponse.json()` or streaming `Response`

### Adding a New Database Table
1. Update `prisma/schema.prisma`
2. Run `npx prisma generate`
3. Run `npm run db:create-migration`
4. Create corresponding functions in `src/prisma/[tableName]Functions.ts`
5. Add types to `src/types/` if needed

### Implementing a New Feature
1. Check existing patterns in similar features
2. Add database schema changes if needed
3. Create/update API routes in `src/app/api/`
4. Implement business logic in `src/lib/server/`
5. Build UI components following shadcn/ui patterns
6. Update documentation in `docs/` folder

### Working with the D2 Compiler
- Client compilation is asynchronous (WASM module lazy-loaded)
- Always check for `result.error` before using `result.svg`
- Streaming compilation automatically cancels previous attempts
- Use `isStreaming: true` parameter during AI response streaming

## Testing

- Simple tests: `npm test` (runs `test-simple.mjs`)
- Vitest: `npm run test:vitest`
- Unit tests located in `src/lib/__tests__/`
- D2 parser tests: `src/lib/d2-parser.test.ts`

## Debugging

- Check environment: `npm run validate-config`
- Prisma client issues: `npx prisma generate`
- Database connection: Check `DATABASE_URL` uses port 6543 (pooler)
- Migration issues: Use `SUPABASE_DIRECT_URL` with port 5432
- AI responses: Check `AI_PROVIDER` and corresponding API key
- Credit issues: Query `UserCreditBalance` table directly

## Important Files to Reference

- **Architecture deep-dive**: `docs/architecture.md` (comprehensive technical documentation)
- **Setup guide**: `docs/LOCAL_DEV_SETUP.md`
- **API reference**: `docs/API_DOCUMENTATION.md`
- **Credit system**: `docs/TOKEN_USAGE_TRACKING.md`
- **Database schema**: `prisma/schema.prisma`
- **Configuration**: `src/lib/config.ts`

## Project-Specific Conventions

- **No Prisma Accelerate** needed for local development
- **Port 6543** for pooler (DATABASE_URL), **port 5432** for direct (migrations)
- **Google OAuth only** for authentication (no email/password)
- **Workspace-based** organization (not folders)
- **Immutable revisions**: Never update existing DiagramRevision records
- **Cost-based credits**: Always use `calculateCreditsFromCost()` from `model-pricing.ts`
- **Mock mode**: Set `ENABLE_MOCK_RESPONSES=true` for testing without API keys

## Getting Started as a New Developer

1. Follow setup guide: `docs/LOCAL_DEV_SETUP.md` or `docs/QUICKSTART.md`
2. Read architecture overview: `docs/architecture.md` (sections: Entry Points, Core Components)
3. Understand the credit system: `docs/TOKEN_USAGE_TRACKING.md`
4. Explore key entry points:
   - Main chat flow: `src/app/api/chat/route.ts` → `src/lib/server/chat-service.ts`
   - Diagram UI: `src/components/DiagramChatPage.tsx`
   - Configuration: `src/lib/config.ts`
5. Run `npm run dev` and create your first diagram
