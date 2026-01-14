# User Tracking Troubleshooting Summary

## Quick Reference

This document provides a quick reference for investigating missing UserTracking records in production.

## Files Modified

1. **`src/app/api/auth/callback/route.ts`** - Auth callback entry point
2. **`src/prisma/userTrackingFunctions.ts`** - Tracking data insert logic
3. **`src/lib/tracking.ts`** - Cookie parsing and retrieval
4. **`src/prisma/userFunctions.ts`** - User creation logic

## What Was Added

✅ **Comprehensive error logging** with "RAJA:" prefix for easy filtering  
✅ **Structured log objects** with relevant context (userId, email, error details)  
✅ **Success logging** to track happy path  
✅ **Warning logs** for expected but notable conditions (e.g., no cookie)  
✅ **Critical logs** for unexpected errors with full stack traces  

## Key Logging Points

### 1. Auth Callback Flow
- Request initiation
- Supabase auth exchange result
- User creation/update
- Workspace creation
- **Cookie retrieval attempt**
- **Tracking data insert**
- Loops integration

### 2. Tracking Cookie Parsing
- Cookie presence check
- Cookie source (NextRequest vs StandardRequest)
- Parse success/failure
- Data validation

### 3. Tracking Data Insert
- Insert attempt with data snapshot
- Duplicate detection
- Insert success
- Database errors

## How to Use

### Step 1: Check Coverage
Run the SQL query to see how many users are missing tracking:

```sql
-- See sql-queries/user-tracking-verification.sql Query #1
SELECT COUNT(*) FROM "Users" u
LEFT JOIN "UserTracking" ut ON u.id = ut."userId"
WHERE u."createdAt" >= '2025-11-15'::timestamptz
AND ut."userId" IS NULL;
```

### Step 2: Review Logs
In your logging system (Vercel, DataDog, etc.):

```bash
# Filter for all tracking logs
RAJA:

# Filter for critical errors only
RAJA: CRITICAL

# Filter for specific user
RAJA: AND userId:"abc123"
```

### Step 3: Identify Root Cause
Match log patterns to scenarios (see `user-tracking-logging.md`):

- **No cookie logs** → Cookie not present or privacy settings
- **Parse error logs** → Malformed cookie data
- **Database error logs** → Database or constraint issues
- **No logs at all** → Request interrupted before tracking

### Step 4: Analyze Patterns
Use SQL queries to find patterns:

```sql
-- Coverage by date range (Query #3)
-- Helps identify when problem started

-- Recent signups without tracking (Query #7)
-- Urgent issues in last 7 days

-- Insert delay analysis (Query #8)
-- Performance or race condition issues
```

## Expected Results After Deploy

### Success Indicators
- Logs showing "Successfully added tracking data"
- Coverage percentage > 90% for users after feature launch
- Insert delays < 5 seconds

### Warning Indicators
- Multiple "No acquisition_tracking cookie found" for legitimate traffic
- Coverage percentage 70-90%
- Need to investigate cookie setup on landing pages

### Critical Indicators
- "CRITICAL - Error adding tracking data" logs
- Coverage percentage < 70%
- Multiple "Request interrupted" patterns
- Database constraint errors

## Common Root Causes & Solutions

### 1. Users Before Feature Launch ✓ Expected
**Symptom:** Users created before 2025-11-15 missing tracking  
**Solution:** This is expected, no action needed

### 2. Missing Cookie
**Symptom:** Logs show "No acquisition_tracking cookie found"  
**Solutions:**
- Verify cookie is set on all landing pages
- Check cookie expiration settings
- Verify cookie domain configuration
- Check if reverse proxy/CDN strips cookies

### 3. Cookie Parse Errors
**Symptom:** Logs show "Error parsing acquisition_tracking cookie"  
**Solutions:**
- Review cookie encoding/format
- Check for special characters in UTM parameters
- Validate JSON structure

### 4. Database Errors
**Symptom:** Logs show "Error adding tracking data" with DB errors  
**Solutions:**
- Check database connection pool
- Verify database constraints
- Review migration status
- Check for unique constraint violations

### 5. Request Interruptions
**Symptom:** User created but no tracking logs follow  
**Solutions:**
- Check function timeout settings
- Review deployment logs during signup times
- Check for rate limiting or throttling
- Verify network stability

## Monitoring Recommendations

### Production Alerts
Set up alerts for:

1. **High Miss Rate:**
   - Trigger: > 10% of new users missing tracking (after feature launch)
   - Query: Run Query #7 daily

2. **Critical Errors:**
   - Trigger: Any "RAJA: CRITICAL" log
   - Action: Immediate investigation

3. **Cookie Issues:**
   - Trigger: > 20% "No acquisition_tracking cookie found"
   - Action: Review cookie setup

### Weekly Review
Run these queries weekly:

```sql
-- Query #3: Coverage by date range
-- Query #7: Recent signups without tracking
-- Query #10: Tracking completeness check
```

## Cleanup Plan

After troubleshooting (1-2 weeks in production):

1. **Search for all RAJA logs:**
   ```bash
   grep -r "RAJA:" src/
   ```

2. **Decision points:**
   - Keep critical error logs (CRITICAL level)
   - Keep warning logs for missing cookies
   - Remove debug/info logs for successful operations

3. **Replace with standard logging:**
   ```typescript
   // Before
   console.log('RAJA: Successfully added tracking data', {...})
   
   // After (if keeping)
   console.log('Successfully added tracking data', {...})
   ```

## Related Documentation

- **Detailed Logging Guide:** `docs/user-tracking-logging.md`
- **SQL Queries:** `sql-queries/user-tracking-verification.sql`
- **Schema Reference:** `prisma/schema.prisma` (UserTracking model)
- **Migration Date:** `prisma/migrations/20251115023559_create_user_tracking_table/`

## Next Steps

1. ✅ Deploy changes to production
2. ⏳ Monitor logs for 24-48 hours
3. ⏳ Run SQL coverage analysis
4. ⏳ Identify patterns and root causes
5. ⏳ Implement fixes based on findings
6. ⏳ Clean up debug logs after resolution

## Contact & Support

If you need to:
- **Filter logs:** Use prefix `RAJA:`
- **Debug specific user:** Search logs with userId or email
- **Clean up logs:** Search codebase for `"RAJA:"`
- **Export missing users:** Use Query #9 from SQL file

---

**Last Updated:** 2026-01-14  
**Feature Launch Date:** 2025-11-15 02:35:59 UTC
