# D2 Compiler Vercel Deployment Guide

## Problem

The `@terrastruct/d2` Node.js library requires access to WASM files and worker threads that aren't automatically bundled by Vercel's serverless build process, causing this error:

```
Error: ENOENT: no such file or directory, open '/vercel/path0/ai-diagram-maker-ui/node_modules/@terrastruct/wasm/wasm_exec.js'
Error: Cannot find module '/vercel/path0/ai-diagram-maker-ui/node_modules/@terrastruct/d2/dist/node-esm/worker.js'
```

## Solution: Multiple Approaches

### Approach 1: Vercel Configuration (Recommended)

**What it does**: Explicitly includes D2 WASM/worker files in the Vercel deployment.

**File**: `vercel.json`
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

### Approach 2: Next.js Webpack Configuration

**What it does**: Prevents bundling of D2 and properly handles WASM files.

**File**: `next.config.ts`
```typescript
experimental: {
  serverComponentsExternalPackages: ['@terrastruct/d2'],
},
webpack: (config, { isServer }) => {
  if (isServer) {
    config.module.rules.push({
      test: /\.wasm$/,
      type: 'asset/resource',
    });
    config.module.rules.push({
      test: /worker\.js$/,
      type: 'asset/resource',
    });
  }
  return config;
}
```

### Approach 3: Environment Variables (If needed)

Add to `.env` or Vercel environment variables:
```bash
# Force Node.js module resolution
NODE_OPTIONS="--no-experimental-fetch"
```

## Files Required by D2

The D2 library needs these files at runtime:
1. `node_modules/@terrastruct/d2/dist/node-esm/wasm_exec.js`
2. `node_modules/@terrastruct/d2/dist/node-esm/d2.wasm`
3. `node_modules/@terrastruct/d2/dist/node-esm/worker.js`
4. `node_modules/@terrastruct/d2/dist/node-esm/elk.js`

## Testing the Configuration

### 1. Build Locally
```bash
npm run build
```

Check for any webpack warnings about D2 or WASM files.

### 2. Test Locally with Production Build
```bash
npm run build
npm start
```

Test the API endpoint:
```bash
curl -X POST http://localhost:3000/api/v1/diagrams/generate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "userPrompt": "Create a simple flowchart",
    "useMock": true
  }'
```

### 3. Deploy to Vercel Preview

```bash
vercel
```

After deployment, check:
- Build logs for D2-related warnings
- Function logs for ENOENT errors
- Test the API endpoint on preview URL

### 4. Check Vercel Function Output

In Vercel dashboard:
1. Go to your deployment
2. Click "Functions" tab
3. Look at function size and included files
4. Check runtime logs for errors

## Troubleshooting

### Issue: Still getting ENOENT errors

**Try**: More specific includeFiles pattern
```json
{
  "functions": {
    "api/**/*.ts": {
      "includeFiles": [
        "node_modules/@terrastruct/d2/dist/node-esm/wasm_exec.js",
        "node_modules/@terrastruct/d2/dist/node-esm/d2.wasm",
        "node_modules/@terrastruct/d2/dist/node-esm/worker.js",
        "node_modules/@terrastruct/d2/dist/node-esm/elk.js"
      ]
    }
  }
}
```

### Issue: Worker thread errors

**Check**: Vercel's Node.js runtime version
- Ensure you're using Node.js 18+ in Vercel
- Add to `package.json`:
```json
{
  "engines": {
    "node": ">=18.0.0"
  }
}
```

### Issue: Function size limit exceeded

**Options**:
1. Use Edge Runtime (if compatible):
```typescript
export const runtime = 'edge';
```

2. Increase function size limit (Pro/Enterprise only)

3. Fall back to client-side compilation

### Issue: Import errors during build

**Try**: Add to `next.config.ts`:
```typescript
webpack: (config) => {
  config.resolve.extensionAlias = {
    '.js': ['.ts', '.tsx', '.js', '.jsx'],
  };
  return config;
}
```

## Alternative: Client-Side Compilation

If server-side compilation continues to fail, you can fall back to client-side:

```typescript
// In diagram-generation-service.ts
export interface DiagramGenerationResponse {
  success: boolean;
  d2Code?: string;  // Return D2 code
  svg?: string;      // Only if server-side works
  // ...
}
```

Then compile on the client using `d2-client-compiler.ts`.

## Monitoring

After deployment, monitor:
1. **Function Duration**: D2 compilation adds 500-2000ms
2. **Function Memory**: D2 uses 200-500MB RAM
3. **Cold Starts**: First compilation is slower
4. **Error Rate**: Watch for ENOENT errors in logs

## Vercel Limits to Consider

- **Function Size**: Max 50MB (Hobby), 250MB (Pro)
- **Function Memory**: 1GB (Hobby), configurable (Pro)
- **Function Duration**: 10s (Hobby), 60s (Pro)
- **Node.js Version**: Use 18+ for best compatibility

## Success Indicators

✅ Build completes without D2/WASM warnings
✅ No ENOENT errors in function logs
✅ API returns SVG successfully
✅ Function completes in <3s
✅ No worker thread errors

## Support Resources

- [Vercel Functions Documentation](https://vercel.com/docs/functions)
- [Vercel includeFiles](https://vercel.com/docs/functions/serverless-functions/configuration#includefiles)
- [Next.js Webpack Configuration](https://nextjs.org/docs/api-reference/next.config.js/custom-webpack-config)
- [@terrastruct/d2 GitHub](https://github.com/terrastruct/d2)

