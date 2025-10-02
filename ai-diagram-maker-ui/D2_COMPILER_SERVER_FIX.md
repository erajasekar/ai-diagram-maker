# D2 Compiler Server-Side Fix

## Problem

When `diagram-generation-service.ts` (a server-side service) called `compileD2ClientSide()` from `d2-client-compiler.ts`, it failed on Vercel with the error:

```
Error: ENOENT: no such file or directory, open '/vercel/path0/ai-diagram-maker-ui/node_modules/@terrastruct/wasm/wasm_exec.js'
```

## Root Cause

The `@terrastruct/d2` package has conditional exports based on the environment:

- **Browser**: `./dist/browser/index.js` 
- **Node.js ESM**: `./dist/node-esm/index.js`
- **Node.js CJS**: `./dist/node-cjs/index.js`

The client-side compiler (`d2-client-compiler.ts`) was designed for browser environments, but was being used in a server-side context. This caused WASM loading issues because the Node.js and browser builds handle WebAssembly differently.

## Solution

Created a **separate server-side D2 compiler** at `src/lib/server/d2-server-compiler.ts` that:

1. Uses the Node.js build of `@terrastruct/d2` (automatically selected via package.json exports)
2. Handles WASM loading properly in server environments
3. Follows the same pattern as the existing `/api/compile-d2/route.ts`

## Changes Made

### 1. Created `src/lib/server/d2-server-compiler.ts`
- New server-side D2 compilation utility
- Exports `compileD2ServerSide()` function
- Uses server D2 config from centralized config
- Proper error handling and logging

### 2. Updated `src/lib/server/diagram-generation-service.ts`
- Changed import from `compileD2ClientSide` to `compileD2ServerSide`
- Updated both regular and mock compilation paths
- Now uses server-appropriate compilation

## Architecture

```
Client-Side (Browser)
├── d2-client-compiler.ts
│   └── Uses: @terrastruct/d2 (browser build)
│   └── Used by: React hooks (useD2CodeProcessor, useRevisionViewer)

Server-Side (Node.js)
├── d2-server-compiler.ts
│   └── Uses: @terrastruct/d2 (node-esm build)
│   └── Used by: diagram-generation-service.ts
└── api/compile-d2/route.ts
    └── Uses: @terrastruct/d2 directly
```

## Usage Guidelines

- **Client-side compilation**: Use `compileD2ClientSide()` from `d2-client-compiler.ts`
  - React components
  - Hooks
  - Browser-only code

- **Server-side compilation**: Use `compileD2ServerSide()` from `d2-server-compiler.ts`
  - API routes
  - Server actions
  - Services in `/lib/server/`
  - Any Node.js environment

## Testing

Test the fix by calling the diagram generation API endpoint:

```bash
curl -X POST http://localhost:3000/api/v1/diagrams/generate \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "prompt": "Create a simple flowchart with start, process, and end",
    "diagramType": "flowchart"
  }'
```

The API should now successfully compile D2 code on the server without WASM path errors.

## Related Files

- `src/lib/server/d2-server-compiler.ts` - New server-side compiler
- `src/lib/d2-client-compiler.ts` - Existing client-side compiler (unchanged)
- `src/lib/server/diagram-generation-service.ts` - Updated to use server compiler
- `src/app/api/compile-d2/route.ts` - Reference implementation for server-side D2 usage

