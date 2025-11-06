# Rate Limiting Implementation Guide

## Overview

This guide covers the browser fingerprint-based rate limiting implementation using a cache abstraction that supports both Redis (production) and in-memory (local development) backends.

## Architecture

```
┌─────────────────────────────────────────────────┐
│  API Route (/api/v1/diagrams/generate)         │
│  - Validates browserFingerprint                 │
│  - Checks rate limit before processing          │
│  - Returns 429 if limit exceeded                │
└──────────────────┬──────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────┐
│  RateLimiter Service                            │
│  - Tracks requests per fingerprint              │
│  - Daily limits with automatic reset            │
│  - Configurable max requests per day            │
└──────────────────┬──────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────┐
│  Cache Factory (Abstraction Layer)             │
│  - Automatically selects cache provider         │
│  - Environment-based configuration              │
└──────────────────┬──────────────────────────────┘
                   │
         ┌─────────┴─────────┐
         ▼                   ▼
┌──────────────────┐  ┌──────────────────┐
│  RedisCache      │  │  MemoryCache     │
│  (Production)    │  │  (Development)   │
│  - Upstash Redis │  │  - In-memory Map │
│  - Persistent    │  │  - No setup      │
│  - Scalable      │  │  - Auto cleanup  │
└──────────────────┘  └──────────────────┘
```

## Features

✅ **Browser Fingerprint-Based Rate Limiting**
- Track requests per unique browser fingerprint
- Daily limits with automatic reset at midnight UTC
- Configurable max requests per day

✅ **Cache Abstraction**
- Seamless switching between Redis and Memory cache
- Environment variable configuration
- Graceful fallback on Redis errors

✅ **Production-Ready**
- Redis for distributed rate limiting
- Upstash Redis (serverless-friendly)
- HTTP-based, perfect for Vercel

✅ **Developer-Friendly**
- In-memory cache for local development
- No external dependencies required locally
- Automatic TTL and cleanup

✅ **Comprehensive Response Headers**
- `X-RateLimit-Limit`: Total requests allowed per day
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: When the limit resets (ISO 8601)
- `Retry-After`: Seconds until reset (on 429 responses)

## Environment Variables

Add these to your `.env` file:

### Required Configuration

```bash
# Rate Limiting Configuration
MAX_REQUESTS_PER_DAY_PER_FINGERPRINT=10  # Max requests per day per fingerprint
CACHE_PROVIDER=memory                     # 'memory' for local, 'redis' for production
```

### Redis Configuration (Production Only)

```bash
# Redis Configuration (from Vercel/Upstash)
REDIS_URL=https://your-redis-url.upstash.io
REDIS_TOKEN=your-redis-token
```

## Local Development Setup

### 1. Install Dependencies

```bash
npm install @upstash/redis
```

### 2. Configure Environment Variables

Create or update your `.env.local` file:

```bash
# Use memory cache for local development (no Redis required)
CACHE_PROVIDER=memory
MAX_REQUESTS_PER_DAY_PER_FINGERPRINT=10
```

### 3. Start Development Server

```bash
npm run dev
```

That's it! The in-memory cache will be used automatically. No Redis setup required for local development.

## Vercel Production Setup

### Step 1: Install Upstash Redis on Vercel

#### Option A: Through Vercel Dashboard (Recommended)

1. **Navigate to your Vercel project**
   - Go to https://vercel.com
   - Select your project

2. **Go to Storage tab**
   - Click on "Storage" in the top navigation
   - Click "Create Database"

3. **Select Redis**
   - Choose "Redis (by Upstash)"
   - Click "Continue"

4. **Configure Database**
   - Choose a name (e.g., "ai-diagram-maker-redis")
   - Select a region (choose closest to your primary users)
   - Click "Create"

5. **Connect to Project**
   - Vercel will automatically add these environment variables:
     - `REDIS_URL`
     - `REDIS_TOKEN`
   - Click "Connect" to link the database to your project

#### Option B: Through Upstash Dashboard

1. **Create Upstash Account**
   - Go to https://upstash.com
   - Sign up or log in

2. **Create Redis Database**
   - Click "Create Database"
   - Choose:
     - Name: `ai-diagram-maker-redis`
     - Type: Regional (or Global for multi-region)
     - Region: Choose closest to your users
     - TLS: Enabled (recommended)

3. **Get Connection Details**
   - Click on your database
   - Copy the REST API credentials:
     - UPSTASH_REDIS_REST_URL
     - UPSTASH_REDIS_REST_TOKEN

4. **Add to Vercel**
   - Go to your Vercel project settings
   - Navigate to "Environment Variables"
   - Add:
     ```
     REDIS_URL=<your-upstash-redis-rest-url>
     REDIS_TOKEN=<your-upstash-redis-rest-token>
     ```

### Step 2: Configure Environment Variables in Vercel

Add or update the following environment variables in your Vercel project:

