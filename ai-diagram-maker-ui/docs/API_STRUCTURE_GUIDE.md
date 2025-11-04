# API Structure & Endpoint Organization Guide

## Directory Structure

```
src/app/api/
├── v1/                          # External API v1 (stable, versioned)
│   └── diagrams/
│       ├── generate/
│       │   └── route.ts        # POST /api/v1/diagrams/generate
│       └── stream/             # Future: streaming endpoint
│           └── route.ts        # POST /api/v1/diagrams/stream
│
├── chat/                        # Internal UI endpoint
│   └── route.ts                # POST /api/chat
├── compile-d2/                  # Internal UI endpoint
│   └── route.ts                # POST /api/compile-d2
└── [other internal endpoints]   # Other UI-specific endpoints
```

## Endpoint Categories

### External API (v1) - `/api/v1/*`

**Purpose**: Stable, public-facing API for external integrations

**Characteristics**:
- ✅ Versioned (v1, v2, etc.)
- ✅ API key authentication required
- ✅ Documented for external consumers
- ✅ Rate limited
- ✅ SLA guarantees
- ✅ Backward compatibility within version

**Current Endpoints**:
```
POST /api/v1/diagrams/generate   # Non-streaming diagram generation
```

**Future Endpoints**:
```
POST /api/v1/diagrams/stream     # Streaming diagram generation
GET  /api/v1/diagrams/{id}       # Get diagram by ID
PUT  /api/v1/diagrams/{id}       # Update diagram
DELETE /api/v1/diagrams/{id}     # Delete diagram
GET  /api/v1/workspaces          # List user workspaces
POST /api/v1/webhooks            # Register webhooks
```

### Internal API - `/api/*` (no version prefix)

**Purpose**: Endpoints used by the Next.js UI only

**Characteristics**:
- ❌ Not versioned
- ✅ Session-based authentication
- ❌ Not documented for external use
- ✅ Can change without notice
- ✅ Optimized for UI performance

**Current Endpoints**:
```
POST /api/chat                   # Streaming chat for UI
POST /api/compile-d2             # D2 compilation for UI
POST /api/export-png             # PNG export for UI
GET  /api/api-keys               # API key management UI
POST /api/api-keys               # Create API key
```

## Naming Conventions

### 1. Non-Streaming vs Streaming Endpoints

**Option A: Separate Routes (Recommended)**
```
POST /api/v1/diagrams/generate   # Non-streaming (current)
POST /api/v1/diagrams/stream     # Streaming (future)
```
✅ Clear separation
✅ Easy to apply different middleware
✅ Different response types (JSON vs SSE)

**Option B: Sub-route**
```
POST /api/v1/diagrams/generate         # Non-streaming
POST /api/v1/diagrams/generate/stream  # Streaming
```
✅ Groups related functionality
⚠️ Nested routes can be confusing

**Option C: Query Parameter**
```
POST /api/v1/diagrams/generate?stream=true
```
❌ Not RESTful
❌ Different response types from same endpoint

### 2. Resource-Based Naming

Follow REST conventions:
```
GET    /api/v1/diagrams          # List diagrams
POST   /api/v1/diagrams          # Create diagram
GET    /api/v1/diagrams/{id}     # Get specific diagram
PUT    /api/v1/diagrams/{id}     # Update diagram
DELETE /api/v1/diagrams/{id}     # Delete diagram
```

### 3. Action-Based Naming (when REST doesn't fit)

For operations that don't map to CRUD:
```
POST /api/v1/diagrams/generate          # Generate new diagram from prompt
POST /api/v1/diagrams/stream            # Stream generation process
POST /api/v1/diagrams/{id}/export       # Export diagram
POST /api/v1/diagrams/{id}/duplicate    # Duplicate diagram
POST /api/v1/diagrams/batch             # Batch operations
```

## Future Streaming Endpoint Design

### Recommended Approach

**Endpoint**: `POST /api/v1/diagrams/stream`

**Request**:
```typescript
{
  userPrompt: string;
  diagramType?: string;
  browserFingerprint?: string;
}
```

