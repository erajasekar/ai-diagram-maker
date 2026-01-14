-- ============================================================================
-- User Tracking Verification Queries
-- Purpose: Diagnose missing UserTracking records and verify data integrity
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. COVERAGE STATISTICS
-- Get overall tracking coverage for users created after a specific date
-- Replace '2024-01-01' with your desired cutoff date
-- ----------------------------------------------------------------------------
WITH users_after_date AS (
  SELECT id, email, "createdAt"
  FROM "Users"
  WHERE "createdAt" >= '2024-01-01'::timestamptz
)
SELECT
  COUNT(DISTINCT u.id) as total_users,
  COUNT(DISTINCT ut."userId") as users_with_tracking,
  COUNT(DISTINCT u.id) - COUNT(DISTINCT ut."userId") as users_without_tracking,
  ROUND(
    (COUNT(DISTINCT ut."userId")::decimal / NULLIF(COUNT(DISTINCT u.id), 0) * 100), 2
  ) as coverage_percentage
FROM users_after_date u
LEFT JOIN "UserTracking" ut ON u.id = ut."userId";


-- ----------------------------------------------------------------------------
-- 2. LIST USERS WITHOUT TRACKING
-- Lists all users without UserTracking records, sorted by creation date
-- Replace '2024-01-01' with your desired cutoff date
-- ----------------------------------------------------------------------------
SELECT 
  u.id as user_id,
  u.email,
  u."createdAt",
  u."updatedAt",
  u."emailVerified"
FROM "Users" u
LEFT JOIN "UserTracking" ut ON u.id = ut."userId"
WHERE 
  u."createdAt" >= '2024-01-01'::timestamptz
  AND ut."userId" IS NULL
ORDER BY u."createdAt" DESC;


-- ----------------------------------------------------------------------------
-- 3. COVERAGE BY DATE RANGE
-- Analyze tracking coverage broken down by date ranges
-- Helps identify when the problem started or got worse
-- ----------------------------------------------------------------------------
WITH date_buckets AS (
  SELECT 
    u.id,
    u.email,
    u."createdAt",
    ut."userId" as has_tracking,
    CASE
      WHEN u."createdAt" < '2025-11-15 02:35:59'::timestamptz THEN 'Before Feature (< 2025-11-15)'
      WHEN u."createdAt" >= '2025-11-15 02:35:59'::timestamptz 
        AND u."createdAt" < '2025-12-01'::timestamptz THEN '2025-11-15 to 2025-12-01'
      WHEN u."createdAt" >= '2025-12-01'::timestamptz 
        AND u."createdAt" < '2026-01-01'::timestamptz THEN '2025-12-01 to 2026-01-01'
      ELSE 'After 2026-01-01'
    END as date_range
  FROM "Users" u
  LEFT JOIN "UserTracking" ut ON u.id = ut."userId"
)
SELECT 
  date_range,
  COUNT(*) as total_users,
  COUNT(has_tracking) as users_with_tracking,
  COUNT(*) - COUNT(has_tracking) as users_without_tracking,
  ROUND((COUNT(has_tracking)::decimal / COUNT(*) * 100), 2) as coverage_percentage
FROM date_buckets
GROUP BY date_range
ORDER BY 
  CASE date_range
    WHEN 'Before Feature (< 2025-11-15)' THEN 1
    WHEN '2025-11-15 to 2025-12-01' THEN 2
    WHEN '2025-12-01 to 2026-01-01' THEN 3
    ELSE 4
  END;


-- ----------------------------------------------------------------------------
-- 4. USERS WITH TRACKING SUMMARY
-- View tracking data for users who DO have tracking records
-- Useful to understand what successful tracking looks like
-- ----------------------------------------------------------------------------
SELECT 
  u.id,
  u.email,
  u."createdAt" as user_created,
  ut."createdAt" as tracking_created,
  ut."utmSource",
  ut."utmMedium",
  ut."utmCampaign",
  ut."affiliateCode",
  ut.referrer,
  EXTRACT(EPOCH FROM (ut."createdAt" - u."createdAt")) as delay_seconds
FROM "Users" u
INNER JOIN "UserTracking" ut ON u.id = ut."userId"
WHERE u."createdAt" >= '2025-11-15'::timestamptz
ORDER BY u."createdAt" DESC
LIMIT 100;


-- ----------------------------------------------------------------------------
-- 5. ATTRIBUTION SOURCE BREAKDOWN
-- Analyze where your traffic is coming from (for users with tracking)
-- ----------------------------------------------------------------------------
SELECT 
  COALESCE(ut."utmSource", 'No UTM Source') as source,
  COALESCE(ut."utmMedium", 'No UTM Medium') as medium,
  COUNT(*) as user_count,
  ROUND((COUNT(*)::decimal / SUM(COUNT(*)) OVER () * 100), 2) as percentage
FROM "UserTracking" ut
INNER JOIN "Users" u ON ut."userId" = u.id
WHERE u."createdAt" >= '2025-11-15'::timestamptz
GROUP BY ut."utmSource", ut."utmMedium"
ORDER BY user_count DESC;


-- ----------------------------------------------------------------------------
-- 6. AFFILIATE CODE TRACKING
-- View users who signed up via affiliate links
-- ----------------------------------------------------------------------------
SELECT 
  ut."affiliateCode",
  COUNT(*) as user_count,
  MIN(u."createdAt") as first_signup,
  MAX(u."createdAt") as last_signup
