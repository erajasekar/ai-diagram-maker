import { PrismaClient, Prisma } from '@prisma/client';
import { EXCLUDED_ANALYSIS_USER_IDS } from '../analysis-user-exclusions';
import type { ChurnConversation, FetchResult } from './types';

export const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Raw DB row shape returned by the raw query
// ---------------------------------------------------------------------------

interface ChurnRow {
  conversation_id: string;
  user_id: string;
  user_email: string;
  full_name: string | null;
  prompt: string;
  llm_response: string | null;
  error_message: string | null;
  created_at: Date;
  diagram_title: string | null;
  total_conversations: bigint;
  first_conversation_at: Date;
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
      dc.id              AS conversation_id,
      dc.user_id,
      u.email            AS user_email,
      u.full_name,
      dc.prompt,
      dc.llm_response,
      dc.error_message,
      dc.created_at,
      d.title            AS diagram_title,
      u_stats.total_conversations,
      u_stats.first_conversation_at
    FROM "DiagramConversation" dc
    JOIN "Users" u ON u.id = dc.user_id
    LEFT JOIN "Diagram" d ON d.id = dc.diagram_id
    JOIN (
      SELECT
        user_id,
        COUNT(*)::bigint          AS total_conversations,
        MIN(created_at)           AS first_conversation_at
      FROM "DiagramConversation"
      GROUP BY user_id
    ) u_stats ON u_stats.user_id = dc.user_id
    WHERE
      u_stats.first_conversation_at >= ${windowStart}
      AND u_stats.first_conversation_at < ${windowEnd}
      AND u_stats.total_conversations <= ${maxConversations}
    ORDER BY dc.created_at ASC
  `;

  // Post-filter: remove excluded IDs and "raja" internal users
  const filtered = rows.filter((r) => {
    if (excludedIds.includes(r.user_id)) return false;
    const name = (r.full_name ?? '').toLowerCase();
    const email = r.user_email.toLowerCase();
    return !name.includes('raja') && !email.includes('raja');
  });

  const uniqueUsers = new Set(filtered.map((r) => r.user_id));

  const conversations: ChurnConversation[] = filtered.map((r) => {
    const daysSinceFirstSession = Math.floor(
      (endDate.getTime() - r.first_conversation_at.getTime()) / (1000 * 60 * 60 * 24)
    );

    return {
      userId: r.user_id,
      userEmail: r.user_email,
      conversationId: r.conversation_id,
      prompt: r.prompt,
      llmResponse: r.llm_response,
      errorMessage: r.error_message,
      createdAt: r.created_at,
      totalConversations: Number(r.total_conversations),
      daysSinceFirstSession,
      diagramTitle: r.diagram_title,
    };
  });

  return {
    conversations,
    period: { start: windowStart, end: windowEnd },
    totalUsersAnalyzed: uniqueUsers.size,
  };
}
