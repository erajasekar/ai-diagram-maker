# User Tracking Logging Documentation

## Overview

Comprehensive error and debug logging has been added to diagnose why UserTracking records might be missing for users. All logs are prefixed with `RAJA:` for easy filtering and cleanup.

## Log Locations

### 1. Auth Callback Entry Point
**File:** `src/app/api/auth/callback/route.ts`

**Logs:**
- **Initial Request**: Logs when auth callback is triggered
  ```
  RAJA: Auth callback initiated
  ```
  - `hasCode`: Whether OAuth code is present
  - `requestUrl`: Full request URL
  - `origin`: Request origin
  - `next`: Redirect target
  - `hasCookieHeader`: Whether cookies are present

- **Supabase Auth Errors**: If exchanging code for session fails
  ```
  RAJA: CRITICAL - Supabase auth exchange failed
  ```
  - `errorName`, `errorMessage`, `errorStatus`
  - Partial OAuth code for correlation

- **User Processing**: After user is found/created
  ```
  RAJA: Auth callback user processing
  ```
  - `userId`, `email`, `isNewUser`

- **Workspace Creation**: Success or failure
  ```
  RAJA: Default workspace created for new user
  RAJA: CRITICAL - Error creating default workspace for new user
  ```

- **Tracking Cookie Retrieval**: Before attempting to get cookie
  ```
  RAJA: Attempting to retrieve tracking cookie for new user
  RAJA: Tracking cookie found, calling addTrackingData
  RAJA: WARNING - No tracking data available for new user
  ```
  - Includes `cookieHeader` snapshot if no tracking data found

- **Tracking Errors**: Any failures during tracking insert
  ```
  RAJA: CRITICAL - Error storing tracking data for new user
  ```

- **Loops Integration**: Contact creation status
  ```
  RAJA: Loops contact created for new user
  RAJA: CRITICAL - Error sending new user event to Loops
  ```

- **Database Errors**: Critical failures during user creation
  ```
  RAJA: CRITICAL - Database error during user creation/update
  ```

### 2. User Creation Functions
**File:** `src/prisma/userFunctions.ts`

**Logs:**
- **New User Creation**: Before and after creating user
  ```
  RAJA: Creating new user in database
  RAJA: New user created successfully
  ```
  - Includes user metadata availability

- **Subscription Setup**: Result of subscription initialization
  ```
  RAJA: Subscription setup completed for new user
  RAJA: CRITICAL - Error setting up subscription for new user
  ```

- **Existing User Updates**: When user already exists
  ```
  RAJA: Existing user found, updating profile
  ```

### 3. Tracking Cookie Parsing
**File:** `src/lib/tracking.ts`

**Logs:**
- **Cookie Not Found**: When acquisition_tracking cookie is missing
  ```
  RAJA: No acquisition_tracking cookie found
  ```
  - `cookieSource`: NextRequest vs StandardRequest
  - `requestUrl`, `hasCookieHeader`

- **Invalid Cookie Data**: When cookie exists but data is malformed
  ```
  RAJA: Invalid tracking data structure
  ```
  - Data type and cookie value length

- **Successful Parsing**: When cookie is successfully parsed
  ```
  RAJA: Successfully parsed tracking cookie
  ```
  - Presence flags for each tracking field

- **Parse Errors**: Any exception during cookie parsing
  ```
  RAJA: CRITICAL - Error parsing acquisition_tracking cookie
  ```

### 4. Tracking Data Insert
**File:** `src/prisma/userTrackingFunctions.ts`

**Logs:**
- **Insert Attempt**: Before checking for existing tracking
  ```
  RAJA: Attempting to add tracking data
  ```
  - Presence flags for all tracking fields
  - Available data keys

- **Duplicate Detection**: When tracking already exists
  ```
  RAJA: Tracking data already exists for user, skipping insert
  ```
  - Existing tracking ID and creation date

- **Successful Insert**: After tracking record created
  ```
  RAJA: Successfully added tracking data
  ```
  - New tracking ID and key attribution fields

- **Insert Errors**: Any database or validation errors
  ```
  RAJA: CRITICAL - Error adding tracking data
  ```
  - Full error details with stack trace
  - Snapshot of tracking data being inserted

## Troubleshooting Guide

### Finding Missing Tracking Records

