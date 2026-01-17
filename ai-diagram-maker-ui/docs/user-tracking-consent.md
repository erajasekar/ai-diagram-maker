# User Tracking Consent

## Overview

User tracking data (UTM parameters, referrer, landing page, affiliate codes) is only collected when users explicitly accept cookie tracking consent.

## How It Works

### Cookie Requirements

Two cookies are used for tracking:

1. **`acquisition_tracking_consent`** - Stores user's consent decision
   - Value: `"accepted"` when user consents
   - Must be set before tracking cookie

2. **`acquisition_tracking`** - Stores actual tracking data (JSON)
   - Contains: UTM parameters, referrer, landing page, affiliate code
   - Only set if consent is accepted

### Tracking Flow

1. User visits landing page
2. Cookie consent banner is shown
3. If user accepts:
   - `acquisition_tracking_consent=accepted` is set
   - `acquisition_tracking={...data}` is set with tracking information
4. User signs up
5. During authentication callback:
   - System checks for `acquisition_tracking` cookie
   - If missing, checks `acquisition_tracking_consent` status
   - Logs warning if consent not accepted

## Warning Log

When tracking data is not available, the system logs:

```
User tracking not available: acquisition_tracking cookie not found and consent not accepted
```

This indicates the user either:
- Did not accept cookie consent
- Cleared cookies before signup
- Has browser privacy settings blocking cookies

## Expected Behavior

### Users Who Accept Consent
- ✅ `UserTracking` record created with attribution data
- ✅ UTM parameters, referrer, landing page captured
- ✅ Affiliate tracking works

### Users Who Decline Consent
- ⚠️ Warning logged during signup
- ❌ No `UserTracking` record created
- ❌ No attribution data available
- ✅ User account still created successfully

## Database Impact

Users without consent will:
- Have a record in `Users` table
- NOT have a record in `UserTracking` table
- This is expected and by design (privacy compliance)

## Monitoring

To check consent acceptance rate:

```sql
-- Users after tracking feature launch
WITH users_after_tracking AS (
  SELECT COUNT(*) as total
  FROM "Users"
  WHERE "createdAt" >= '2025-11-15'::timestamptz
),
users_with_tracking AS (
  SELECT COUNT(*) as with_tracking
  FROM "Users" u
  INNER JOIN "UserTracking" ut ON u.id = ut."userId"
  WHERE u."createdAt" >= '2025-11-15'::timestamptz
)
SELECT 
  total as total_users,
  with_tracking as users_with_tracking,
  ROUND((with_tracking::decimal / total * 100), 2) as consent_rate_percentage
FROM users_after_tracking, users_with_tracking;
```

## Privacy Compliance

This implementation respects user privacy by:
- Only tracking users who explicitly consent
- Logging warnings (not errors) when consent is declined
- Never blocking user registration due to missing tracking
- Allowing users to use the service without tracking

## Frontend Implementation

Ensure your landing pages:
1. Show cookie consent banner
2. Set `acquisition_tracking_consent=accepted` when user consents
3. Only set `acquisition_tracking` cookie if consent is accepted
4. Handle consent rejection gracefully

---

**Feature Launch Date:** 2025-11-15 02:35:59 UTC  
**Last Updated:** 2026-01-14
