# API Key Authentication - Migration Guide

## Quick Start

Follow these steps to enable API key authentication in your application:

### 1. Run the Database Migration

```bash
npx prisma migrate dev --name add_api_key_table
```

This will create the new `ApiKey` table with all necessary indexes and relationships.

### 2. Generate Prisma Client

```bash
npx prisma generate
```

This updates your Prisma client to include the new `ApiKey` model.

### 3. Verify Migration

Check that the migration was successful:

```bash
npx prisma studio
```

You should see the new `ApiKey` table in Prisma Studio.

## What Changed

### ✅ New Files Created

1. **`/src/prisma/apiKeyFunctions.ts`**
   - API key CRUD operations
   - Key generation and validation
   - Secure hashing functions

2. **`/src/lib/server/unified-auth.ts`**
   - Unified authentication (API key + session)
   - Backward compatible with existing code
   - Drop-in replacement for session-utils

3. **`/src/app/api/api-keys/route.ts`**
   - POST: Create new API key
   - GET: List user's API keys

4. **`/src/app/api/api-keys/[id]/route.ts`**
   - GET: Get specific API key
   - PATCH: Revoke API key
   - DELETE: Delete API key permanently

5. **`/API_KEYS_DOCUMENTATION.md`**
   - Complete API documentation
   - Usage examples
   - Security best practices

### ✅ Modified Files

1. **`/prisma/schema.prisma`**
   - Added `ApiKey` model
   - Added relationship to `Users` table
   - Added optimized indexes

2. **`/src/lib/server/chat-service.ts`**
   - Updated to use `unified-auth` instead of `session-utils`

3. **`/src/app/actions/diagram-actions.ts`**
   - Updated to use `unified-auth` instead of `session-utils`

4. **`/src/app/actions/dashboard-actions.ts`**
   - Updated to use `unified-auth` instead of `session-utils`

5. **`/src/app/api/credits/details/route.ts`**
   - Updated to use `unified-auth` instead of `session-utils`

6. **`/src/app/api/credits/check/route.ts`**
   - Updated to use `unified-auth` instead of `session-utils`

## Backward Compatibility

✅ **100% Backward Compatible**

- All existing session-based authentication continues to work
- No changes needed to existing client code
- API endpoints automatically support both auth methods
- Credit tracking works identically for both methods

The unified auth system checks for API keys first, then falls back to session auth, ensuring seamless operation.

## Testing the Implementation

### 1. Create an API Key (via existing session)

First, log in to your app normally, then:

```bash
curl -X POST http://localhost:3000/api/api-keys \
  -H "Cookie: your-session-cookie" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test API Key"
  }'
```

Save the returned `apiKey` value - you'll need it for the next step.

### 2. Test API Key Authentication

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Authorization: Bearer ak_live_xxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {
        "role": "user",
        "content": "Create a simple flowchart"
      }
    ],
    "workspaceId": "your-workspace-id"
  }'
```

### 3. Verify in Database

Check that the conversation was logged:

```sql
SELECT * FROM "DiagramConversation" 
WHERE "userId" = 'your-user-id' 
ORDER BY "createdAt" DESC 
LIMIT 1;
```

Check credit usage:

```sql
SELECT * FROM "UserCreditBalance" 
WHERE "userId" = 'your-user-id';
```

Check API key usage:

```sql
SELECT * FROM "ApiKey" 
WHERE "userId" = 'your-user-id';
```

The `lastUsedAt` field should be updated.

## Security Checklist

- [x] API keys are hashed with SHA-256 before storage
- [x] Plain text keys only shown once during creation
- [x] Keys can be revoked or deleted
- [x] Optional expiration dates supported
- [x] Last used timestamp tracked
- [x] User can only access their own keys
- [x] Proper indexes for fast lookup

## Production Deployment

### Environment Variables

No new environment variables required! The implementation uses existing Supabase and database configurations.

### Deployment Steps

1. **Run migration in production:**
   ```bash
   npx prisma migrate deploy
   ```

2. **Restart your application** to load the updated code

3. **Monitor logs** for any authentication issues

4. **Create test API key** and verify functionality

## Common Issues

### Issue: "Cannot find module '@/lib/server/unified-auth'"

**Solution:** Restart your TypeScript server or rebuild the project:
```bash
npm run build
```

### Issue: Migration fails with "relation already exists"

**Solution:** The table might already exist. Check with:
```bash
npx prisma db pull
```

If the table exists, mark the migration as applied:
```bash
npx prisma migrate resolve --applied add_api_key_table
```

### Issue: API key authentication not working

**Debug steps:**
1. Check that the Authorization header is being sent
2. Verify the API key format (should start with `ak_live_`)
3. Check database for the key hash
4. Look at server logs for authentication errors

## Next Steps

### Recommended: Build a UI for API Key Management

Consider creating a user-facing page for API key management:

1. **Settings/API Keys Page** (`/settings/api-keys`)
   - List all API keys
   - Create new keys
   - Revoke/delete keys
   - Show last used timestamp
   - Display usage analytics

### Optional: Add Rate Limiting

Implement rate limiting per API key:

```typescript
// Example: src/lib/server/rate-limiter.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "1 h"),
});

export async function checkRateLimit(apiKeyId: string) {
  const { success } = await ratelimit.limit(apiKeyId);
  return success;
}
```

### Optional: Per-Key Analytics

Add usage tracking per API key:

```prisma
model ApiKeyUsage {
  id          String   @id @default(cuid())
  apiKeyId    String
  requestCount Int     @default(0)
  creditsUsed Decimal  @db.Decimal(10, 4)
  date        DateTime @db.Date
  
  apiKey      ApiKey   @relation(fields: [apiKeyId], references: [id])
  
  @@unique([apiKeyId, date])
  @@index([apiKeyId, date])
}
```

## Support

For questions or issues:
1. Check `API_KEYS_DOCUMENTATION.md` for detailed API docs
2. Review the implementation in `/src/lib/server/unified-auth.ts`
3. Check server logs for authentication errors

## Rollback Plan

If you need to rollback this feature:

1. **Revert code changes:**
   ```bash
   git revert <commit-hash>
   ```

2. **Keep the database table** (recommended) - it won't interfere with anything

3. **Or, drop the table** (not recommended unless necessary):
   ```sql
   DROP TABLE "ApiKey" CASCADE;
   ```

Note: Dropping the table will delete all API keys permanently.