1. **Check if users signed up before feature launch:**
   ```sql
   -- UserTracking feature launched 2025-11-15
   SELECT COUNT(*) 
   FROM "Users" u
   LEFT JOIN "UserTracking" ut ON u.id = ut."userId"
   WHERE u."createdAt" < '2025-11-15 02:35:59'::timestamptz 
   AND ut."userId" IS NULL;
   ```

2. **Search logs for specific user:**
   ```bash
   # In Vercel logs or your logging service
   grep "RAJA:" | grep "userId: abc123"
   ```

3. **Find cookie issues:**
   ```bash
   grep "RAJA: No acquisition_tracking cookie found"
   grep "RAJA: WARNING - No tracking data available"
   ```

4. **Find database errors:**
   ```bash
   grep "RAJA: CRITICAL - Error adding tracking data"
   ```

### Common Scenarios & Their Log Signatures

#### Scenario 1: Cookie Not Present
```
✓ RAJA: Auth callback initiated (hasCookieHeader: true)
✓ RAJA: Auth callback user processing (isNewUser: true)
✓ RAJA: Attempting to retrieve tracking cookie
✗ RAJA: No acquisition_tracking cookie found
✗ RAJA: WARNING - No tracking data available for new user
```
**Cause:** User has no tracking cookie (privacy settings, direct link, etc.)

#### Scenario 2: Cookie Parse Error
```
✓ RAJA: Auth callback initiated
✓ RAJA: Attempting to retrieve tracking cookie
✗ RAJA: CRITICAL - Error parsing acquisition_tracking cookie
✗ RAJA: WARNING - No tracking data available for new user
```
**Cause:** Cookie is malformed or corrupted

#### Scenario 3: Database Insert Failure
```
✓ RAJA: Auth callback initiated
✓ RAJA: Successfully parsed tracking cookie
✓ RAJA: Tracking cookie found, calling addTrackingData
✓ RAJA: Attempting to add tracking data
✗ RAJA: CRITICAL - Error adding tracking data
```
**Cause:** Database constraint violation, connection issue, etc.

#### Scenario 4: Request Interrupted
```
✓ RAJA: Creating new user in database
✓ RAJA: New user created successfully
(no further logs)
```
**Cause:** Request terminated before tracking insert attempted

#### Scenario 5: Successful Flow
```
✓ RAJA: Auth callback initiated
✓ RAJA: Auth callback user processing (isNewUser: true)
✓ RAJA: Creating new user in database
✓ RAJA: New user created successfully
✓ RAJA: Subscription setup completed
✓ RAJA: Default workspace created
✓ RAJA: Attempting to retrieve tracking cookie
✓ RAJA: Successfully parsed tracking cookie
✓ RAJA: Tracking cookie found, calling addTrackingData
✓ RAJA: Attempting to add tracking data
✓ RAJA: Successfully added tracking data
✓ RAJA: Loops contact created
```

## Filtering Logs

### In Vercel Dashboard
```
RAJA:
```

### Using grep/awk
```bash
# All tracking-related logs
grep "RAJA:"

# Only critical errors
grep "RAJA: CRITICAL"

# Only warnings
grep "RAJA: WARNING"

# Specific user
grep "RAJA:" | grep "user123"

# Cookie issues
grep "RAJA:" | grep -i "cookie"

# Tracking insert attempts
grep "RAJA: Attempting to add tracking data"
```

### In Structured Logging Systems (DataDog, etc.)
```javascript
// Filter by prefix
message: "RAJA:*"

// Filter by severity
message: "RAJA: CRITICAL*"

// Filter by user
message: "RAJA:*" AND (userId: "abc123" OR email: "user@example.com")
```

## Cleanup

After troubleshooting is complete, remove or reduce logging verbosity by searching for:
```bash
grep -r "RAJA:" src/
```

## Log Data Privacy

- Email addresses are logged (already authenticated users)
- User IDs are logged (internal identifiers)
- Referrer URLs and UTM parameters are logged (truncated to 100 chars)
- No passwords or sensitive authentication tokens are logged
- Cookie headers are partially logged (first 200 chars) only when tracking fails

## Performance Impact

- Minimal performance impact (only during user signup)
- Structured logging with limited string operations
- Errors and stack traces only logged on failures
- No impact on existing user logins (only new users)