**Response**: Server-Sent Events (SSE) stream
```
event: thinking
data: {"stage": "analyzing", "message": "Understanding your requirements..."}

event: code_chunk
data: {"chunk": "title: {\n  label: \"Architecture\"\n"}

event: code_chunk
data: {"chunk": "}\n\nfrontend: React App\n"}

event: compilation
data: {"status": "compiling", "progress": 50}

event: complete
data: {"svg": "<svg>...</svg>", "d2Code": "..."}

event: error
data: {"error": "Compilation failed", "details": "..."}
```

**Benefits**:
- Real-time feedback for long-running operations
- Better UX for users watching generation
- Can cancel mid-stream
- Progress updates

### File Structure for Streaming

```typescript
// src/app/api/v1/diagrams/stream/route.ts
import { getUserIdFromRequest } from "@/lib/server/unified-auth";
import { streamDiagramGeneration } from "@/lib/server/diagram-streaming-service";

export async function POST(req: Request) {
  const auth = await getUserIdFromRequest();
  if (!auth) return new Response('Unauthorized', { status: 401 });
  
  const body = await req.json();
  
  // Return SSE stream
  return streamDiagramGeneration({
    userPrompt: body.userPrompt,
    diagramType: body.diagramType,
    userId: auth.userId,
  });
}
```

## API Versioning Strategy

### When to Create a New Version

Create v2 when you need to:
- Change request/response structure in a breaking way
- Remove endpoints
- Change authentication mechanisms
- Modify core behavior in incompatible ways

### Maintaining Multiple Versions

```
src/app/api/
├── v1/
│   └── diagrams/
│       ├── generate/route.ts    # v1 implementation
│       └── stream/route.ts
└── v2/
    └── diagrams/
        ├── generate/route.ts    # v2 with breaking changes
        └── stream/route.ts
```

**Shared Logic**:
```typescript
// src/lib/server/diagram-generation/
├── v1/
│   └── generator.ts             # v1-specific logic
├── v2/
│   └── generator.ts             # v2-specific logic
└── shared/
    ├── d2-compiler.ts           # Shared utilities
    └── validators.ts
```

### Version Lifecycle

1. **v1** - Current stable version
2. **v2** - New version with improvements
3. **v1** - Deprecated (6-12 months notice)
4. **v1** - Sunset (removed)

## URL Path Confusion

### Question: "Will /api/ prefix confuse with src/app/api directory?"

**Answer**: No confusion because:

1. **File Path** (development): `src/app/api/v1/diagrams/generate/route.ts`
2. **URL Path** (runtime): `/api/v1/diagrams/generate`

The `src/app/api` folder is Next.js convention - everything inside automatically becomes an API route with `/api/` prefix.

### Mapping Examples

| File Location | URL |
|---------------|-----|
| `src/app/api/v1/diagrams/generate/route.ts` | `/api/v1/diagrams/generate` |
| `src/app/api/v1/diagrams/stream/route.ts` | `/api/v1/diagrams/stream` |
| `src/app/api/chat/route.ts` | `/api/chat` |
| `src/app/api/compile-d2/route.ts` | `/api/compile-d2` |

### Clear Separation Strategy

If you want even clearer separation, use prefixes in the URLs:

```
# External APIs
/api/v1/diagrams/generate        ← API key required
/api/v1/diagrams/stream          ← API key required

# Internal APIs (used by UI)
/api/internal/chat               ← Session required
/api/internal/compile-d2         ← Session required
```

File structure:
```
src/app/api/
├── v1/                  # External
│   └── diagrams/...
└── internal/            # Internal
    ├── chat/...
    └── compile-d2/...
```

## Recommendations Summary

✅ **Use**: `/api/v1/` for all external/public APIs
✅ **Use**: `/api/v1/diagrams/generate` (non-streaming)
✅ **Use**: `/api/v1/diagrams/stream` (streaming - future)
✅ **Keep**: `/api/chat` and other UI endpoints unversioned
✅ **Apply**: Different middleware for v1 vs internal APIs
✅ **Document**: Only v1 endpoints in public documentation
✅ **Version**: Only when breaking changes are needed

This structure provides:
- Clear separation between public and internal APIs
- Professional, industry-standard versioning
- Easy to maintain and extend
- Self-documenting URL structure
- Future-proof for API evolution

