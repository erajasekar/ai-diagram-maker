# AI Diagram Maker - Architecture Documentation

**Version:** 1.0  
**Last Updated:** November 4, 2025  
**Status:** Production

---

## Table of Contents

1. [High Level Understanding](#high-level-understanding)
2. [Technology Stack](#technology-stack)
3. [Design Decisions](#design-decisions)
4. [Getting Started](#getting-started)
5. [Entry Points](#entry-points)
6. [Components](#components)
7. [Code Map](#code-map)

---

## HIGH LEVEL UNDERSTANDING

AI Diagram Maker is a modern SaaS application that transforms natural language descriptions and code repositories into professional D2 diagrams using AI. The application leverages conversational AI to understand user intent and generate accurate system architecture diagrams, flowcharts, sequence diagrams, and more.

### Architecture Overview

The application follows a modern **full-stack serverless architecture** with clear separation between client, server, and data layers:

```mermaid
graph TB
    subgraph "Client Layer"
        A[Next.js Frontend]
        B[React 19 Components]
        C[Tailwind + shadcn/ui]
    end
    
    subgraph "API Layer"
        D[Next.js API Routes]
        E[Server Actions]
        F[Middleware]
    end
    
    subgraph "Service Layer"
        G[AI Service]
        H[D2 Compiler Service]
        I[Credit Service]
        J[Auth Service]
    end
    
    subgraph "External Services"
        K[Anthropic Claude]
        L[OpenAI GPT]
        M[Supabase Auth]
        N[LemonSqueezy]
        O[Loops Email]
    end
    
    subgraph "Data Layer"
        P[(PostgreSQL - Supabase)]
        Q[Redis Cache]
        R[Prisma ORM]
    end
    
    A --> B --> D
    D --> E --> F
    F --> G
    F --> H
    F --> I
    F --> J
    
    G --> K
    G --> L
    J --> M
    I --> N
    J --> O
    
    G --> R
    H --> R
    I --> R
    J --> R
    R --> P
    I --> Q
    
    style A fill:#e1f5ff
    style G fill:#fff4e1
    style P fill:#e8f5e9
```

### Core Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant AI Service
    participant D2 Compiler
    participant Database
    participant LLM
    
    User->>Frontend: Enter prompt "Create microservices diagram"
    Frontend->>API: POST /api/chat with messages
    API->>AI Service: Process chat request
    AI Service->>Database: Check user credits
    Database-->>AI Service: Credits available
    AI Service->>LLM: Generate D2 code (streaming)
    LLM-->>AI Service: Stream D2 code response
    AI Service-->>Frontend: Stream response chunks
    Frontend->>D2 Compiler: Compile D2 code
    D2 Compiler-->>Frontend: Return SVG diagram
    Frontend->>API: Save diagram revision
    API->>Database: Store diagram + track usage
    Database->>Database: Update credit balance
    Database-->>API: Success
    API-->>Frontend: Confirmation
    Frontend-->>User: Display diagram
```

### Key Architectural Patterns

1. **Service-Oriented Architecture**: Clear separation between AI generation, compilation, billing, and authentication services
2. **Event-Driven**: Streaming responses with real-time compilation
3. **Credit-Based Metering**: Cost-based credit system tied to actual LLM API costs
4. **Multi-Tenancy**: Workspace-based organization with user isolation
5. **Optimistic Updates**: Client-side rendering with background persistence
6. **Caching Strategy**: Multi-level caching (LLM prompt caching, Redis rate limiting, memory fallback)

---

## TECHNOLOGY STACK

### Frontend Technologies

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Next.js** | 15.5.2 | React framework with App Router |
| **React** | 19.1.0 | UI library |
| **TypeScript** | 5.x | Type-safe development |
| **Tailwind CSS** | 4.x | Utility-first CSS framework |
| **shadcn/ui** | Latest | Pre-built accessible components |
| **Radix UI** | Latest | Unstyled accessible primitives |
| **Framer Motion** | 11.11.9 | Animation library |
| **Lucide React** | 0.460.0 | Icon library |

### Backend Technologies

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Node.js** | 18+ | Runtime environment |
| **Next.js API Routes** | 15.5.2 | Serverless API endpoints |
| **Vercel AI SDK** | 5.0.29 | AI integration framework |
| **Anthropic Claude** | Latest | Primary LLM (Sonnet 4.5) |
| **OpenAI GPT** | 4.67.3 | Alternative LLM (GPT-4o-mini) |
| **D2 (@terrastruct/d2)** | 0.1.33 | Diagram compilation (WASM) |

### Database & ORM

| Technology | Version | Purpose |
|-----------|---------|---------|
| **PostgreSQL** | 15+ | Primary database (via Supabase) |
| **Prisma** | 6.15.0 | Type-safe ORM |
| **Supabase** | 2.57.2 | Database hosting + Auth |
| **Redis** | Latest | Rate limiting & caching (@upstash/redis) |

### Authentication & Payments

| Technology | Version | Purpose |
|-----------|---------|---------|
| **Supabase Auth** | 2.57.2 | Authentication (Google OAuth) |
| **LemonSqueezy** | 4.0.0 | Subscription management |
| **Loops** | 6.0.0 | Email marketing automation |

### Development Tools

| Technology | Purpose |
|-----------|---------|
| **ESLint** | Code linting |
| **Vitest** | Unit testing |
| **tsx** | TypeScript execution |
| **Turbopack** | Fast development builds |

---

## DESIGN DECISIONS

### 1. **Next.js 15 App Router**

**Decision**: Use Next.js 15 with App Router (not Pages Router)

**Rationale**:
- Server Components reduce client bundle size
- Native streaming support for AI responses
- Improved data fetching patterns
- Better TypeScript support
- Future-proof architecture

**Trade-offs**: Learning curve for developers familiar with Pages Router

### 2. **Cost-Based Credit System**

**Decision**: Calculate credits based on actual API cost, not token count

**Implementation**:
```typescript
// 1 credit = $0.003 USD (cost of 1,000 base input tokens)
const baseCostPerCredit = (1000 / 1_000_000) * pricing.baseInputTokens
const credits = Math.ceil(totalCost / baseCostPerCredit)
```

**Rationale**:
- Fair pricing: Cache reads (90% cheaper) use fewer credits
- Output tokens (5x expensive) properly reflected
- Incentivizes efficient prompting
- Transparent cost relationship

**Trade-offs**: More complex calculation, but fairer to users

### 3. **Streaming AI Responses**

**Decision**: Stream LLM responses in real-time, compile D2 incrementally

**Rationale**:
- Better user experience (immediate feedback)
- Perceived performance improvement
- Allows early error detection
- Natural conversational feel

**Implementation**:
- Uses Vercel AI SDK's `streamText` API
- Custom D2 extraction from markdown streams
- Debounced compilation to avoid excessive renders

### 4. **Workspace-Based Organization**

**Decision**: Organize diagrams into workspaces (not folders)

**Rationale**:
- Clear separation of concerns
- Future: Team collaboration support
- Better access control
- Logical grouping for projects

**Schema**:
```
Users → Workspaces → Diagrams → DiagramRevisions
```

### 5. **Client + Server D2 Compilation**

**Decision**: Compile D2 on both client and server

**Rationale**:
- **Client**: Instant feedback during editing
- **Server**: API endpoint generation without client bundle
- **WASM**: Near-native performance in browser

**Trade-offs**: Duplicate compilation logic, but optimal for each context

### 6. **Prisma with Direct URL + Pooler**

**Decision**: Use Supabase connection pooler for edge functions, direct URL for migrations

**Configuration**:
```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")      // Pooler for queries
  directUrl = env("SUPABASE_DIRECT_URL") // Direct for migrations
}
```

**Rationale**:
- Connection pooling for serverless environments
- Direct connection for migrations (required)
- Best of both worlds

### 7. **Unified Authentication (Session + API Keys)**

**Decision**: Support both session-based auth and API keys

**Rationale**:
- Session auth for web UI (Supabase)
- API keys for programmatic access
- Seamless developer experience
- Single authentication middleware

**Implementation**:
```typescript
// Check API key first, fallback to session
const auth = await getUserIdFromRequest()
// Returns: { userId, source: 'api_key' | 'session' }
```

### 8. **Centralized Configuration with Lazy Loading**

**Decision**: Single configuration file with validation and lazy loading

**Rationale**:
- Prevent premature validation during builds
- Type-safe configuration access
- Clear error messages for missing vars
- Graceful degradation

**Pattern**:
```typescript
const config = new ConfigProxy() // Lazy loads on access
console.log(config.ai.provider) // Validates only when accessed
```

### 9. **Diagram Versioning with Revisions**

**Decision**: Store every diagram change as a new revision

**Rationale**:
- Full version history
- Rollback capability
- Audit trail
- Diff support (future)

**Schema**:
```
Diagram (1) → (Many) DiagramRevision
  - version (auto-increment)
  - diagramCode
  - changeComment
  - compilationError
  - createdAt
```

### 10. **Source Control Integration (Future-Ready)**

**Decision**: Design schema to support Git integration

**Implementation**:
- `SourceControlConnection`: GitHub/GitLab OAuth
- `SourceControlRepository`: Linked repos
- `WorkspaceSourceControlSettings`: Per-workspace Git config
- `DiagramRevision.storageType`: 'database' | 'source_control'

**Rationale**: Enables auto-commit diagrams to Git repos

---

## GETTING STARTED

### Prerequisites

- **Node.js**: 18 or higher
- **npm** or **yarn**: Package manager
- **Supabase Account**: Free tier sufficient for development
- **Google Cloud Account**: For OAuth setup
- **Anthropic API Key** or **OpenAI API Key**: For AI generation

### Step 1: Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd ai-diagram-maker-ui

# Install dependencies
npm install
```

### Step 2: Environment Setup

Create `.env.local` in the project root:

```bash
# Database
DATABASE_URL="postgresql://postgres:[password]@[host]:6543/postgres?pgbouncer=true"
SUPABASE_DIRECT_URL="postgresql://postgres:[password]@[host]:5432/postgres"

# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://[project].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"

# AI Provider (choose one)
AI_PROVIDER="anthropic"  # or "openai"
ANTHROPIC_API_KEY="your-anthropic-key"
ANTHROPIC_MODEL="claude-3-5-sonnet-20241022"
# OR
OPENAI_API_KEY="your-openai-key"
OPENAI_MODEL="gpt-4o-mini"

# Application Config
NODE_ENV="development"
CACHE_PROVIDER="memory"  # Use "redis" in production
```

See `docs/LOCAL_DEV_SETUP.md` for detailed setup instructions.

### Step 3: Database Setup

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# Seed subscription plans (optional)
npm run db:seed-plans
```

### Step 4: Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Step 5: First Login

1. Click "Sign in with Google"
2. Authenticate with your Google account
3. You'll be redirected to the diagram creation page
4. Default workspace will be created automatically

### Step 6: Create Your First Diagram

1. Enter a prompt: "Create a microservices architecture diagram"
2. Watch as AI generates D2 code in real-time
3. Diagram compiles and renders automatically
4. Edit D2 code directly if needed
5. Save to your workspace

---

## ENTRY POINTS

### For New Developers

Start your exploration here to understand the codebase quickly:

### 1. **Application Root** (`src/app/layout.tsx`)

The main layout file that wraps the entire application.

**What to notice**:
- Theme provider setup (light/dark mode)
- Font configuration (Inter, Geist, Noto Sans)
- Global providers (SWR, Theme, Toast)
- Google Tag Manager integration

**Key insights**: Application uses modern React patterns with client-side providers wrapped by server components.

### 2. **Home Page** (`src/app/page.tsx`)

Entry point for authenticated users.

**Flow**:
1. Check authentication via `getUser()`
2. Redirect to `/login` if not authenticated
3. Show welcome page with navigation to diagram creation or dashboard

**Key insight**: Pages are server components by default; authentication happens server-side.

### 3. **API Routes** (`src/app/api/`)

All backend endpoints following Next.js API route conventions.

**Critical endpoints**:
- `POST /api/chat`: Main AI conversation endpoint (streaming)
- `POST /api/compile-d2`: D2 code compilation to SVG
- `POST /api/v1/diagrams/generate`: Non-streaming API for external integrations
- `GET /api/auth/callback`: OAuth callback handler
- `POST /api/webhook/lemonsqueezy`: Subscription webhooks

**Pattern**: Each route exports `POST`, `GET`, etc. as async functions.

### 4. **Chat Service** (`src/lib/server/chat-service.ts`)

Main orchestrator for all AI chat operations.

**Flow**:
```
processChatRequest() →
  1. Check mock mode
  2. Authenticate user
  3. Validate credits
  4. Process messages (ChatRequestProcessor)
  5. Generate streaming response (ChatResponseService)
  6. Return streaming Response object
```

**Key insight**: Service layer separates concerns (auth, credits, AI, errors).

### 5. **Diagram Chat Page** (`src/components/DiagramChatPage.tsx`)

Main UI component for diagram creation.

**Responsibilities**:
- Chat interface with AI
- Real-time D2 code compilation
- SVG rendering and display
- Diagram saving and revision management
- Workspace selection

**Hooks used**:
- `useChatInterface`: Manages chat state and API calls
- `useD2CodeProcessor`: Extracts D2 code from AI responses
- `useWorkspaceCache`: Caches workspace data

### 6. **Database Functions** (`src/prisma/`)

Type-safe database operations using Prisma.

**Key files**:
- `userFunctions.ts`: User CRUD operations
- `diagramFunctions.ts`: Diagram and revision management
- `workspaceFunctions.ts`: Workspace operations
- `subscriptionFunctions.ts`: Billing and credit management
- `creditFunctions.ts`: Credit balance queries

**Pattern**: Each function wraps Prisma queries with business logic and error handling.

### 7. **Configuration** (`src/lib/config.ts`)

Centralized configuration with validation.

**Usage**:
```typescript
import { config } from '@/lib/config'

// Lazy-loaded and validated on access
const apiKey = config.ai.anthropic.apiKey
const dbUrl = config.database.url
```

**Key insight**: Configuration validates only when accessed, preventing build-time errors.

### 8. **Middleware** (`middleware.ts`)

Global middleware for all requests.

**What it does**:
- Maintains Supabase session
- Refreshes auth tokens automatically
- Runs on all non-static routes

**Key insight**: Authentication is handled transparently via middleware.

---

## COMPONENTS

### Core System Components

#### 1. **Authentication System**

**Purpose**: Manage user authentication and authorization

**Key Files**:
- `src/lib/auth.ts`: Server-side auth helpers
- `src/lib/server/unified-auth.ts`: Unified session + API key auth
- `src/app/api/auth/callback/route.ts`: OAuth callback handler
- `src/lib/supabase/*`: Supabase client factories

**Architecture**:
```typescript
// Dual authentication support
getUserIdFromRequest() →
  1. Check Authorization header for API key
  2. Validate API key against database
  3. Fallback to Supabase session auth
  4. Return { userId, source }
```

**Design Patterns**:
- **Factory Pattern**: Separate client factories for server/client/middleware contexts
- **Strategy Pattern**: Different auth strategies (session vs API key)

**Key Invariants**:
- API keys are hashed (SHA-256) before storage
- Sessions are automatically refreshed by middleware
- Both auth methods use same user ID space

#### 2. **AI Model Service**

**Purpose**: Abstract LLM provider selection and model instantiation

**Key Files**:
- `src/lib/server/ai-model-service.ts`: Main service
- `src/lib/server/code2prompt-ai-model-service.ts`: Code analysis variant
- `src/lib/model-pricing.ts`: Token pricing and credit calculation

**Architecture**:
```typescript
AIModelService (Singleton)
  ├─ createModelInstance() → Returns configured model
  ├─ getCurrentModelName() → Returns active model name
  └─ getModelConfig() → Returns config object

Supports:
  - Anthropic Claude (Sonnet 4.5)
  - OpenAI GPT-4o-mini
```

**Data Structures**:
```typescript
interface ModelInstance {
  model: LanguageModel  // Vercel AI SDK model
  config: {
    provider: 'anthropic' | 'openai'
    temperature: number
    anthropicModel: string
    openaiModel: string
  }
}
```

**Design Pattern**: **Singleton** ensures single model instance configuration

**Key Invariants**:
- Provider determined by `AI_PROVIDER` env var
- Model validated at configuration load time
- Temperature defaults to 0.0 for deterministic outputs

#### 3. **D2 Compilation Service**

**Purpose**: Compile D2 diagram code into SVG graphics

**Key Files**:
- `src/lib/d2-client-compiler.ts`: Browser-side WASM compiler
- `src/lib/server/d2-server-compiler.ts`: Server-side compiler
- `src/app/api/compile-d2/route.ts`: HTTP endpoint

**Architecture**:
```typescript
// Client-side (WASM)
ClientD2Compiler
  ├─ compile(code, isStreaming) → { svg?, error? }
  ├─ cancelCurrentCompilation() → Abort in-flight compilations
  └─ initializeD2() → Lazy-load WASM module

// Server-side (Node.js)
ServerD2Compiler
  └─ compile(code) → { svg?, error? }
```

**Key Algorithm**: **Streaming Compilation Cancellation**
```typescript
1. Assign unique compilation ID
2. Create AbortController
3. Cancel previous streaming compilation if exists
4. Compile D2 code
5. Render to SVG
6. Check abort status between steps
7. Return result or cancellation error
```

**Design Pattern**: **Debouncing** - Streaming compilations cancel previous ones to avoid excessive renders

**Key Invariants**:
- WASM module loaded lazily on first use
- Only one streaming compilation active at a time
- Regular compilations run in parallel
- Compilation errors preserved with full stack traces

#### 4. **Credit Management System**

**Purpose**: Track AI usage costs and enforce credit limits

**Key Files**:
- `src/prisma/creditFunctions.ts`: Credit queries
- `src/prisma/subscriptionFunctions.ts`: Credit updates
- `src/lib/model-pricing.ts`: Cost calculations
- `src/lib/server/credit-validation-simple.ts`: Simple validation

**Data Model**:
```typescript
UserCreditBalance {
  // Plan Credits (from subscription)
  planCreditsLimit: Decimal      // Monthly allowance
  planCreditsUsed: Decimal       // Used this cycle
  planCostUsd: Decimal           // Cost in USD
  
  // Top-up Credits (purchased separately)
  topupCreditsAvailable: Decimal // Purchased credits
  topupCreditsUsed: Decimal      // Used top-up credits
  topupCostUsd: Decimal          // Cost in USD
  
  // Totals
  totalCreditsLimit: Decimal     // Plan + Top-up
  totalCreditsUsed: Decimal      // Total used
  totalCostUsd: Decimal          // Total cost
  
  // Billing Cycle
  billingCycleStartDate: DateTime
  billingCycleEndDate: DateTime
}
```

**Key Algorithms**:

**Credit Consumption Order**:
```
1. Consume plan credits first
2. If plan exhausted, consume top-up credits
3. If both exhausted, reject request
```

**Cost-Based Credit Calculation**:
```typescript
// Base: 1 credit = $0.003 (cost of 1K base input tokens)
const totalCost = 
  (inputTokens * basePrice) +
  (outputTokens * outputPrice) +
  (cachedInputTokens * cacheReadPrice) +
  (cacheWriteInputTokens * cacheWritePrice)

const credits = Math.ceil(totalCost / 0.003)
```

**Design Pattern**: **Billing Cycle Pattern** with automatic reset and rollover

**Key Invariants**:
- Credits are always positive decimals (4 decimal places)
- Top-up credits never expire
- Plan credits reset at billing cycle end
- All token types tracked separately (input, output, cache reads, cache writes)

#### 5. **Diagram Management System**

**Purpose**: Store, version, and retrieve diagrams

**Key Files**:
- `src/prisma/diagramFunctions.ts`: CRUD operations
- `src/components/DiagramChatPage.tsx`: Main UI
- `src/hooks/useChatInterface.ts`: State management

**Data Model**:
```typescript
Workspace (1) → (Many) Diagram
Diagram (1) → (Many) DiagramRevision

DiagramRevision {
  version: int                 // Auto-increment per diagram
  storageType: 'database' | 'source_control'
  diagramCode: string?         // If storageType=database
  sourceControlRef: string?    // Commit SHA if source_control
  sourceControlPath: string?   // File path in repo
  compilationError: string?    // Preserved errors
  changeComment: string?       // Version comment
}
```

**Key Algorithms**:

**Revision Creation**:
```
1. Get current max version for diagram
2. Increment version
3. Store new revision with code
4. Link to parent diagram
5. Return revision ID
```

**Auto-Save Strategy**:
- Debounce user edits (prevent excessive saves)
- Save on successful compilation
- Store compilation errors separately
- Track conversation metadata

**Design Pattern**: **Event Sourcing Lite** - All changes stored as immutable revisions

**Key Invariants**:
- Version numbers are sequential per diagram (no gaps)
- Revisions are immutable once created
- Every diagram has at least one revision
- Compilation errors preserved but don't block saves

#### 6. **Chat Response Service**

**Purpose**: Generate streaming AI responses with D2 code extraction

**Key Files**:
- `src/lib/server/chat-response-service.ts`: Response generation
- `src/lib/server/chat-request-processor.ts`: Request preparation
- `src/lib/message-utils.ts`: Message transformation

**Architecture**:
```typescript
ChatResponseService
  └─ generateStreamingResponse() →
      1. Build system prompt with D2 instructions
      2. Transform UI messages to AI SDK format
      3. Call streamText() with model instance
      4. Extract metadata (tokens, model info)
      5. Save conversation to database
      6. Return streaming Response
```

**Data Structures**:
```typescript
interface CustomUIMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  metadata?: {
    d2Code?: string
    inputTokens?: number
    outputTokens?: number
    cachedInputTokens?: number
    cacheWriteInputTokens?: number
    creditsUsed?: number
  }
}
```

**Key Algorithm**: **Message Transformation**
```typescript
// Transform UI messages → AI SDK format
// Extract D2 code from previous responses
// Add metadata back to assistant messages
transformUIMessagesToAIMessages(messages) →
  messages.map(msg => {
    if (msg.metadata?.d2Code) {
      return {
        role: msg.role,
        content: msg.content + '\n```d2\n' + msg.metadata.d2Code + '\n```'
      }
    }
    return { role: msg.role, content: msg.content }
  })
```

**Design Pattern**: **Streaming Pipeline** - Transform → Generate → Extract → Store

**Key Invariants**:
- All streaming responses include token usage metadata
- D2 code extracted via regex from markdown code blocks
- Conversation saved after stream completes (not during)
- Credits deducted only after successful completion

#### 7. **Workspace System**

**Purpose**: Organize diagrams into logical groups

**Key Files**:
- `src/prisma/workspaceFunctions.ts`: Database operations
- `src/lib/workspace-cache.ts`: Client-side caching
- `src/components/dashboard/sidebar/WorkspacesSection.tsx`: UI

**Data Model**:
```typescript
Workspace {
  id: string
  name: string
  description: string?
  userId: string
  diagrams: Diagram[]
  sourceControlSettings: WorkspaceSourceControlSettings?
}
```

**Key Algorithms**:

**Workspace Cache Strategy**:
```typescript
// Client-side caching to reduce DB queries
WorkspaceCache
  ├─ Store: localStorage (persistent)
  ├─ TTL: 5 minutes
  └─ Invalidation: On create/update/delete operations

Flow:
1. Check cache first
2. If stale/missing, fetch from API
3. Update cache with fresh data
4. Return cached data on subsequent requests
```

**Design Pattern**: **Cache-Aside Pattern** with automatic invalidation

**Key Invariants**:
- Every user has at least one workspace (default)
- Workspace names must be unique per user
- Deleting workspace cascades to all diagrams
- Default workspace created on first login

#### 8. **Rate Limiting System**

**Purpose**: Prevent abuse of API endpoints

**Key Files**:
- `src/lib/server/rate-limiter.ts`: Rate limiting logic
- `src/lib/cache/redis-cache.ts`: Redis implementation
- `src/lib/cache/memory-cache.ts`: In-memory fallback

**Architecture**:
```typescript
RateLimiter
  ├─ checkRateLimit(fingerprint) → { allowed, remaining, resetAt }
  ├─ Cache Provider: Redis (prod) | Memory (dev)
  └─ Limit: 10 requests/day per fingerprint (configurable)
```

**Key Algorithm**: **Sliding Window Counter**
```typescript
1. Generate key: rate_limit:{fingerprint}
2. Get current count from cache
3. If count >= limit, reject
4. Increment count
5. Set/update expiry to end of day (UTC)
6. Return remaining count
```

**Design Pattern**: **Strategy Pattern** - Swap cache providers without code changes

**Key Invariants**:
- Rate limit resets at midnight UTC
- Anonymous users tracked by browser fingerprint
- Authenticated users can bypass rate limits (future)
- Graceful degradation if Redis unavailable

---

## CODE MAP

### Directory Structure

```
ai-diagram-maker-ui/
├── src/
│   ├── app/                          # Next.js 15 App Router
│   │   ├── (authenticated)/          # Protected routes group
│   │   ├── api/                      # API routes (serverless functions)
│   │   │   ├── chat/                 # AI chat endpoint
│   │   │   ├── compile-d2/           # D2 compilation endpoint
│   │   │   ├── credits/              # Credit check endpoints
│   │   │   ├── v1/diagrams/generate/ # Public API for diagram generation
│   │   │   └── webhook/              # Payment webhooks
│   │   ├── actions/                  # Server actions
│   │   ├── dashboard/                # User dashboard page
│   │   ├── diagram/                  # Diagram editor page
│   │   ├── login/                    # Authentication page
│   │   ├── upgrade/                  # Upgrade/pricing page
│   │   ├── layout.tsx                # Root layout
│   │   ├── page.tsx                  # Home page
│   │   └── globals.css               # Global styles
│   │
│   ├── components/                   # React components
│   │   ├── canvas/                   # Diagram rendering components
│   │   │   ├── DiagramCanvas.tsx     # Main SVG display
│   │   │   ├── SvgRenderer.tsx       # SVG manipulation
│   │   │   ├── ZoomControls.tsx      # Pan/zoom controls
│   │   │   └── ExportMenu.tsx        # Export options (SVG, PNG)
│   │   ├── chat/                     # Chat interface components
│   │   │   ├── ChatInterface.tsx     # Main chat UI
│   │   │   ├── ChatBubble.tsx        # Message display
│   │   │   ├── ModernChatInput.tsx   # User input
│   │   │   └── code-upload/          # Code repository upload
│   │   ├── dashboard/                # Dashboard components
│   │   │   ├── DashboardContent.tsx  # Main dashboard layout
│   │   │   ├── diagram/              # Diagram cards and grid
│   │   │   ├── header/               # Dashboard header
│   │   │   └── sidebar/              # Workspace navigation
│   │   ├── editor/                   # Code editor
│   │   │   └── CodeEditor.tsx        # D2 code editor
│   │   ├── ui/                       # shadcn/ui components
│   │   │   ├── button.tsx            # Button component
│   │   │   ├── dialog.tsx            # Modal dialogs
│   │   │   ├── dropdown-menu.tsx     # Dropdown menus
│   │   │   └── ...                   # Other UI primitives
│   │   └── DiagramChatPage.tsx       # Main diagram creation page
│   │
│   ├── lib/                          # Utility libraries and services
│   │   ├── server/                   # Server-side only code
│   │   │   ├── ai-model-service.ts       # AI model abstraction
│   │   │   ├── chat-service.ts           # Main chat orchestrator
│   │   │   ├── chat-request-processor.ts # Request preparation
│   │   │   ├── chat-response-service.ts  # Response generation
│   │   │   ├── credit-validation-simple.ts # Credit checks
│   │   │   ├── d2-server-compiler.ts     # Server D2 compiler
│   │   │   ├── diagram-generation-service.ts # Non-streaming generation
│   │   │   ├── rate-limiter.ts           # Rate limiting
│   │   │   └── unified-auth.ts           # Unified authentication
│   │   ├── supabase/                 # Supabase client factories
│   │   │   ├── client.ts             # Browser client
│   │   │   ├── server.ts             # Server client
│   │   │   └── middleware.ts         # Middleware client
│   │   ├── cache/                    # Cache implementations
│   │   │   ├── cache-interface.ts    # Cache interface
│   │   │   ├── redis-cache.ts        # Redis implementation
│   │   │   └── memory-cache.ts       # In-memory fallback
│   │   ├── config.ts                 # Centralized configuration
│   │   ├── d2-client-compiler.ts     # Client-side WASM compiler
│   │   ├── model-pricing.ts          # Token pricing and credits
│   │   ├── message-utils.ts          # Message transformation
│   │   ├── auth.ts                   # Server auth helpers
│   │   └── utils.ts                  # General utilities
│   │
│   ├── prisma/                       # Database functions (NOT schema)
│   │   ├── userFunctions.ts          # User CRUD
│   │   ├── diagramFunctions.ts       # Diagram operations
│   │   ├── workspaceFunctions.ts     # Workspace operations
│   │   ├── subscriptionFunctions.ts  # Billing and credits
│   │   └── creditFunctions.ts        # Credit queries
│   │
│   ├── hooks/                        # React hooks
│   │   ├── useChatInterface.ts       # Chat state management
│   │   ├── useD2CodeProcessor.ts     # D2 extraction from streams
│   │   ├── useWorkspaceCache.ts      # Workspace caching
│   │   └── ...                       # Other custom hooks
│   │
│   ├── types/                        # TypeScript type definitions
│   │   ├── message-metadata.ts       # Chat message types
│   │   ├── diagram-types.ts          # Diagram types
│   │   └── ...                       # Other type definitions
│   │
│   └── code2prompt-api-client/       # Generated API client
│       ├── apis/                     # API endpoint clients
│       └── models/                   # API models
│
├── prisma/                           # Database schema and migrations
│   ├── schema.prisma                 # Prisma schema definition
│   └── migrations/                   # Database migrations
│
├── docs/                             # Documentation
│   ├── ARCHITECTURE.md               # This file
│   ├── LOCAL_DEV_SETUP.md            # Setup guide
│   ├── API_DOCUMENTATION.md          # API reference
│   ├── TOKEN_USAGE_TRACKING.md       # Credit system docs
│   └── ...                           # Other documentation
│
├── scripts/                          # Utility scripts
│   ├── seed-subscription-plans.ts    # Seed plans
│   ├── export-diagram-report.ts      # Analytics export
│   └── ...                           # Other scripts
│
├── public/                           # Static assets
│   ├── horizontal-logo-*.png         # Logo variations
│   └── *.svg                         # Icons
│
├── middleware.ts                     # Global middleware
├── next.config.ts                    # Next.js configuration
├── tailwind.config.ts                # Tailwind configuration
├── package.json                      # Dependencies
└── tsconfig.json                     # TypeScript config
```

### API Reference

#### REST API Endpoints

##### `POST /api/chat`

**Purpose**: Main AI chat endpoint with streaming responses

**Authentication**: Required (session or API key)

**Request Body**:
```typescript
{
  messages: CustomUIMessage[]    // Conversation history
  diagramId?: string             // Optional: diagram being edited
  d2Code?: string                // Optional: current D2 code
  workspaceId?: string           // Optional: target workspace
}
```

**Response**: Server-Sent Events (streaming)

**Example**:
```typescript
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    messages: [
      { role: 'user', content: 'Create a microservices diagram' }
    ],
    workspaceId: 'workspace-id'
  })
})

// Response is a streaming ReadableStream
const reader = response.body.getReader()
// Read chunks as they arrive
```

##### `POST /api/compile-d2`

**Purpose**: Compile D2 code to SVG

**Authentication**: None (public endpoint)

**Request Body**:
```typescript
{
  d2Code: string  // D2 diagram code
}
```

**Response**:
```typescript
{
  svg?: string      // Compiled SVG
  error?: string    // Error message if compilation failed
  details?: string  // Detailed error info
}
```

##### `POST /api/v1/diagrams/generate`

**Purpose**: Non-streaming diagram generation (for external integrations)

**Authentication**: Required (API key only)

**Headers**:
```
Authorization: Bearer <api-key>
```

**Request Body**:
```typescript
{
  userPrompt: string           // What to generate
  diagramType?: string         // Type hint (optional)
  useMock?: boolean            // Use mock data (dev only)
  browserFingerprint?: string  // For rate limiting
}
```

**Response**:
```typescript
{
  success: boolean
  svg?: string               // Compiled diagram
  d2Code?: string            // Generated D2 code
  text?: string              // LLM explanation
  error?: string             // Error message
  usage?: {                  // Token usage
    promptTokens: number
    completionTokens: number
    totalTokens: number
    cachedInputTokens?: number
    cacheWriteInputTokens?: number
  }
  modelUsed?: string         // Model name
}
```

**Rate Limits**:
- 10 requests/day per browser fingerprint (unauthenticated)
- Higher limits for authenticated users

##### `GET /api/credits/check`

**Purpose**: Check user's remaining credits

**Authentication**: Required

**Response**:
```typescript
{
  remaining: number        // Credits remaining
  limit: number            // Total credit limit
  resetDate: string        // Next reset date (ISO format)
}
```

##### `GET /api/credits/details`

**Purpose**: Get detailed credit breakdown

**Authentication**: Required

**Response**:
```typescript
{
  planCredits: {
    limit: number
    used: number
    remaining: number
    costUsd: number
  }
  topupCredits: {
    available: number
    used: number
    costUsd: number
  }
  total: {
    limit: number
    used: number
    remaining: number
    costUsd: number
  }
  billingCycle: {
    startDate: string
    endDate: string
  }
}
```

### Database Schema Overview

#### Core Tables

**Users**
- `id`: UUID (from Supabase Auth)
- `email`: Unique email address
- `fullName`: User's full name
- `image`: Profile picture URL
- Relations: workspaces, diagrams, credits, API keys

**Workspace**
- `id`: CUID
- `name`: Workspace name
- `userId`: Owner
- Relations: diagrams, sourceControlSettings

**Diagram**
- `id`: CUID
- `title`: Diagram title
- `workspaceId`: Parent workspace
- Relations: revisions, conversations

**DiagramRevision**
- `id`: CUID
- `diagramId`: Parent diagram
- `version`: Sequential version number
- `diagramCode`: D2 code (if storageType=database)
- `compilationError`: Preserved errors
- Unique constraint: `(diagramId, version)`

**UserCreditBalance**
- `userId`: Unique user ID
- Plan credits: limit, used, cost
- Top-up credits: available, used, cost
- Total: limit, used, cost
- Billing cycle: start date, end date

**DiagramConversation**
- `id`: CUID
- `userId`: User who created conversation
- `diagramId`: Related diagram (optional)
- Token tracking: input, output, cached, cache writes
- `creditsUsed`: Credits consumed
- `costUsd`: Actual cost in USD
- `modelUsed`: AI model name

**SubscriptionPlan**
- `id`: CUID
- `name`: Plan name (Free, Pro, Enterprise)
- `productId`: LemonSqueezy product ID
- Relations: properties, users

**UserPlan**
- `userId`: Unique user ID
- `planId`: Subscription plan
- LemonSqueezy: subscription ID, order ID, variant ID
- `status`: active, cancelled, expired
- `validUntil`: Expiration date

#### Supporting Tables

**ApiKey**
- `id`: CUID
- `userId`: Owner
- `name`: Key name (user-defined)
- `keyHash`: SHA-256 hash of API key
- `isActive`: Enabled/disabled
- `expiresAt`: Optional expiration

**SourceControlConnection** (Future)
- `id`: CUID
- `userId`: Owner
- `provider`: github, gitlab, bitbucket
- OAuth tokens (encrypted)

**SourceControlRepository** (Future)
- `id`: CUID
- `connectionId`: Parent connection
- `fullName`: "owner/repo"
- `defaultBranch`: Main branch

**WorkspaceSourceControlSettings** (Future)
- `workspaceId`: Unique workspace
- `repositoryId`: Linked repo
- `storagePreference`: database | source_control
- `branch`: Target branch
- `autoCommit`: Auto-commit on save

### Configuration Reference

Environment variables are managed through `src/lib/config.ts`.

#### Required Variables

```bash
# Database
DATABASE_URL="postgresql://..."
SUPABASE_DIRECT_URL="postgresql://..."

# Supabase
NEXT_PUBLIC_SUPABASE_URL="https://..."
NEXT_PUBLIC_SUPABASE_ANON_KEY="..."

# AI Provider (one required)
AI_PROVIDER="anthropic"
ANTHROPIC_API_KEY="..."
# OR
AI_PROVIDER="openai"
OPENAI_API_KEY="..."
```

#### Optional Variables

```bash
# Application
NODE_ENV="development"
ENABLE_MOCK_RESPONSES="false"
NEXT_PUBLIC_MAX_LLM_D2_CODE_RETRY="3"

# D2 Configuration
NEXT_PUBLIC_D2_LAYOUT="dagre"  # or "elk"
NEXT_PUBLIC_D2_THEME="0"
D2_LAYOUT="dagre"
D2_THEME="0"

# Rate Limiting
MAX_REQUESTS_PER_DAY_PER_FINGERPRINT="10"
CACHE_PROVIDER="memory"  # or "redis"

# Redis (if CACHE_PROVIDER="redis")
REDIS_URL="..."
REDIS_TOKEN="..."

# Payments
LEMONSQUEEZY_API_KEY="..."
LEMONSQUEEZY_WEBHOOK_SECRET="..."

# Analytics
NEXT_PUBLIC_GTM_ID="..."

# Email
LOOPS_API_KEY="..."

# Code2Prompt (optional)
CODE2PROMPT_SERVER_URL="..."
CODE2PROMPT_SERVER_API_KEY="..."
```

### Common Operations

#### Creating a Diagram

```typescript
// Client-side
import { createDiagram } from '@/prisma/diagramFunctions'

const diagram = await createDiagram({
  title: 'My Diagram',
  workspaceId: 'workspace-id',
  userId: 'user-id',
  d2Code: 'A -> B: Connection',
  compilationError: null
})
```

#### Saving a Diagram Revision

```typescript
import { createDiagramRevision } from '@/prisma/diagramFunctions'

const revision = await createDiagramRevision({
  diagramId: 'diagram-id',
  userId: 'user-id',
  d2Code: 'A -> B: Updated connection',
  changeComment: 'Updated connection label',
  compilationError: null
})
```

#### Checking User Credits

```typescript
import { hasCreditsRemaining } from '@/prisma/creditFunctions'

const hasCredits = await hasCreditsRemaining('user-id')
if (!hasCredits) {
  // Show upgrade prompt
}
```

#### Deducting Credits

```typescript
import { updateUserCreditBalance } from '@/prisma/subscriptionFunctions'

// Credits are deducted automatically when conversation is saved
await createDiagramConversation({
  userId: 'user-id',
  diagramId: 'diagram-id',
  prompt: 'User prompt',
  llmResponse: 'AI response',
  inputTokens: 1000,
  outputTokens: 2000,
  creditsUsed: 5,
  costUsd: 0.015,
  modelUsed: 'anthropic:claude-3-5-sonnet-20241022'
})
// This automatically calls updateUserCreditBalance internally
```

#### Compiling D2 Code

```typescript
// Client-side
import { compileD2 } from '@/lib/d2-client-compiler'

const result = await compileD2('A -> B: Connection')
if (result.svg) {
  // Display SVG
} else {
  // Show error: result.error
}

// Server-side
import { compileD2ServerSide } from '@/lib/server/d2-server-compiler'

const result = await compileD2ServerSide('A -> B: Connection')
```

---

## Contributing

For contribution guidelines and development workflows, see `CONTRIBUTING.md`.

## Additional Documentation

- **[Local Development Setup](./LOCAL_DEV_SETUP.md)**: Detailed setup instructions
- **[API Documentation](./API_DOCUMENTATION.md)**: Complete API reference
- **[Token Usage Tracking](./TOKEN_USAGE_TRACKING.md)**: Credit system details
- **[Database Schema](../prisma/schema.prisma)**: Full schema definition

---

**Document Version**: 1.0  
**Last Updated**: November 4, 2025  
**Maintainer**: Development Team

