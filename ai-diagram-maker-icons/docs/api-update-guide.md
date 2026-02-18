# API Update Guide: Adding or Changing Endpoints

This guide walks through the complete workflow any developer follows after adding or modifying an API route. It covers three parallel tasks that must stay in sync:

1. **OpenAPI spec** (`specs/openapi-v1.yaml`) — source of truth for client code generation
2. **Zod schemas** (`lib/types/api.ts`) — source of truth for server-side runtime validation
3. **Client code regeneration** — run in the consumer app after the spec changes

> **Related docs**: [API Versioning Guide](api-versioning-guide.md) · [Client Setup Guide](client-setup-guide.md) · [OpenAPI Spec README](../specs/README.md)

---

## Step 0 — Is this a breaking change?

Before touching any file, decide which update path applies.

| Change type | Examples | Action |
|---|---|---|
| Non-breaking | Add optional field, add new endpoint, add enum value | Update `openapi-v1.yaml` in-place |
| Breaking | Remove field, rename field, change field type, remove endpoint | Create `openapi-v2.yaml` + new routes |

See [API Versioning Guide](api-versioning-guide.md) for the full rules. The rest of this guide assumes a **non-breaking, in-place update to v1**.

---

## Step A — Update the OpenAPI Spec

**File**: `specs/openapi-v1.yaml`

### A1. Add the path block

Add a new entry under `paths:`. The indentation level must match existing paths.

```yaml
paths:
  # ... existing paths ...

  /your/new/path:          # relative to the server base URL (/api/v1)
    get:                   # or post, put, delete
      summary: One-line description shown in docs
      description: |
        Longer description. Explain behaviour, edge cases,
        and any important constraints.
      operationId: getYourResource   # see naming convention below
      tags:
        - icons            # must match an existing tag, or add a new one
```

### A2. Follow the operationId naming convention

`operationId` values become function names in generated clients. Keep them consistent:

| HTTP method | Pattern | Example |
|---|---|---|
| GET (list) | `list{Resources}` | `listLibraries` |
| GET (single) | `get{Resource}By{Field}` | `getIconById` |
| POST (action) | `{verb}{Resource}` | `searchIcons`, `batchSmartSearchIcons` |
| POST (create) | `create{Resource}` | `createIcon` |
| DELETE | `delete{Resource}` | `deleteIcon` |

### A3. Add parameters (GET) or requestBody (POST)

**GET with path parameter:**

```yaml
      parameters:
        - name: id
          in: path
          required: true
          description: Unique icon identifier
          schema:
            type: string
            pattern: '^[a-z0-9-]+$'
          example: "terrastruct-database-postgres-7f3a91"
```

**GET with query parameters:**

```yaml
      parameters:
        - name: limit
          in: query
          required: false
          description: Maximum number of results
          schema:
            type: integer
            minimum: 1
            maximum: 100
            default: 20
```

**POST with request body:**

```yaml
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/YourRequestSchema'
            examples:
              basicExample:
                summary: Basic usage
                value:
                  field1: "example value"
```

### A4. Add response definitions

Every operation must document at least `200`, `401`, and `500`. Add `400` for endpoints that accept a request body, and `404` for endpoints that look up a specific resource.

```yaml
      responses:
        '200':
          description: Successful operation
          headers:
            X-API-Version:
              description: API version
              schema:
                type: string
                example: v1
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/YourResultSchema'
              examples:
                success:
                  summary: Successful response
                  value:
                    items: []
                    total: 0

        '400':
          description: Invalid request body
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'

        '401':
          description: Unauthorized - Invalid or missing API key
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'

        '404':
          description: Resource not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'

        '500':
          description: Internal server error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'
```

### A5. Add new schemas under `components/schemas`

Reuse existing schemas via `$ref` wherever possible. Only add a new schema when the shape is genuinely new.

```yaml
components:
  schemas:
    # ... existing schemas ...

    YourRequestSchema:
      type: object
      required:
        - requiredField
      properties:
        requiredField:
          type: string
          minLength: 1
          maxLength: 200
          description: What this field means
          example: "example value"
        optionalField:
          type: integer
          minimum: 1
          maximum: 100
          default: 20
          description: Optional with a default

    YourResultSchema:
      type: object
      required:
        - items
        - total
      properties:
        items:
          type: array
          items:
            $ref: '#/components/schemas/Icon'  # reuse existing Icon schema
        total:
          type: integer
          minimum: 0
          description: Total number of matching items
```

### A6. Validate the spec

```bash
npx @redocly/cli lint specs/openapi-v1.yaml
```

Fix any errors before proceeding. Common mistakes:
- Missing `operationId`
- `$ref` pointing to a schema that does not exist
- Response body defined without a `content` key

---

## Step B — Sync the Zod Schemas

**File**: `lib/types/api.ts`

Every OpenAPI schema added in Step A needs a matching Zod schema here. The Zod schema is used by the route handler to validate requests and type-check responses at runtime.

### B1. Naming conventions