```bash
# Rate Limiting
CACHE_PROVIDER=redis
MAX_REQUESTS_PER_DAY_PER_FINGERPRINT=100  # Adjust based on your plan

# Redis (automatically added if using Vercel integration)
REDIS_URL=https://your-redis-url.upstash.io
REDIS_TOKEN=your-redis-token
```

**To add environment variables:**

1. Go to your project in Vercel Dashboard
2. Click "Settings"
3. Click "Environment Variables"
4. Add each variable with appropriate values
5. Select environments (Production, Preview, Development)
6. Click "Save"

### Step 3: Deploy

```bash
# Deploy to Vercel
vercel --prod
```

Or push to your connected Git repository for automatic deployment.

### Step 4: Verify Setup

Test the rate limiting endpoint:

```bash
curl -X POST https://your-app.vercel.app/api/v1/diagrams/generate \
  -H "Authorization: Bearer ak_live_your_api_key" \
  -H "Content-Type: application/json" \
  -d '{
    "userPrompt": "Create a simple flowchart",
    "browserFingerprint": "test-fingerprint-123"
  }'
```

Check the response headers:
- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`

## API Response Examples

### Successful Request

```json
{
  "success": true,
  "svg": "...",
  "d2Code": "...",
  "text": "..."
}
```

**Response Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 2025-10-04T00:00:00.000Z
```

### Rate Limit Exceeded (429)

```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "details": "Maximum 100 requests per day exceeded. Please try again after 2025-10-04T00:00:00.000Z",
  "rateLimitError": {
    "limit": 100,
    "remaining": 0,
    "resetAt": "2025-10-04T00:00:00.000Z",
    "retryAfter": 43200
  }
}
```

**Response Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 2025-10-04T00:00:00.000Z
Retry-After: 43200
```

## Implementation Details

### Cache Key Format

```
rate_limit:fingerprint:{fingerprint}:{YYYY-MM-DD}
```

Example: `rate_limit:fingerprint:abc123def456:2025-10-03`

### Reset Behavior

- Resets automatically at midnight UTC each day
- TTL set to seconds until midnight on first request
- Old keys expire automatically (no cleanup needed)

### Rate Limit Algorithm

1. **On Request:**
   - Extract browser fingerprint from request body
   - Generate cache key: `rate_limit:fingerprint:{fingerprint}:{today}`
   - Get current count from cache
   - Check if count >= max limit
     - If yes: Return 429 with rate limit info
     - If no: Increment counter and proceed

2. **On Success:**
   - Add rate limit headers to response
   - Return 200 with diagram data

### Cache Provider Selection

The cache provider is automatically selected based on the `CACHE_PROVIDER` environment variable:

```typescript
// Automatic selection
if (process.env.CACHE_PROVIDER === 'redis') {
  // Use RedisCache (production)
  // Requires REDIS_URL and REDIS_TOKEN
} else {
  // Use MemoryCache (development)
  // No external dependencies
}
```

### Fallback Behavior

If Redis initialization fails, the system automatically falls back to MemoryCache:

```typescript
try {
  cache = new RedisCache();
} catch (error) {
  console.warn('Falling back to MemoryCache');
  cache = new MemoryCache();
}
```

## Monitoring and Debugging

### Check Rate Limit Status

```bash
# Check current status without incrementing
curl -X GET https://your-app.vercel.app/api/v1/diagrams/generate
```

### View Logs in Vercel

1. Go to your Vercel project
2. Click "Deployments"
3. Select a deployment
4. Click "View Function Logs"

Look for:
- `✅ Rate limit check passed`
- `⚠️  Rate limit exceeded`
- `🔧 RateLimiter initialized`
- `✅ RedisCache initialized`

### Common Log Messages

```
🔧 Initializing cache with provider: redis
✅ RedisCache initialized (production mode)
🔧 RateLimiter initialized with limit: 100 requests/day
✅ Rate limit check passed for fingerprint: abc123... (5/100, 95 remaining)
⚠️  Rate limit exceeded for fingerprint: abc123...
```

## Troubleshooting

### Issue: Redis Connection Error

**Symptom:** `❌ Failed to initialize cache: Redis configuration missing`

**Solution:**
1. Verify `REDIS_URL` and `REDIS_TOKEN` are set in Vercel
2. Check Upstash dashboard for correct credentials
3. Ensure TLS is enabled in Upstash settings

### Issue: Rate Limit Not Working Locally

**Symptom:** Rate limit headers not appearing

**Solution:**
1. Ensure `.env.local` has `CACHE_PROVIDER=memory`
2. Verify `MAX_REQUESTS_PER_DAY_PER_FINGERPRINT` is set
3. Restart development server

### Issue: Rate Limit Persists After Midnight

**Symptom:** Limit doesn't reset at midnight

**Solution:**
- Check server timezone (should use UTC)
- Verify TTL is set correctly
- Look for logs showing expiration time

### Issue: MemoryCache in Production

**Symptom:** Rate limits reset on every deployment

**Solution:**
1. Change `CACHE_PROVIDER` to `redis` in Vercel
2. Ensure Redis credentials are set
3. Redeploy application

## Testing

### Test Rate Limiting Locally

```bash
# Test script
for i in {1..15}; do
  echo "Request $i:"
  curl -X POST http://localhost:3000/api/v1/diagrams/generate \
    -H "Authorization: Bearer ak_live_your_api_key" \
    -H "Content-Type: application/json" \
    -d '{
      "userPrompt": "Create a flowchart",
      "browserFingerprint": "test-fp-123"
    }' \
    | jq '.success, .error'
  echo "---"
