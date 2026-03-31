import { PrismaClient } from '@prisma/client';
import { EXCLUDED_ANALYSIS_USER_IDS } from '../analysis-user-exclusions';
import type { ChurnConversation, FetchResult } from './types';

export const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Raw DB row shape returned by the raw query
// ---------------------------------------------------------------------------

interface ChurnRow {
  conversationId: string;
  userId: string;
  userEmail: string;
  fullName: string | null;
  prompt: string;
  llmResponse: string | null;
  errorMessage: string | null;
  createdAt: Date;
  diagramTitle: string | null;
  totalConversations: bigint;
  firstConversationAt: Date;
}

// ---------------------------------------------------------------------------
// Main fetch
// ---------------------------------------------------------------------------

/**
 * Fetches conversations from users who appear to have churned after their first session.
 *
 * Strategy: find users whose FIRST conversation was between
 *   [endDate - (churnWindowDays + minDaysBeforeEnd)] and [endDate - minDaysBeforeEnd]
 * AND whose total conversation count is ≤ maxConversations.
 *
 * By requiring minDaysBeforeEnd (default 7), we ensure the user has had
 * time to return — but hasn't. This avoids false positives for same-day signups.
 *
 * @param endDate         End of the analysis window (typically "today")
 * @param churnWindowDays How many days back to look for first sessions (default 14)
 * @param minDaysBeforeEnd Minimum days before endDate the first session must have been (default 7)
 * @param maxConversations Users with more total conversations than this are not considered churned (default 3)
 */
export async function fetchChurnConversations(
  endDate: Date,
  churnWindowDays = 14,
  minDaysBeforeEnd = 7,
  maxConversations = 3,
): Promise<FetchResult> {
  const windowEnd = new Date(endDate);
  windowEnd.setUTCDate(windowEnd.getUTCDate() - minDaysBeforeEnd);

  const windowStart = new Date(windowEnd);
  windowStart.setUTCDate(windowStart.getUTCDate() - churnWindowDays);

  const excludedIds = [...EXCLUDED_ANALYSIS_USER_IDS];

  // Build the NOT IN clause — Prisma raw requires individual values for arrays
  // We use a different approach: filter in JS after fetching to keep the query simpler.
  const rows = await prisma.$queryRaw<ChurnRow[]>`
    SELECT
      dc.id                        AS "conversationId",
      dc."userId",
      u.email                      AS "userEmail",
      u."fullName",
      dc.prompt,
      dc."llmResponse",
      dc."errorMessage",
      dc."createdAt",
      d.title                      AS "diagramTitle",
      u_stats.total_conversations  AS "totalConversations",
      u_stats.first_conversation_at AS "firstConversationAt"
    FROM "DiagramConversation" dc
    JOIN "Users" u ON u.id = dc."userId"
    LEFT JOIN "Diagram" d ON d.id = dc."diagramId"
    JOIN (
      SELECT
        "userId",
        COUNT(*)::bigint   AS total_conversations,
        MIN("createdAt")   AS first_conversation_at
      FROM "DiagramConversation"
      GROUP BY "userId"
    ) u_stats ON u_stats."userId" = dc."userId"
    WHERE
      u_stats.first_conversation_at >= ${windowStart}
      AND u_stats.first_conversation_at < ${windowEnd}
      AND u_stats.total_conversations <= ${maxConversations}
    ORDER BY dc."createdAt" ASC
  `;

  // Post-filter: remove excluded IDs and "raja" internal users
  const filtered = rows.filter((r) => {
    if (excludedIds.includes(r.userId)) return false;
    const name = (r.fullName ?? '').toLowerCase();
    const email = r.userEmail.toLowerCase();
    return !name.includes('raja') && !email.includes('raja');
  });

  const uniqueUsers = new Set(filtered.map((r) => r.userId));

  const conversations: ChurnConversation[] = filtered.map((r) => {
    const daysSinceFirstSession = Math.floor(
      (endDate.getTime() - new Date(r.firstConversationAt).getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      userId: r.userId,
      userEmail: r.userEmail,
      conversationId: r.conversationId,
      prompt: r.prompt,
      llmResponse: r.llmResponse,
      errorMessage: r.errorMessage,
      createdAt: new Date(r.createdAt),
      totalConversations: Number(r.totalConversations),
      daysSinceFirstSession,
      diagramTitle: r.diagramTitle,
    };
  });

  return {
    conversations,
    period: { start: windowStart, end: windowEnd },
    totalUsersAnalyzed: uniqueUsers.size,
  };
}