| OpenAPI schema name | Zod schema name | Exported type name |
|---|---|---|
| `YourRequestSchema` | `YourRequestSchema` | `YourRequest` |
| `YourResultSchema` | `YourResultSchema` | `YourResult` |
| `YourItem` | `YourItemSchema` | `YourItem` |

Keep names identical between the OpenAPI spec and the Zod file to make cross-referencing easy.

### B2. Add Zod schemas

Add new schemas at the end of the file, or grouped logically near related schemas. Always export both the schema constant and the inferred TypeScript type.

```typescript
/**
 * Your request schema
 * Represents a POST/GET request to <describe endpoint>
 */
export const YourRequestSchema = z.object({
  requiredField: z
    .string()
    .min(1, "Required field must be at least 1 character")
    .max(200, "Required field must not exceed 200 characters")
    .describe("What this field means"),

  optionalField: z
    .number()
    .int()
    .min(1, "Must be at least 1")
    .max(100, "Must not exceed 100")
    .default(20)
    .optional()
    .describe("Optional with a default"),
});

export type YourRequest = z.infer<typeof YourRequestSchema>;

/**
 * Your result schema
 * Represents the response from <describe endpoint>
 */
export const YourResultSchema = z.object({
  items: z
    .array(IconSchema)          // reuse existing schema
    .describe("Array of matched items"),

  total: z
    .number()
    .int()
    .min(0)
    .describe("Total number of matches"),
});

export type YourResult = z.infer<typeof YourResultSchema>;
```

### B3. Keep enums aligned

When an OpenAPI schema uses an `enum`, the Zod schema must use `z.enum([...])` with exactly the same values.

**OpenAPI:**

```yaml
source:
  type: string
  enum: [terrastruct, local, custom]
```

**Zod:**

```typescript
source: z.enum(["terrastruct", "local", "custom"]).optional()
```

Reuse existing enum schemas (like `IconCategorySchema`) instead of redefining them.

### B4. Use the Zod schema in the route handler

In the route file, parse the incoming request with the schema before any business logic:

```typescript
// app/api/v1/your/new/path/route.ts
import { YourRequestSchema } from "@/lib/types/api";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = YourRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_REQUEST", message: parsed.error.message },
      { status: 400 }
    );
  }

  const { requiredField, optionalField } = parsed.data;
  // ... business logic
}
```

---

## Step C — Regenerate the Client (ai-diagram-maker-ui)

After the OpenAPI spec is updated and committed, run the following in the **consumer application** (e.g., `ai-diagram-maker-ui`):

### C1. Pull the latest spec

```bash
git pull origin main
```

The updated `specs/openapi-v1.yaml` is pulled as part of the shared git repo.

### C2. Regenerate

```bash
npm run generate:api
```

This runs `npx orval --config orval.config.ts` and regenerates:

| Generated file | Contents |
|---|---|
| `lib/api/icon-api/icon-api.ts` | Typed API functions and React Query hooks |
| `lib/api/icon-api/icon-api.zod.ts` | Runtime Zod schemas (if configured) |
| `lib/api/icon-api/icon-api.msw.ts` | MSW mock handlers for testing |

The new `operationId` from the spec becomes both a typed function and a React Query hook:

```typescript
// Generated function (use in Server Components)
import { yourNewEndpoint } from '@/lib/api/icon-api/icon-api';

// Generated hook (use in Client Components)
import { useYourNewEndpoint } from '@/lib/api/icon-api/icon-api';
```

### C3. Fix TypeScript errors

If the spec change added required fields that existing code does not pass, TypeScript will surface compile errors. Fix them before committing.

### C4. Commit generated files

```bash
git add lib/api/icon-api/
git commit -m "chore: regenerate icon API client after <endpoint> addition"
```

> Generated files should be committed so CI/CD does not require Orval to be installed in every pipeline.

---

## Quick-Reference Checklist

Copy this into a PR description or ticket when updating the API.

```
## API Update Checklist

### Server (ai-diagram-maker-icons)
- [ ] Decided: breaking (needs v2) or non-breaking (update v1 in-place)
- [ ] Added path block to `specs/openapi-v1.yaml` with operationId, tags, parameters/requestBody, responses
- [ ] Added new schemas to `components/schemas` in the spec (or reused existing $ref)
- [ ] Spec validated: `npx @redocly/cli lint specs/openapi-v1.yaml`
- [ ] Added matching Zod schema(s) to `lib/types/api.ts`
- [ ] Zod schema used in route handler with `.safeParse()`
- [ ] Route handler returns `X-API-Version: v1` header
- [ ] Tests updated / added

### Client (consumer app)
- [ ] Pulled latest spec (`git pull`)
- [ ] Ran `npm run generate:api`
- [ ] TypeScript errors resolved
- [ ] Generated files committed
- [ ] Integration tested against local dev server
```

---

## Worked Example — Adding `GET /icons/libraries`

This example adds a new endpoint that returns the list of icon libraries (storage sources) with metadata. It is a non-breaking addition.

