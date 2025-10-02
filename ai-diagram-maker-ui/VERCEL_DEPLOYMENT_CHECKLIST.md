# Vercel Deployment Checklist for D2 Compiler

## Pre-Deployment Configuration

### ✅ Files Created/Updated

1. **`vercel.json`** - Includes D2 WASM/worker files in deployment
2. **`next.config.ts`** - Webpack config for WASM + external packages
3. **`src/lib/server/d2-server-compiler.ts`** - Server-side D2 compiler

### Configuration Summary

#### vercel.json
```json
{
  "functions": {
    "api/**/*.ts": {
      "includeFiles": "node_modules/@terrastruct/d2/dist/node-esm/**"
    },
    ".next/server/**/*.js": {
      "includeFiles": "node_modules/@terrastruct/d2/dist/node-esm/**"
    }
  }
}
```

#### next.config.ts
- ✅ `serverExternalPackages: ['@terrastruct/d2']`
- ✅ Webpack rules for `.wasm` files
- ✅ Webpack rules for `worker.js` files

## Deployment Steps

### 1. Local Testing
```bash
# Clean build
rm -rf .next
npm run build

# Test production build locally
npm start

# Test API endpoint
curl -X POST http://localhost:3000/api/v1/diagrams/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{"userPrompt": "test", "useMock": true}'
```

### 2. Deploy to Vercel Preview
```bash
# Deploy to preview
vercel

# Or push to git (if auto-deploy enabled)
git add .
git commit -m "Configure D2 for Vercel"
git push
```

### 3. Monitor Deployment

**Check Build Logs:**
- ✅ No WASM-related errors
- ✅ No "Cannot find module" errors
- ✅ Build completes successfully

**Check Function Logs:**
```bash
vercel logs YOUR_DEPLOYMENT_URL
```

Look for:
- ❌ `ENOENT` errors (file not found)
- ❌ `Cannot find module` errors
- ✅ Successful D2 compilation logs

### 4. Test Deployed API

```bash
# Replace with your Vercel URL
curl -X POST https://your-app.vercel.app/api/v1/diagrams/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "userPrompt": "Create a simple flowchart",
    "diagramType": "flowchart",
    "useMock": true
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "svg": "<svg>...</svg>",
  "d2Code": "...",
  "text": "..."
}
```

## Troubleshooting

### Issue: Still Getting ENOENT Errors

**Solution 1**: More specific includeFiles
```json
{
  "functions": {
    "api/**": {
      "includeFiles": [
        "node_modules/@terrastruct/d2/dist/node-esm/wasm_exec.js",
        "node_modules/@terrastruct/d2/dist/node-esm/d2.wasm",
        "node_modules/@terrastruct/d2/dist/node-esm/worker.js",
        "node_modules/@terrastruct/d2/dist/node-esm/elk.js",
        "node_modules/@terrastruct/d2/dist/node-esm/**"
      ]
    }
  }
}
```
**Note**: Use `api/**` to match all API routes (not `api/**/*.ts`).

**Solution 2**: Check Node.js version
```json
// package.json
{
  "engines": {
    "node": ">=18.0.0"
  }
}
```

**Solution 3**: Add environment variable in Vercel
```
NODE_ENV=production
```

### Issue: Worker Thread Errors

**Check**: Vercel function region
- Some regions may have limited worker thread support
- Try different regions if issues persist

**Fallback**: Use client-side compilation
- Return D2 code only from API
- Compile in browser using `d2-client-compiler.ts`

### Issue: Function Timeout

**Causes**:
- D2 compilation is slow (500-2000ms)
- Cold starts add latency

**Solutions**:
1. Upgrade Vercel plan for longer timeouts
2. Optimize D2 code generation (simpler diagrams)
3. Use caching for repeated requests

### Issue: Function Size Limit

**Check function size**:
- Hobby: 50MB limit
- Pro: 250MB limit

**If exceeded**:
```bash
# Check .next/server size
du -sh .next/server
```

**Reduce size**:
- Remove unused dependencies
- Use dynamic imports
- Consider Edge Runtime

## Vercel Environment Variables

Set these in Vercel Dashboard → Settings → Environment Variables:

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
DATABASE_URL=your_database_url

# AI Provider (one of these)
ANTHROPIC_API_KEY=your_anthropic_key
# OR
OPENAI_API_KEY=your_openai_key

# Optional D2 Configuration
D2_LAYOUT=dagre
D2_THEME=0
NEXT_PUBLIC_D2_LAYOUT=dagre
NEXT_PUBLIC_D2_THEME=0
```

## Monitoring Post-Deployment

### 1. Check Function Metrics

In Vercel Dashboard:
- **Invocations**: Should increase with usage
- **Duration**: Should be 500-2000ms for D2 compilation
- **Errors**: Should be 0% (or very low)
- **Cold Boot**: First request slower (2-5s)

### 2. Check Logs

```bash
# Real-time logs
vercel logs --follow

# Filter for errors
vercel logs --output | grep -i error
```

Look for:
- `D2_SERVER_COMPILER` log messages
- Compilation success/failure
- ENOENT or module errors

### 3. Test Edge Cases

```bash
# Test invalid D2 code
curl -X POST https://your-app.vercel.app/api/v1/diagrams/generate \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"userPrompt": "invalid syntax here{{{", "useMock": false}'

# Test large diagram
curl -X POST https://your-app.vercel.app/api/v1/diagrams/generate \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"userPrompt": "Create a complex architecture with 50 components"}'
```

## Success Criteria

- ✅ Build completes without errors
- ✅ No ENOENT errors in production logs
- ✅ API returns SVG successfully
- ✅ Function completes in <3s
- ✅ No worker thread errors
- ✅ Works on cold starts
- ✅ Works after re-deployment

## Rollback Plan

If deployment fails:

```bash
# Revert to previous deployment
vercel rollback

# Or use client-side compilation
# Remove server-side D2 compilation
# Return d2Code only from API
# Compile in browser
```

## Next Steps

1. ✅ Deploy to preview
2. ✅ Test all API endpoints
3. ✅ Monitor for 24 hours
4. ✅ Deploy to production
5. ✅ Update API documentation

## Support

If issues persist:
1. Check [Vercel Functions Docs](https://vercel.com/docs/functions)
2. Review [D2 GitHub Issues](https://github.com/terrastruct/d2/issues)
3. Open issue with deployment logs
4. Consider client-side compilation fallback

