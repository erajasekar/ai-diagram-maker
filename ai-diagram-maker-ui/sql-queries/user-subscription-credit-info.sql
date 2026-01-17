-- Get user subscription status, plan name, credit balance, and last diagram conversation
-- Replace email or user ID in WHERE clause as needed

SELECT 
    u.id AS "userId",
    u.email,
    u."fullName",
    
    -- Subscription information
    up.status AS "subscriptionStatus",
    sp.name AS "planName",
    
    -- Credit balance information (simplified)
    ucb."billingCycleStartDate",
    ucb."billingCycleEndDate",
    ucb."totalCreditsLimit" AS "totalCreditsAvailable",
    ucb."totalCreditsUsed",
    (ucb."totalCreditsLimit" - ucb."totalCreditsUsed") AS "totalCreditsRemaining",
    ucb."totalCostUsd",
    
    -- Last diagram conversation timestamp
    dc."lastConversationAt",
    
    -- User creation timestamp
    u."createdAt" AS "userCreatedAt"

FROM "Users" u
LEFT JOIN "UserPlan" up ON u.id = up."userId"
LEFT JOIN "SubscriptionPlan" sp ON up."planId" = sp.id
LEFT JOIN "UserCreditBalance" ucb ON u.id = ucb."userId"
LEFT JOIN LATERAL (
    SELECT MAX("createdAt") AS "lastConversationAt"
    FROM "DiagramConversation"
    WHERE "userId" = u.id
) dc ON true

WHERE u.email = 'nahibchaudhri@gmail.com';


-- Alternative: Query by user ID
-- WHERE u.id = 'cm3abc123def456';


-- For multiple users, use IN:
-- WHERE u.id IN ('user_id_1', 'user_id_2', 'user_id_3');
