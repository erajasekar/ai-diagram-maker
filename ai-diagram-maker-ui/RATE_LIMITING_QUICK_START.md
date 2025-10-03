# Rate Limiting Quick Start Guide

## TL;DR

### Local Development (No Setup Required)

Add to `.env.local`:

```bash
CACHE_PROVIDER=memory
MAX_REQUESTS_PER_DAY_PER_FINGERPRINT=10
```

Start dev server:

```bash
npm run dev
```

Done! ✅

### Production (Vercel + Redis)

1. **Install Upstash Redis via Vercel Dashboard:**
   - Go to your Vercel project → Storage → Create Database → Redis
   - Vercel automatically adds `REDIS_URL` and `REDIS_TOKEN`

2. **Add Rate Limit Config to Vercel:**
   ```bash
   CACHE_PROVIDER=redis
   MAX_REQUESTS_PER_DAY_PER_FINGERPRINT=100
   ```

3. **Deploy:**
   ```bash
   git push
   # Or: vercel --prod
   ```

Done! ✅

## What Was Implemented

✅ Browser fingerprint-based rate limiting  
✅ Configurable daily request limits  
✅ Redis cache for production (persistent, scalable)  
✅ Memory cache for local dev (zero setup)  
✅ Automatic cache provider selection  
✅ Rate limit headers in API responses  
✅ Automatic reset at midnight UTC  

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `MAX_REQUESTS_PER_DAY_PER_FINGERPRINT` | Yes | `10` | Max requests per fingerprint per day |
| `CACHE_PROVIDER` | Yes | `memory` | `memory` or `redis` |
| `REDIS_URL` | If using Redis | - | Redis connection URL (from Upstash) |
| `REDIS_TOKEN` | If using Redis | - | Redis auth token (from Upstash) |

## API Response Headers

All responses include these headers (when `browserFingerprint` is provided):

- `X-RateLimit-Limit`: Total allowed requests per day
- `X-RateLimit-Remaining`: Remaining requests today
- `X-RateLimit-Reset`: When limit resets (ISO 8601 timestamp)
- `Retry-After`: Seconds until reset (on 429 errors only)

## Testing

### Test Rate Limiting

```bash
# Make 15 requests to test the limit
for i in {1..15}; do
  echo "Request $i:"
  curl -X POST http://localhost:3000/api/v1/diagrams/generate \
    -H "Authorization: Bearer your_api_key" \
    -H "Content-Type: application/json" \
    -d '{
      "userPrompt": "Create a flowchart",
      "browserFingerprint": "test-fp-123"
    }' | jq '.success, .error'
  echo "---"
done
```

### Check Rate Limit Headers

```bash
curl -i http://localhost:3000/api/v1/diagrams/generate \
  -X POST \
  -H "Authorization: Bearer your_api_key" \
  -H "Content-Type: application/json" \
  -d '{
    "userPrompt": "Create a flowchart",
    "browserFingerprint": "test-fp-456"
  }' | grep -i "x-ratelimit"
```

## Response Examples

### Success (200)

```json
{
  "success": true,
  "svg": "...",
  "d2Code": "...",
  "text": "..."
}
```

Headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 2025-10-04T00:00:00.000Z
```

### Rate Limited (429)

```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "details": "Maximum 100 requests per day exceeded...",
  "rateLimitError": {
    "limit": 100,
    "remaining": 0,
    "resetAt": "2025-10-04T00:00:00.000Z",
    "retryAfter": 43200
  }
}
```

Headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 2025-10-04T00:00:00.000Z
Retry-After: 43200
```

## Files Created

```
src/
├── lib/
│   ├── config.ts                      # Updated with rate limit config
│   ├── cache/
│   │   ├── cache-interface.ts         # Cache abstraction interface
│   │   ├── memory-cache.ts            # In-memory cache (local dev)
│   │   ├── redis-cache.ts             # Redis cache (production)
│   │   └── cache-factory.ts           # Auto-selects cache provider
│   └── server/
│       └── rate-limiter.ts            # Rate limiting service
└── app/
    └── api/
        └── v1/
            └── diagrams/
                └── generate/
                    └── route.ts        # Updated with rate limiting
```

## Architecture Diagram

```
Request with browserFingerprint
         │
         ▼
    Rate Limiter
         │
         ├─ Check count in cache
         │   │
         │   ├─ Count >= Limit?
         │   │   ├─ Yes → Return 429
         │   │   └─ No  → Increment & continue
         │   │
         │   └─ Cache (auto-selected)
         │       ├─ Redis (production)
         │       └─ Memory (development)
         │
         ▼
    Generate Diagram
         │
         ▼
    Return 200 with rate limit headers
```

## Troubleshooting

### "Redis configuration missing" error

**Cause:** `CACHE_PROVIDER=redis` but `REDIS_URL` or `REDIS_TOKEN` not set

**Fix:** 
1. Set `CACHE_PROVIDER=memory` for local dev, OR
2. Add Redis credentials from Upstash

### Rate limit not working

**Check:**
1. Is `browserFingerprint` being sent in request body?
2. Are environment variables set correctly?
3. Check logs for rate limit messages

### Rate limit resets on every deployment

**Cause:** Using `CACHE_PROVIDER=memory` in production

**Fix:** Switch to `CACHE_PROVIDER=redis` in Vercel

## Cost Estimate

### Upstash Redis (Free Tier)

- 10,000 commands/day
- 256 MB storage
- Perfect for small to medium apps

### Upstash Redis (Paid)

- $0.20 per 100K requests
- Pay only for what you use
- Example: 1M requests/month = ~$2/month

## Next Steps

1. ✅ Add environment variables
2. ✅ Test locally with memory cache
3. ✅ Set up Upstash Redis on Vercel
4. ✅ Deploy to production
5. ✅ Monitor logs and adjust limits

## Full Documentation

See [RATE_LIMITING_SETUP_GUIDE.md](./RATE_LIMITING_SETUP_GUIDE.md) for:
- Detailed architecture explanation
- Step-by-step Vercel setup
- Security considerations
- Performance optimization
- Advanced troubleshooting

## Support

- Check Vercel logs for rate limiting messages
- Look for log prefixes: `🔧`, `✅`, `⚠️`, `❌`
- Upstash docs: https://docs.upstash.com/redis
- Vercel docs: https://vercel.com/docs/storage/vercel-kv