FROM "UserTracking" ut
INNER JOIN "Users" u ON ut."userId" = u.id
WHERE ut."affiliateCode" IS NOT NULL
GROUP BY ut."affiliateCode"
ORDER BY user_count DESC;


-- ----------------------------------------------------------------------------
-- 7. RECENT SIGNUPS WITHOUT TRACKING (URGENT)
-- Users who signed up in the last 7 days without tracking
-- This should be investigated immediately if count > 0
-- ----------------------------------------------------------------------------
SELECT 
  u.id,
  u.email,
  u."createdAt",
  NOW() - u."createdAt" as age
FROM "Users" u
LEFT JOIN "UserTracking" ut ON u.id = ut."userId"
WHERE 
  u."createdAt" >= NOW() - INTERVAL '7 days'
  AND u."createdAt" >= '2025-11-15 02:35:59'::timestamptz  -- After feature launch
  AND ut."userId" IS NULL
ORDER BY u."createdAt" DESC;


-- ----------------------------------------------------------------------------
-- 8. TRACKING INSERT DELAY ANALYSIS
-- Measures time delay between user creation and tracking record creation
-- High delays might indicate performance issues or race conditions
-- ----------------------------------------------------------------------------
SELECT 
  CASE 
    WHEN EXTRACT(EPOCH FROM (ut."createdAt" - u."createdAt")) < 1 THEN '< 1 second'
    WHEN EXTRACT(EPOCH FROM (ut."createdAt" - u."createdAt")) < 5 THEN '1-5 seconds'
    WHEN EXTRACT(EPOCH FROM (ut."createdAt" - u."createdAt")) < 30 THEN '5-30 seconds'
    ELSE '> 30 seconds'
  END as delay_bucket,
  COUNT(*) as user_count
FROM "Users" u
INNER JOIN "UserTracking" ut ON u.id = ut."userId"
WHERE u."createdAt" >= '2025-11-15'::timestamptz
GROUP BY delay_bucket
ORDER BY 
  CASE delay_bucket
    WHEN '< 1 second' THEN 1
    WHEN '1-5 seconds' THEN 2
    WHEN '5-30 seconds' THEN 3
    ELSE 4
  END;


-- ----------------------------------------------------------------------------
-- 9. EXPORT USERS WITHOUT TRACKING FOR BACKFILL
-- Generate list for potential backfill operations or manual review
-- ----------------------------------------------------------------------------
SELECT 
  u.id as user_id,
  u.email,
  u."createdAt",
  'No tracking data' as issue,
  CASE 
    WHEN u."createdAt" < '2025-11-15 02:35:59'::timestamptz THEN 'Before feature launch - expected'
    ELSE 'After feature launch - investigate'
  END as notes
FROM "Users" u
LEFT JOIN "UserTracking" ut ON u.id = ut."userId"
WHERE ut."userId" IS NULL
ORDER BY u."createdAt" DESC;


-- ----------------------------------------------------------------------------
-- 10. TRACKING COMPLETENESS CHECK
-- Verify data quality of existing tracking records
-- Identifies records with minimal or no useful attribution data
-- ----------------------------------------------------------------------------
SELECT 
  COUNT(*) as total_tracking_records,
  COUNT(*) FILTER (WHERE ut."utmSource" IS NOT NULL) as has_utm_source,
  COUNT(*) FILTER (WHERE ut."utmMedium" IS NOT NULL) as has_utm_medium,
  COUNT(*) FILTER (WHERE ut."utmCampaign" IS NOT NULL) as has_utm_campaign,
  COUNT(*) FILTER (WHERE ut.referrer IS NOT NULL) as has_referrer,
  COUNT(*) FILTER (WHERE ut."landingPage" IS NOT NULL) as has_landing_page,
  COUNT(*) FILTER (WHERE ut."affiliateCode" IS NOT NULL) as has_affiliate_code,
  COUNT(*) FILTER (
    WHERE ut."utmSource" IS NULL 
    AND ut."utmMedium" IS NULL 
    AND ut."utmCampaign" IS NULL 
    AND ut.referrer IS NULL 
    AND ut."affiliateCode" IS NULL
  ) as completely_empty
FROM "UserTracking" ut
INNER JOIN "Users" u ON ut."userId" = u.id
WHERE u."createdAt" >= '2025-11-15'::timestamptz;


-- ----------------------------------------------------------------------------
-- 11. CHECK FOR ORPHANED TRACKING RECORDS
-- Verify referential integrity - should always be 0 with CASCADE delete
-- ----------------------------------------------------------------------------
SELECT 
  ut.id as tracking_id,
  ut."userId",
  ut."createdAt"
FROM "UserTracking" ut
LEFT JOIN "Users" u ON ut."userId" = u.id
WHERE u.id IS NULL;


-- ============================================================================
-- NOTES:
-- 1. Replace date '2024-01-01' with your desired analysis start date
-- 2. UserTracking feature was launched on 2025-11-15 02:35:59 UTC
-- 3. Users before this date are expected to have no tracking records
-- 4. All queries use double quotes for table/column names (Prisma convention)
-- 5. Timestamps are stored as TIMESTAMPTZ (timezone-aware)
-- ============================================================================
