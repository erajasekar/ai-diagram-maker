import { PrismaClient, Prisma } from '@prisma/client';
import { EXCLUDED_ANALYSIS_USER_IDS, LANDING_PAGE_TOOLS_USER_ID } from '../analysis-user-exclusions';
import type {
  DailyMetrics,
  UserActivityMetrics,
  DiagramActivityMetrics,
  CreditMetrics,
  ConversionMetrics,
} from './types';

export const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isExcludedUser(email: string, fullName: string | null, userId: string): boolean {
  if (EXCLUDED_ANALYSIS_USER_IDS.has(userId)) return true;
  const e = email.toLowerCase();
  const n = (fullName ?? '').toLowerCase();
  return e.includes('raja') || n.includes('raja');
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// ---------------------------------------------------------------------------
// User activity
// ---------------------------------------------------------------------------

async function fetchUserActivity(startDate: Date, endDate: Date): Promise<UserActivityMetrics> {
  // Get distinct users with DiagramConversation today (include user signup date + profile)
  const activeToday = await prisma.diagramConversation.findMany({
    where: { createdAt: { gte: startDate, lte: endDate } },
    select: {
      userId: true,
      user: { select: { createdAt: true, email: true, fullName: true } },
    },
    distinct: ['userId'],
  });

  const filtered = activeToday.filter(
    (c) => !isExcludedUser(c.user.email, c.user.fullName, c.userId)
  );

  const dau = filtered.length;
  const newUsers = filtered.filter((c) => c.user.createdAt >= startDate).length;
  const returningUsers = dau - newUsers;

  // Total unique active users in last 30 days
  const thirtyDaysAgo = daysAgo(30);
  const active30d = await prisma.diagramConversation.findMany({
    where: { createdAt: { gte: thirtyDaysAgo } },
    select: {
      userId: true,
      user: { select: { email: true, fullName: true } },
    },
    distinct: ['userId'],
  });
  const totalActiveUsers30d = active30d.filter(
    (c) => !isExcludedUser(c.user.email, c.user.fullName, c.userId)
  ).length;

  return { dau, newUsers, returningUsers, totalActiveUsers30d };
}

// ---------------------------------------------------------------------------
// Diagram activity
// ---------------------------------------------------------------------------

async function fetchDiagramActivity(
  startDate: Date,
  endDate: Date
): Promise<DiagramActivityMetrics> {
  // Diagrams created today (via workspace → userId filter)
  const diagramsToday = await prisma.diagram.findMany({
    where: {
      createdAt: { gte: startDate, lte: endDate },
      workspace: {
        userId: { notIn: Array.from(EXCLUDED_ANALYSIS_USER_IDS) },
      },
    },
    select: { id: true },
  });
  const diagramIds = diagramsToday.map((d) => d.id);
  const diagramsCreated = diagramIds.length;

  // Total conversations today (for non-excluded users)
  const totalConversations = await prisma.diagramConversation.count({
    where: {
      createdAt: { gte: startDate, lte: endDate },
      userId: { notIn: Array.from(EXCLUDED_ANALYSIS_USER_IDS) },
    },
  });

  // Revision stats for diagrams created today
  let avgRevisionsPerDiagram = 0;
  let highRevisionDiagrams = 0;
  let totalRevisions = 0;
  let compilationErrorRate = 0;

  if (diagramIds.length > 0) {
    const revisionGroups = await prisma.diagramRevision.groupBy({
      by: ['diagramId'],
      where: { diagramId: { in: diagramIds } },
      _count: { id: true },
    });

    totalRevisions = revisionGroups.reduce((s, r) => s + r._count.id, 0);
    avgRevisionsPerDiagram =
      revisionGroups.length > 0
        ? Math.round((totalRevisions / revisionGroups.length) * 10) / 10
        : 0;
    highRevisionDiagrams = revisionGroups.filter((r) => r._count.id > 3).length;

    const revisionsWithErrors = await prisma.diagramRevision.count({
      where: {
        diagramId: { in: diagramIds },
        compilationError: { not: null },
      },
    });

    compilationErrorRate =
      totalRevisions > 0
        ? Math.round((revisionsWithErrors / totalRevisions) * 1000) / 10
        : 0;
  }

  return {
    diagramsCreated,
    totalConversations,
    avgRevisionsPerDiagram,
    highRevisionDiagrams,
    totalRevisions,
    compilationErrorRate,
  };
}

// ---------------------------------------------------------------------------
// Credit metrics
// ---------------------------------------------------------------------------

interface RawCreditRow {
  userId: string;
  email: string;
  fullName: string | null;
  creditsSum: string; // Decimal comes back as string from raw query
  planStatus: string | null;
  planPrice: string | null;
}

async function fetchCreditMetrics(startDate: Date, endDate: Date): Promise<CreditMetrics> {
  // Top users by credits consumed today — raw SQL for groupBy aggregation
  const topRows = await prisma.$queryRaw<RawCreditRow[]>`
    SELECT
      dc."userId"     AS "userId",
      u.email         AS email,
      u."fullName"    AS "fullName",
      SUM(dc."creditsUsed")::text AS "creditsSum",
      up.status       AS "planStatus",
      sp.price        AS "planPrice"
    FROM "DiagramConversation" dc
    JOIN "Users" u ON u.id = dc."userId"
    LEFT JOIN "UserPlan" up ON up."userId" = u.id
      AND up.status NOT IN ('expired', 'cancelled')
    LEFT JOIN "SubscriptionPlan" sp ON sp.id = up."planId"
    WHERE dc."createdAt" >= ${startDate}
      AND dc."createdAt" <= ${endDate}
      AND dc."userId" != ${LANDING_PAGE_TOOLS_USER_ID}
      AND LOWER(u.email) NOT LIKE '%raja%'
      AND LOWER(COALESCE(u."fullName", '')) NOT LIKE '%raja%'
    GROUP BY dc."userId", u.email, u."fullName", up.status, sp.price
    ORDER BY SUM(dc."creditsUsed") DESC
    LIMIT 10
  `;

  const topUsersByCredits = topRows.map((r) => ({
    userId: r.userId,
    email: r.email,
    creditsUsedToday: Math.round(parseFloat(r.creditsSum) * 100) / 100,
    isPaid: r.planStatus != null && Number(r.planPrice ?? 0) > 0,
  }));

  const totalCreditsUsedToday = topUsersByCredits.reduce(
    (s, u) => s + u.creditsUsedToday,
    0
  );

  // Users at ≥90% credit limit (global balance, not just today)
  interface RawLimitRow {
    userId: string;
    email: string;
    fullName: string | null;
    usagePct: string;
    creditsRemaining: string;
    planName: string | null;
  }

  const limitRows = await prisma.$queryRaw<RawLimitRow[]>`
    SELECT
      u.id           AS "userId",
      u.email        AS email,
      u."fullName"   AS "fullName",
      ROUND(
        (ucb."totalCreditsUsed" / ucb."totalCreditsLimit") * 100, 1
      )::text        AS "usagePct",
      GREATEST(ucb."totalCreditsLimit" - ucb."totalCreditsUsed", 0)::text AS "creditsRemaining",
      sp.name        AS "planName"
    FROM "UserCreditBalance" ucb
    JOIN "Users" u ON u.id = ucb."userId"
    LEFT JOIN "UserPlan" up ON up."userId" = u.id
      AND up.status NOT IN ('expired', 'cancelled')
    LEFT JOIN "SubscriptionPlan" sp ON sp.id = up."planId"
    WHERE ucb."totalCreditsLimit" > 0
      AND ucb."totalCreditsUsed" >= ucb."totalCreditsLimit" * 0.9
      AND u.id != ${LANDING_PAGE_TOOLS_USER_ID}
      AND LOWER(u.email) NOT LIKE '%raja%'
      AND LOWER(COALESCE(u."fullName", '')) NOT LIKE '%raja%'
    ORDER BY (ucb."totalCreditsUsed" / ucb."totalCreditsLimit") DESC
    LIMIT 20
  `;

  const usersAtCreditLimit = limitRows.map((r) => ({
    userId: r.userId,
    email: r.email,
    creditUsagePct: parseFloat(r.usagePct),
    planName: r.planName,
    creditsRemaining: parseFloat(r.creditsRemaining),
  }));

  return { totalCreditsUsedToday, topUsersByCredits, usersAtCreditLimit };
}

// ---------------------------------------------------------------------------
// Conversion metrics
// ---------------------------------------------------------------------------

interface RawConversionRow {
  totalNewUsers: string;
  convertedUsers: string;
}

interface RawChurnRow {
  count: string;
}

async function fetchConversionMetrics(windowDays: number): Promise<ConversionMetrics> {
  const windowStart = daysAgo(windowDays);

  // Conversion rate: users who signed up in last N days, how many are now paid
  const convRows = await prisma.$queryRaw<RawConversionRow[]>`
    SELECT
      COUNT(DISTINCT u.id)::text AS "totalNewUsers",
      COUNT(DISTINCT CASE
        WHEN up.status NOT IN ('expired', 'cancelled')
          AND CAST(sp.price AS DECIMAL) > 0
        THEN u.id
      END)::text AS "convertedUsers"
    FROM "Users" u
    LEFT JOIN "UserPlan" up ON up."userId" = u.id
    LEFT JOIN "SubscriptionPlan" sp ON sp.id = up."planId"
    WHERE u."createdAt" >= ${windowStart}
      AND u.id != ${LANDING_PAGE_TOOLS_USER_ID}
      AND LOWER(u.email) NOT LIKE '%raja%'
      AND LOWER(COALESCE(u."fullName", '')) NOT LIKE '%raja%'
  `;

  const newUsersInWindow = parseInt(convRows[0]?.totalNewUsers ?? '0', 10);
  const convertedInWindow = parseInt(convRows[0]?.convertedUsers ?? '0', 10);
  const conversionRate =
    newUsersInWindow > 0
      ? Math.round((convertedInWindow / newUsersInWindow) * 1000) / 10
      : 0;

  // Churn candidates: free users active 7–14 days ago, silent in last 7 days
  const sevenDaysAgo = daysAgo(7);
  const fourteenDaysAgo = daysAgo(14);

  const churnRows = await prisma.$queryRaw<RawChurnRow[]>`
    SELECT COUNT(DISTINCT dc."userId")::text AS count
    FROM "DiagramConversation" dc
    JOIN "Users" u ON u.id = dc."userId"
    LEFT JOIN "UserPlan" up ON up."userId" = u.id
      AND up.status NOT IN ('expired', 'cancelled')
    LEFT JOIN "SubscriptionPlan" sp ON sp.id = up."planId"
      AND CAST(sp.price AS DECIMAL) > 0
    WHERE dc."createdAt" >= ${fourteenDaysAgo}
      AND dc."createdAt" <  ${sevenDaysAgo}
      AND dc."userId" NOT IN (
        SELECT DISTINCT "userId"
        FROM "DiagramConversation"
        WHERE "createdAt" >= ${sevenDaysAgo}
      )
      AND sp.id IS NULL
      AND u.id != ${LANDING_PAGE_TOOLS_USER_ID}
      AND LOWER(u.email) NOT LIKE '%raja%'
      AND LOWER(COALESCE(u."fullName", '')) NOT LIKE '%raja%'
  `;

  const churnCandidates = parseInt(churnRows[0]?.count ?? '0', 10);

  return { windowDays, newUsersInWindow, convertedInWindow, conversionRate, churnCandidates };
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

export async function fetchDailyMetrics(
  reportDate: string,        // YYYY-MM-DD — end date of the period
  conversionWindowDays = 7,
  days = 1                   // number of days to cover ending on reportDate
): Promise<DailyMetrics> {
  const endDate = new Date(`${reportDate}T23:59:59.999Z`);
  const startDate = new Date(`${reportDate}T00:00:00.000Z`);
  if (days > 1) {
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
  }

  const [userActivity, diagramActivity, creditMetrics, conversion] = await Promise.all([
    fetchUserActivity(startDate, endDate),
    fetchDiagramActivity(startDate, endDate),
    fetchCreditMetrics(startDate, endDate),
    fetchConversionMetrics(conversionWindowDays),
  ]);

  return {
    reportDate,
    generatedAt: new Date().toISOString(),
    period: { start: startDate.toISOString(), end: endDate.toISOString() },
    userActivity,
    diagramActivity,
    creditMetrics,
    conversion,
  };
}
