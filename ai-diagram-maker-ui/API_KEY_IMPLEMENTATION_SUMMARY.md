# API Key Authentication - Implementation Summary

## Overview

Successfully implemented API key authentication for creating diagrams from external applications. The implementation is **100% backward compatible** with existing session-based authentication.

## Key Features

✅ **Unified Authentication System**
- Supports both API key and session-based authentication
- API key checked first, falls back to session
- Drop-in replacement for existing auth code

✅ **Secure API Key Management**
- Keys hashed with SHA-256 before storage
- Plain text shown only once at creation
- Support for expiration dates
- Active/inactive status tracking
- Last used timestamp

✅ **User-Level Credit Tracking**
- Credits tracked at user level (not per API key)
- Same credit system for both auth methods
- Logged in `DiagramConversation` table
- Tracked in `UserCreditBalance` table

✅ **Backward Compatible**
- All existing functionality unchanged
- No breaking changes to client code
- Session authentication still works
- Existing API routes support both methods

## Architecture

### Database Schema

```
ApiKey Table
├── id (cuid)
├── userId (foreign key to Users)
├── name (user-friendly identifier)
├── keyHash (SHA-256 hash, unique)
├── lastUsedAt (timestamp)
├── expiresAt (optional)
├── isActive (boolean)
├── createdAt
└── updatedAt

Indexes:
- keyHash (unique, for fast lookup)
- userId + isActive (for listing active keys)
- userId + createdAt (for chronological listing)
```

### Authentication Flow

```
1. Check Authorization header
   ├── If present → Validate API key
   │   ├── Valid → Return userId with source: 'api_key'
   │   └── Invalid → Continue to step 2
   └── If absent → Continue to step 2

2. Check Supabase session
   ├── Valid → Return userId with source: 'session'
   └── Invalid → Return null (unauthorized)
```

## Files Created

### Core Implementation
1. `/src/prisma/apiKeyFunctions.ts` - API key CRUD operations
2. `/src/lib/server/unified-auth.ts` - Unified authentication system
3. `/src/app/api/api-keys/route.ts` - Create/list endpoints
4. `/src/app/api/api-keys/[id]/route.ts` - Get/revoke/delete endpoints

### Documentation
5. `/API_KEYS_DOCUMENTATION.md` - Complete API documentation
6. `/API_KEY_MIGRATION_GUIDE.md` - Step-by-step migration guide
7. `/API_KEY_IMPLEMENTATION_SUMMARY.md` - This file

## Files Modified

### Schema
- `/prisma/schema.prisma` - Added ApiKey model and relationship

### Updated to Use Unified Auth
- `/src/lib/server/chat-service.ts`
- `/src/app/actions/diagram-actions.ts`
- `/src/app/actions/dashboard-actions.ts`
- `/src/app/api/credits/details/route.ts`
- `/src/app/api/credits/check/route.ts`

## API Endpoints

### API Key Management
- `POST /api/api-keys` - Create new API key
- `GET /api/api-keys` - List user's API keys
- `GET /api/api-keys/[id]` - Get specific API key
- `PATCH /api/api-keys/[id]` - Revoke API key
- `DELETE /api/api-keys/[id]` - Delete API key

### Diagram Creation (with API key)
- `POST /api/chat` - Create diagram (supports both auth methods)
  - Header: `Authorization: Bearer ak_live_xxxxxxxx`

## Security Features

🔒 **Key Storage**
- SHA-256 hashed before storage
- Plain text never stored
- Only shown once at creation

🔒 **Key Validation**
- Checked against hash in database
- Must be active
- Must not be expired
- Last used timestamp updated

🔒 **Access Control**
- Users can only manage their own keys
- API key grants full user access
- Credit usage tracked to user

## Usage Example

### 1. Create API Key (one-time)

```bash
curl -X POST https://your-app.com/api/api-keys \
  -H "Cookie: session-cookie" \
  -H "Content-Type: application/json" \
  -d '{"name": "Production App"}'
```

### 2. Use API Key to Create Diagrams

```bash
curl -X POST https://your-app.com/api/chat \
  -H "Authorization: Bearer ak_live_xxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "Create a flowchart"}],
    "workspaceId": "workspace-id"
  }'
```

## Next Steps to Deploy

### 1. Run Migration

```bash
# Development
npx prisma migrate dev --name add_api_key_table

# Production
npx prisma migrate deploy
```

### 2. Generate Prisma Client

```bash
npx prisma generate
```

### 3. Deploy Code

Deploy the updated code to your hosting platform.

### 4. Test

Create a test API key and verify:
- Key creation works
- Diagram creation with API key works
- Credit tracking works
- Session auth still works

## Benefits

✅ **For External Apps**
- No need for OAuth flow
- No session management
- Simple bearer token auth
- Programmatic diagram creation

✅ **For Users**
- Full control over API keys
- Can revoke anytime
- Monitor last usage
- Set expiration dates

✅ **For Development**
- Backward compatible
- No breaking changes
- Clean separation of concerns
- Easy to extend

## Future Enhancements

Consider adding:
- [ ] Rate limiting per API key
- [ ] Per-key usage analytics
- [ ] Scoped permissions (workspace-specific keys)
- [ ] Webhook events for diagram completion
- [ ] IP whitelisting
- [ ] UI for API key management in dashboard

## Testing Checklist

Before deploying to production:

- [ ] Run migration successfully
- [ ] Create test API key via session
- [ ] Create diagram using API key
- [ ] Verify credit deduction
- [ ] Verify conversation logging
- [ ] Test key revocation
- [ ] Test key deletion
- [ ] Verify session auth still works
- [ ] Check lastUsedAt updates
- [ ] Test expired key rejection

## Questions & Answers

**Q: Can users have multiple API keys?**  
A: Yes, unlimited keys per user.

**Q: Are there any rate limits?**  
A: Not yet, but easy to add with libraries like `@upstash/ratelimit`.

**Q: What happens to diagrams if a key is deleted?**  
A: Diagrams remain intact, only the key is deleted.

**Q: Can API keys be edited?**  
A: Only the name can be changed (add this feature if needed).

**Q: How are credits tracked?**  
A: Same as session auth - deducted from user's `UserCreditBalance`.

**Q: Can I use API keys in the browser?**  
A: Yes, but not recommended for security. Use session auth in browsers.

## Support

- See `API_KEYS_DOCUMENTATION.md` for API details
- See `API_KEY_MIGRATION_GUIDE.md` for deployment steps
- Check `/src/lib/server/unified-auth.ts` for implementation

