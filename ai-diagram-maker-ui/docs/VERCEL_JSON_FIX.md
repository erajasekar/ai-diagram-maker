# Vercel.json Pattern Fix

## Issue
Build failed with:
```
Error: The pattern "api/**/*.ts" defined in `functions` doesn't match any Serverless Functions.
```

## Cause
The pattern `api/**/*.ts` tries to match TypeScript source files, but Vercel needs to match **function routes**, not source files.

## Fix
Changed from:
```json
{
  "functions": {
    "api/**/*.ts": {  ❌ Wrong: Matches source files
      "includeFiles": "node_modules/@terrastruct/d2/dist/node-esm/**"
    }
  }
}
```

To:
```json
{
  "functions": {
    "api/**": {  ✅ Correct: Matches function routes
      "includeFiles": "node_modules/@terrastruct/d2/dist/node-esm/**"
    }
  }
}
```

## Why This Works

- `api/**` matches all API route functions (e.g., `/api/chat`, `/api/v1/diagrams/generate`)
- Vercel applies the `includeFiles` configuration to all matching routes
- D2 WASM and worker files are now included in the deployment bundle

## Verified

✅ Local build successful
✅ Pattern matches Next.js App Router structure
✅ Ready for Vercel deployment

## Deploy Now

```bash
git add vercel.json next.config.ts
git commit -m "Fix Vercel config: Use api/** pattern for function routes"
git push
```

Or:
```bash
vercel
```

