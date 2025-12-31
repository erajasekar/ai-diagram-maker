# Email Normalization Fix

## Problem
When LemonSqueezy webhook sends subscription updates, the email addresses may have different casing than what's stored in our database. For example:
- Database has: `user@example.com`
- LemonSqueezy sends: `User@Example.com`

This caused "User not found" errors because the email comparison was case-sensitive.

## Solution
Implemented case-insensitive email handling throughout the application:

### 1. Email Lookup (Query)
All functions that look up users by email now normalize the email to lowercase before querying:
- `src/prisma/lemonsqueezyFunctions.ts` - `findUserByEmail()`
- `src/prisma/apiKeyFunctions.ts` - `createApiKeyByEmail()`

### 2. Email Storage (Insert)
All functions that create users now normalize emails to lowercase before storing:
- `src/prisma/userFunctions.ts` - `createUser()`
- `src/prisma/userFunctions.ts` - `findOrCreateUser()`

### 3. Debug Logging
Added debug logging with "RAJA" marker to track email normalization:
```typescript
if (email !== normalizedEmail) {
  console.log(`RAJA: Email normalized from "${email}" to "${normalizedEmail}" for case-insensitive lookup`)
}
```

## Migration Script
For existing users with mixed-case emails, run the normalization script:

```bash
npx tsx scripts/normalize-user-emails.ts
```

This script will:
1. Find all users with non-lowercase emails
2. Display what will be changed
3. Update all emails to lowercase in a transaction
4. Report the results

## Testing
Test the webhook with different email cases:
1. Create a user with lowercase email: `test@example.com`
2. Send a webhook with uppercase email: `Test@Example.com`
3. Verify the user is found and subscription is updated correctly

## Files Modified
- `src/prisma/lemonsqueezyFunctions.ts` - Case-insensitive email lookup
- `src/prisma/apiKeyFunctions.ts` - Case-insensitive email lookup
- `src/prisma/userFunctions.ts` - Normalize emails on user creation
- `scripts/normalize-user-emails.ts` - Migration script (new)

## Impact
- **Backward Compatible**: Existing functionality is preserved
- **Forward Compatible**: All new users will have normalized emails
- **Database**: Existing users need migration (run script once)
- **External Systems**: Handles any email casing from LemonSqueezy, Supabase, or other sources

