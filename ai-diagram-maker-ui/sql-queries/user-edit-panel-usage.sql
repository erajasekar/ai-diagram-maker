-- ============================================================================
-- USER EDIT PANEL USAGE REPORT
-- ============================================================================
-- This SQL file contains queries to analyze user edit panel usage by
-- looking for "(user edited)" string in the changeComment field of
-- DiagramRevision table. This tracks manual edits made by users.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Query 1: Overall Edit Panel Usage Summary
-- ----------------------------------------------------------------------------
-- Provides high-level statistics on edit panel usage
-- ----------------------------------------------------------------------------

SELECT 
    COUNT(DISTINCT dr."diagramId") AS total_diagrams_edited,
    COUNT(DISTINCT d."workspaceId") AS total_workspaces_with_edits,
    COUNT(DISTINCT w."userId") AS total_users_who_edited,
    COUNT(dr.id) AS total_user_edits,
    
    -- Time range
    MIN(dr."createdAt") AS first_edit_date,
    MAX(dr."createdAt") AS last_edit_date,
    
    -- Edit frequency
    ROUND(
        COUNT(dr.id)::numeric / 
        NULLIF(COUNT(DISTINCT w."userId"), 0), 
        2
    ) AS avg_edits_per_user,
    
    ROUND(
        COUNT(dr.id)::numeric / 
        NULLIF(COUNT(DISTINCT dr."diagramId"), 0), 
        2
    ) AS avg_edits_per_diagram

FROM "DiagramRevision" dr
INNER JOIN "Diagram" d ON dr."diagramId" = d.id
INNER JOIN "Workspace" w ON d."workspaceId" = w.id
INNER JOIN "Users" u ON w."userId" = u.id

WHERE 
    dr."changeComment" LIKE '%(user edited)%'
    AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%');  -- Exclude Raja


-- ----------------------------------------------------------------------------
-- Query 2: Per-User Edit Panel Usage
-- ----------------------------------------------------------------------------
-- Shows detailed edit statistics for each user
-- ----------------------------------------------------------------------------

SELECT 
    u.id AS user_id,
    u.email,
    u."fullName" AS full_name,
    u."createdAt" AS user_created_at,
    
    -- Edit counts
    COUNT(dr.id) AS total_edits,
    COUNT(DISTINCT dr."diagramId") AS unique_diagrams_edited,
    COUNT(DISTINCT d."workspaceId") AS unique_workspaces_used,
    
    -- Version information
    ROUND(AVG(dr.version)::numeric, 2) AS avg_version_edited,
    MAX(dr.version) AS highest_version_edited,
    
    -- Time analysis
    MIN(dr."createdAt") AS first_edit_date,
    MAX(dr."createdAt") AS last_edit_date,
    DATE_PART('day', MAX(dr."createdAt") - MIN(dr."createdAt")) AS days_between_first_and_last_edit,
    
    -- Subscription info
    sp.name AS plan_name,
    up.status AS subscription_status,
    CASE 
        WHEN up.id IS NOT NULL THEN 'Paid'
        ELSE 'Basic'
    END AS user_type

FROM "Users" u
INNER JOIN "Workspace" w ON u.id = w."userId"
INNER JOIN "Diagram" d ON w.id = d."workspaceId"
INNER JOIN "DiagramRevision" dr ON d.id = dr."diagramId"
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id

WHERE 
    dr."changeComment" LIKE '%(user edited)%'
    AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja

GROUP BY 
    u.id, u.email, u."fullName", u."createdAt", sp.name, up.status, up.id

ORDER BY total_edits DESC;


-- ----------------------------------------------------------------------------
-- Query 3: Daily Edit Panel Usage Trend
-- ----------------------------------------------------------------------------
-- Shows edit panel usage trends over time (last 30 days)
-- ----------------------------------------------------------------------------

SELECT 
    DATE(dr."createdAt") AS edit_date,
    COUNT(DISTINCT w."userId") AS active_users,
    COUNT(dr.id) AS total_edits,
    COUNT(DISTINCT dr."diagramId") AS diagrams_edited,
    COUNT(DISTINCT d."workspaceId") AS workspaces_used,
    
    -- Averages per day
    ROUND(
        COUNT(dr.id)::numeric / 
        NULLIF(COUNT(DISTINCT w."userId"), 0), 
        2
    ) AS avg_edits_per_user,
    
    -- User type breakdown
    COUNT(DISTINCT CASE WHEN up.id IS NOT NULL THEN w."userId" END) AS paid_users,
    COUNT(DISTINCT CASE WHEN up.id IS NULL THEN w."userId" END) AS basic_users

FROM "DiagramRevision" dr
INNER JOIN "Diagram" d ON dr."diagramId" = d.id
INNER JOIN "Workspace" w ON d."workspaceId" = w.id
INNER JOIN "Users" u ON w."userId" = u.id
LEFT JOIN "UserPlan" up ON u.id = up."userId"