### Example A — OpenAPI spec changes

Add the path block (after `/categories`, before `/health`):

```yaml
  /icons/libraries:
    get:
      summary: List icon libraries
      description: |
        Retrieve a list of all available icon libraries (storage sources)
        with icon counts and metadata.
      operationId: listLibraries
      tags:
        - icons

      responses:
        '200':
          description: List of icon libraries
          headers:
            X-API-Version:
              description: API version
              schema:
                type: string
                example: v1
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/LibraryListResult'
              example:
                libraries:
                  - id: terrastruct
                    name: Terrastruct
                    iconCount: 480
                  - id: local
                    name: Local
                    iconCount: 43
                total: 2

        '401':
          description: Unauthorized - Invalid or missing API key
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'

        '500':
          description: Internal server error
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiError'
```

Add the new schemas under `components/schemas`:

```yaml
    Library:
      type: object
      required:
        - id
        - name
        - iconCount
      properties:
        id:
          type: string
          enum: [terrastruct, local, custom]
          description: Library identifier (matches storageSource values)
          example: "terrastruct"
        name:
          type: string
          minLength: 1
          maxLength: 50
          description: Human-readable display name
          example: "Terrastruct"
        iconCount:
          type: integer
          minimum: 0
          description: Number of icons in this library
          example: 480

    LibraryListResult:
      type: object
      required:
        - libraries
        - total
      properties:
        libraries:
          type: array
          items:
            $ref: '#/components/schemas/Library'
          description: Array of available libraries
        total:
          type: integer
          minimum: 0
          description: Total number of libraries
          example: 2
```

Validate:

```bash
npx @redocly/cli lint specs/openapi-v1.yaml
```

### Example B — Zod schema changes

Add to `lib/types/api.ts`:

```typescript
/**
 * Library schema
 * Represents an icon library (storage source) with metadata
 */
export const LibrarySchema = z.object({
  id: z
    .enum(["terrastruct", "local", "custom"])
    .describe("Library identifier (matches storageSource values)"),

  name: z
    .string()
    .min(1)
    .max(50)
    .describe("Human-readable display name"),

  iconCount: z
    .number()
    .int()
    .min(0)
    .describe("Number of icons in this library"),
});

export type Library = z.infer<typeof LibrarySchema>;

/**
 * Library list result schema
 * Response from GET /icons/libraries
 */
export const LibraryListResultSchema = z.object({
  libraries: z
    .array(LibrarySchema)
    .describe("Array of available libraries"),

  total: z
    .number()
    .int()
    .min(0)
    .describe("Total number of libraries"),
});

export type LibraryListResult = z.infer<typeof LibraryListResultSchema>;
```

### Example C — New route handler

Create `app/api/v1/icons/libraries/route.ts`:

```typescript
import { NextRequest, NextResponse } from "next/server";
import { LibraryListResultSchema } from "@/lib/types/api";
import { iconService } from "@/lib/services/icon-service";

export async function GET(request: NextRequest) {
  const libraries = await iconService.listLibraries();

  const result = LibraryListResultSchema.parse({
    libraries,
    total: libraries.length,
  });

  return NextResponse.json(result, {
    headers: {
      "X-API-Version": "v1",
    },
  });
}
```

### Example D — Client regeneration (consumer app)

```bash
# Pull the spec update
git pull origin main

# Regenerate
npm run generate:api

# The following are now available in the generated client:
# listLibraries()             — typed async function
# useListLibraries()          — React Query hook
# Library, LibraryListResult  — TypeScript types
```

Usage in a Server Component:

```typescript
import { listLibraries } from '@/lib/api/icon-api/icon-api';

export default async function LibrariesPage() {
  const { libraries, total } = await listLibraries();
  return <ul>{libraries.map(lib => <li key={lib.id}>{lib.name} ({lib.iconCount})</li>)}</ul>;
}
```

Usage in a Client Component:

```typescript
'use client';
import { useListLibraries } from '@/lib/api/icon-api/icon-api';

export function LibraryFilter() {
  const { data, isLoading } = useListLibraries();
  if (isLoading) return <span>Loading...</span>;
  return (
    <select>
      {data?.libraries.map(lib => (
        <option key={lib.id} value={lib.id}>{lib.name}</option>
      ))}
    </select>
  );
}
```

---

## Troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| `operationId` not unique | Two operations share the same ID | Rename one following the naming convention |
| `$ref` not found | Schema name in `$ref` does not match `components/schemas` key | Check spelling; YAML keys are case-sensitive |
| Orval error: unknown schema | New `$ref` in spec but schema not defined | Add the schema under `components/schemas` |
| TypeScript error after regeneration | New required field not passed by existing code | Update call sites, or make the field optional in the spec |
| Zod parse failure at runtime | Spec and Zod schema out of sync | Ensure field names, types, and enum values match exactly |
| `lint` fails with `unused component` | Schema defined but not referenced by any path | Remove the schema or reference it in a path |
