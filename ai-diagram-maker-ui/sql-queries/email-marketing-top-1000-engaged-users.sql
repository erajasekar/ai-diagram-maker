-- Email Marketing: Top 1000 Engaged Users
-- Purpose: Identify the most engaged users to stay within a 1000-contact email plan limit.
-- Output: userId, email, total_score, subscribed (true for top 1000, false for the rest)
--
-- Scoring breakdown (max 118 pts):
--   Paid plan active              20 pts  ← strongest retention signal
--   Credit topups purchased       30 pts  ← explicit purchase intent (15 pts each, cap 30)
--   AI conversations last 90 days 20 pts  ← recent active usage (2 pts each, cap 20)
--   Recency bonus (last 30 days)   5 pts  ← trending active
--   Lifetime AI conversations     15 pts  ← cumulative investment (1 pt each, cap 15)
--   Credits actually consumed     10 pts  ← confirmed product use
--   Power integrations            10 pts  ← API keys / source control (5 pts each, cap 10)
--   Created diagrams               5 pts  ← basic engagement
--   Completed onboarding           3 pts  ← intent signal

WITH user_scores AS (
  SELECT
    u.id                                                          AS "userId",
    u.email,

    -- Paid plan: strongest retention signal (20 pts)
    CASE
      WHEN up.status = 'active'
        OR (up."lemonPlanName" IS NOT NULL AND up."lemonPlanName" NOT ILIKE '%free%')
      THEN 20 ELSE 0
    END                                                           AS paid_score,

    -- Bought extra credits: explicit purchase intent (15 pts each, cap 30)
    LEAST(COALESCE(topups.cnt, 0) * 15, 30)                      AS topup_score,

    -- AI conversations in last 90 days: recent active use (2 pts each, cap 20)
    LEAST(COALESCE(recent_conv.cnt, 0) * 2, 20)                  AS recent_activity_score,

    -- Bonus: active in last 30 days (+5)
    CASE WHEN recent_conv.last_at > NOW() - INTERVAL '30 days' THEN 5 ELSE 0 END
                                                                  AS recency_bonus,

    -- Total AI conversations ever (1 pt each, cap 15)
    LEAST(COALESCE(total_conv.cnt, 0), 15)                       AS lifetime_usage_score,

    -- Has actually consumed plan credits (10 pts)
    CASE WHEN COALESCE(ucb."planCreditsUsed", 0) > 0 THEN 10 ELSE 0 END
                                                                  AS credit_usage_score,

    -- Power user integrations: API key or source control (5 pts each, cap 10)
    LEAST(
      COALESCE(ak.cnt, 0) * 5 + COALESCE(scc.cnt, 0) * 5, 10
    )                                                             AS integration_score,

    -- Created at least one diagram (5 pts)
    CASE WHEN COALESCE(diags.cnt, 0) > 0 THEN 5 ELSE 0 END      AS diagram_score,

    -- Completed onboarding (3 pts)
    CASE WHEN COALESCE(uo.is_complete, false) THEN 3 ELSE 0 END  AS onboarding_score

  FROM "Users" u

  LEFT JOIN "UserPlan" up
    ON u.id = up."userId"

  LEFT JOIN (
    SELECT "userId", COUNT(*) AS cnt
    FROM "CreditTopup"
    WHERE status = 'completed'
    GROUP BY "userId"
  ) topups ON u.id = topups."userId"

  LEFT JOIN (
    SELECT "userId", COUNT(*) AS cnt, MAX("createdAt") AS last_at
    FROM "DiagramConversation"
    WHERE "createdAt" > NOW() - INTERVAL '90 days'
    GROUP BY "userId"
  ) recent_conv ON u.id = recent_conv."userId"

  LEFT JOIN (
    SELECT "userId", COUNT(*) AS cnt
    FROM "DiagramConversation"
    GROUP BY "userId"
  ) total_conv ON u.id = total_conv."userId"

  LEFT JOIN "UserCreditBalance" ucb
    ON u.id = ucb."userId"

  LEFT JOIN (
    SELECT "userId", COUNT(*) AS cnt
    FROM "ApiKey"
    WHERE "isActive" = true
    GROUP BY "userId"
  ) ak ON u.id = ak."userId"

  LEFT JOIN (
    SELECT "userId", COUNT(*) AS cnt
    FROM "SourceControlConnection"
    WHERE "isActive" = true
    GROUP BY "userId"
  ) scc ON u.id = scc."userId"

  LEFT JOIN (
    SELECT w."userId", COUNT(d.id) AS cnt
    FROM "Workspace" w
    JOIN "Diagram" d ON w.id = d."workspaceId"
    GROUP BY w."userId"
  ) diags ON u.id = diags."userId"

  LEFT JOIN (
    SELECT "userId", bool_or("isComplete") AS is_complete
    FROM "UserOnboarding"
    GROUP BY "userId"
  ) uo ON u.id = uo."userId"
),

ranked AS (
  SELECT
    "userId",
    email,
    (paid_score + topup_score + recent_activity_score + recency_bonus +
     lifetime_usage_score + credit_usage_score + integration_score +
     diagram_score + onboarding_score)                            AS total_score,
    ROW_NUMBER() OVER (
      ORDER BY
        (paid_score + topup_score + recent_activity_score + recency_bonus +
         lifetime_usage_score + credit_usage_score + integration_score +
         diagram_score + onboarding_score) DESC,
        "userId"  -- deterministic tiebreak for equal scores
    )                                                             AS rank
  FROM user_scores
)

SELECT
  "userId",
  email,
  total_score,
  CASE WHEN rank <= 1000 THEN true ELSE false END                AS subscribed
FROM ranked
ORDER BY total_score DESC;