WHERE 
    dr."changeComment" LIKE '%(user edited)%'
    AND dr."createdAt" >= CURRENT_DATE - INTERVAL '30 days'
    AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja

GROUP BY DATE(dr."createdAt")

ORDER BY edit_date DESC;


-- ----------------------------------------------------------------------------
-- Query 4: Edit Panel Usage by Diagram
-- ----------------------------------------------------------------------------
-- Shows which diagrams have the most manual edits
-- ----------------------------------------------------------------------------

SELECT 
    d.id AS diagram_id,
    d.title AS diagram_title,
    w.name AS workspace_name,
    u.email AS user_email,
    u."fullName" AS user_name,
    
    -- Edit statistics
    COUNT(dr.id) AS total_edits,
    MIN(dr.version) AS first_edited_version,
    MAX(dr.version) AS latest_edited_version,
    MAX(dr.version) - MIN(dr.version) AS version_span,
    
    -- Total revisions for this diagram
    (SELECT COUNT(*) FROM "DiagramRevision" WHERE "diagramId" = d.id) AS total_revisions,
    
    -- Percentage of revisions that were user edits
    ROUND(
        (COUNT(dr.id)::numeric / 
         NULLIF((SELECT COUNT(*) FROM "DiagramRevision" WHERE "diagramId" = d.id), 0) * 100),
        2
    ) AS edit_percentage,
    
    -- Time information
    MIN(dr."createdAt") AS first_edit_date,
    MAX(dr."createdAt") AS last_edit_date,
    d."createdAt" AS diagram_created_at

FROM "Diagram" d
INNER JOIN "DiagramRevision" dr ON d.id = dr."diagramId"
INNER JOIN "Workspace" w ON d."workspaceId" = w.id
INNER JOIN "Users" u ON w."userId" = u.id

WHERE 
    dr."changeComment" LIKE '%(user edited)%'
    AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja

GROUP BY 
    d.id, d.title, d."createdAt", w.name, u.email, u."fullName"

HAVING COUNT(dr.id) >= 2  -- Only show diagrams with 2+ edits

ORDER BY total_edits DESC
LIMIT 50;


-- ----------------------------------------------------------------------------
-- Query 5: Recent Edit Panel Activity (Last 7 Days)
-- ----------------------------------------------------------------------------
-- Shows recent manual edits with details
-- ----------------------------------------------------------------------------

SELECT 
    dr.id AS revision_id,
    d.title AS diagram_title,
    dr.version,
    dr."changeComment",
    u.email AS user_email,
    u."fullName" AS user_name,
    w.name AS workspace_name,
    dr."createdAt" AS edit_timestamp,
    
    -- Additional context
    CASE 
        WHEN dr."compilationError" IS NOT NULL THEN 'Has Error'
        ELSE 'No Error'
    END AS compilation_status,
    
    dr."storageType",
    
    -- Subscription info
    sp.name AS plan_name,
    CASE 
        WHEN up.id IS NOT NULL THEN 'Paid'
        ELSE 'Basic'
    END AS user_type

FROM "DiagramRevision" dr
INNER JOIN "Diagram" d ON dr."diagramId" = d.id
INNER JOIN "Workspace" w ON d."workspaceId" = w.id
INNER JOIN "Users" u ON w."userId" = u.id
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id

WHERE 
    dr."changeComment" LIKE '%(user edited)%'
    AND dr."createdAt" >= CURRENT_DATE - INTERVAL '7 days'
    AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja

ORDER BY dr."createdAt" DESC
LIMIT 100;


-- ----------------------------------------------------------------------------
-- Query 6: Edit Panel Usage Comparison (Paid vs Basic Users)
-- ----------------------------------------------------------------------------
-- Compares edit behavior between paid and basic plan users
-- ----------------------------------------------------------------------------

SELECT 
    CASE 
        WHEN up.id IS NOT NULL THEN 'Paid'
        ELSE 'Basic'
    END AS user_type,
    sp.name AS plan_name,
    
    -- User counts
    COUNT(DISTINCT u.id) AS total_users,
    
    -- Edit statistics
    COUNT(dr.id) AS total_edits,
    COUNT(DISTINCT dr."diagramId") AS diagrams_edited,
    
    -- Averages
    ROUND(
        COUNT(dr.id)::numeric / 
        NULLIF(COUNT(DISTINCT u.id), 0), 
        2
    ) AS avg_edits_per_user,
    
    ROUND(
        COUNT(DISTINCT dr."diagramId")::numeric / 
        NULLIF(COUNT(DISTINCT u.id), 0), 
        2
    ) AS avg_diagrams_per_user,
    
    -- Time range
    MIN(dr."createdAt") AS first_edit,
    MAX(dr."createdAt") AS last_edit