done
```

### Test Rate Limit Headers

```bash
curl -i -X POST http://localhost:3000/api/v1/diagrams/generate \
  -H "Authorization: Bearer ak_live_your_api_key" \
  -H "Content-Type: application/json" \
  -d '{
    "userPrompt": "Create a flowchart",
    "browserFingerprint": "test-fp-456"
  }' \
  | grep -i "x-ratelimit"
```

## Performance Considerations

### Redis (Production)

- **Latency:** ~5-20ms per request (depending on region)
- **Throughput:** Thousands of requests per second
- **Cost:** Upstash has a free tier (10K requests/day)
- **Scalability:** Automatically handles high traffic

### Memory Cache (Development)

- **Latency:** <1ms per request
- **Throughput:** Very high (in-memory)
- **Limitation:** Not shared across instances
- **Use Case:** Local development only

## Cost Optimization

### Upstash Redis Pricing

- **Free Tier:**
  - 10,000 commands/day
  - 256 MB storage
  - Perfect for testing

- **Pay As You Go:**
  - $0.20 per 100K requests
  - Scales automatically

### Reducing Costs

1. **Optimize Cache Keys:**
   - Use daily keys (automatic expiration)
   - Don't store unnecessary data

2. **Batch Operations:**
   - Already optimized (single increment per request)

3. **Monitor Usage:**
   - Use Upstash dashboard to track usage
   - Set up alerts for high usage

## Security Considerations

### Browser Fingerprint

- Should be generated on client-side
- Include: User-Agent, Screen Resolution, Timezone, etc.
- Use a library like FingerprintJS for consistency

### Rate Limit Bypass Prevention

- Fingerprint should be hard to spoof
- Consider adding IP-based rate limiting as backup
- Monitor for suspicious patterns

### API Key + Fingerprint

- Rate limiting is per fingerprint (not per API key)
- This allows multiple users with same API key
- But limits abuse from single browser/device

## Migration Guide

### From No Rate Limiting

1. **Add Environment Variables** (see above)
2. **Deploy Code** (automatic with Git integration)
3. **Monitor Logs** for rate limiting messages
4. **Adjust Limits** as needed

### From Custom Rate Limiting

1. **Review Current Implementation**
2. **Update to Use Cache Abstraction**
3. **Migrate Data** (if needed)
4. **Test Thoroughly**
5. **Deploy Gradually**

## Future Enhancements

### Planned Features

- [ ] Per-API-key rate limiting
- [ ] Tiered rate limits (free vs paid users)
- [ ] Webhook for rate limit violations
- [ ] Analytics dashboard for rate limit metrics
- [ ] Custom rate limit windows (hourly, weekly)

### Possible Integrations

- IP-based rate limiting (using Vercel Edge Config)
- Rate limit notifications (using Loops or email)
- Usage analytics (using Vercel Analytics)

## Support

### Getting Help

- Check logs in Vercel Dashboard
- Review Upstash documentation: https://docs.upstash.com/redis
- Verify environment variables are set correctly

### Common Questions

**Q: Can I use a different Redis provider?**
A: Yes, but you'll need to update `RedisCache` class to use their SDK.

**Q: What happens if Redis goes down?**
A: The system falls back to MemoryCache and allows requests (fail-open).

**Q: Can I rate limit by IP instead?**
A: Yes, modify `RateLimiter` to use IP from request headers.

**Q: How do I test rate limiting in CI/CD?**
A: Use `CACHE_PROVIDER=memory` in test environment.

## Summary

✅ **Implemented:**
- Browser fingerprint-based rate limiting
- Cache abstraction (Redis + Memory)
- Comprehensive error handling
- Rate limit headers in responses
- Automatic reset at midnight UTC
- Configurable limits via environment variables

✅ **Ready for:**
- Local development (no setup required)
- Production deployment (Vercel + Upstash)
- High traffic (Redis clustering)
- Cost optimization (automatic expiration)

🚀 **Next Steps:**
1. Add environment variables to Vercel
2. Connect Upstash Redis database
3. Deploy and test
4. Monitor logs and adjust limits as needed