FROM "DiagramRevision" dr
INNER JOIN "Diagram" d ON dr."diagramId" = d.id
INNER JOIN "Workspace" w ON d."workspaceId" = w.id
INNER JOIN "Users" u ON w."userId" = u.id
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id

WHERE 
    dr."changeComment" LIKE '%(user edited)%'
    AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja

GROUP BY 
    CASE WHEN up.id IS NOT NULL THEN 'Paid' ELSE 'Basic' END,
    sp.name

ORDER BY 
    CASE WHEN up.id IS NOT NULL THEN 'Paid' ELSE 'Basic' END,
    total_edits DESC;


-- ----------------------------------------------------------------------------
-- Query 7: Edit Frequency Analysis (Power Users)
-- ----------------------------------------------------------------------------
-- Identifies users who heavily use the edit panel
-- ----------------------------------------------------------------------------

WITH user_edit_stats AS (
    SELECT 
        u.id,
        u.email,
        u."fullName",
        COUNT(dr.id) AS total_edits,
        COUNT(DISTINCT dr."diagramId") AS unique_diagrams,
        MIN(dr."createdAt") AS first_edit,
        MAX(dr."createdAt") AS last_edit,
        DATE_PART('day', MAX(dr."createdAt") - MIN(dr."createdAt")) + 1 AS days_active
    FROM "Users" u
    INNER JOIN "Workspace" w ON u.id = w."userId"
    INNER JOIN "Diagram" d ON w.id = d."workspaceId"
    INNER JOIN "DiagramRevision" dr ON d.id = dr."diagramId"
    WHERE 
        dr."changeComment" LIKE '%(user edited)%'
        AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')
    GROUP BY u.id, u.email, u."fullName"
)
SELECT 
    id AS user_id,
    email,
    "fullName" AS full_name,
    total_edits,
    unique_diagrams,
    
    -- Frequency metrics
    ROUND(total_edits::numeric / NULLIF(days_active, 0), 2) AS edits_per_day,
    ROUND(total_edits::numeric / NULLIF(unique_diagrams, 0), 2) AS edits_per_diagram,
    
    -- Time range
    first_edit,
    last_edit,
    days_active,
    
    -- Classification
    CASE 
        WHEN total_edits >= 20 THEN 'Power User'
        WHEN total_edits >= 10 THEN 'Active User'
        WHEN total_edits >= 5 THEN 'Regular User'
        ELSE 'Casual User'
    END AS user_category

FROM user_edit_stats

WHERE total_edits >= 5  -- Only users with 5+ edits

ORDER BY total_edits DESC
LIMIT 50;


-- ----------------------------------------------------------------------------
-- Query 8: Weekly Edit Panel Usage Trend
-- ----------------------------------------------------------------------------
-- Shows weekly trends for broader analysis (last 12 weeks)
-- ----------------------------------------------------------------------------

SELECT 
    DATE_TRUNC('week', dr."createdAt")::date AS week_start_date,
    COUNT(DISTINCT w."userId") AS weekly_active_users,
    COUNT(dr.id) AS total_edits,
    COUNT(DISTINCT dr."diagramId") AS diagrams_edited,
    COUNT(DISTINCT d."workspaceId") AS workspaces_used,
    
    -- Averages per week
    ROUND(
        COUNT(dr.id)::numeric / 
        NULLIF(COUNT(DISTINCT w."userId"), 0), 
        2
    ) AS avg_edits_per_user,
    
    -- User type breakdown
    COUNT(DISTINCT CASE WHEN up.id IS NOT NULL THEN w."userId" END) AS paid_users,
    COUNT(DISTINCT CASE WHEN up.id IS NULL THEN w."userId" END) AS basic_users

FROM "DiagramRevision" dr
INNER JOIN "Diagram" d ON dr."diagramId" = d.id
INNER JOIN "Workspace" w ON d."workspaceId" = w.id
INNER JOIN "Users" u ON w."userId" = u.id
LEFT JOIN "UserPlan" up ON u.id = up."userId"

WHERE 
    dr."changeComment" LIKE '%(user edited)%'
    AND dr."createdAt" >= CURRENT_DATE - INTERVAL '12 weeks'
    AND (u."fullName" IS NULL OR u."fullName" NOT LIKE '%Raja%')  -- Exclude Raja

GROUP BY DATE_TRUNC('week', dr."createdAt")

ORDER BY week_start_date DESC;


-- ============================================================================
-- Usage Instructions:
-- ============================================================================
-- 1. Run Query 1 first to get overall summary statistics
-- 2. Use Query 2 to identify which users are using the edit panel
-- 3. Query 3 and 8 show usage trends over time (daily and weekly)
-- 4. Query 4 identifies the most edited diagrams
-- 5. Query 5 shows recent edit activity with details
-- 6. Query 6 compares usage between paid and basic users
-- 7. Query 7 identifies power users of the edit panel
--
-- Note: All queries exclude users with "Raja" in fullName
-- ============================================================================
