import { PrismaClient } from '@prisma/client';
import { EXCLUDED_ANALYSIS_USER_IDS } from '../analysis-user-exclusions';
import type {
  ConversationTurn,
  RevisionRecord,
  DiagramThread,
  FetchResult,
  StatisticalMetrics,
} from './types';

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// AUTOFIX errorMessage parser
// ---------------------------------------------------------------------------

interface ParsedAutoFixError {
  isActiveAutoFix: boolean;
  isExhaustedAutoFix: boolean;
  errorText: string | null;
  d2Code: string | null;
}

/**
 * Parses the structured errorMessage stored by the app when D2 compilation fails.
 *
 * Two formats:
 *   - Active autofix:   "[AUTOFIX] <error>\n\n```d2\n<code>\n```"
 *   - Exhausted retries: "<error starting with 'Unable to automatically fix'>\n\n```d2\n<code>\n```"
 *
 * Returns parsed fields so the AI judge receives clean, structured data instead
 * of the raw concatenated string.
 */
function parseAutoFixErrorMessage(errorMessage: string | null): ParsedAutoFixError {
  if (!errorMessage) {
    return { isActiveAutoFix: false, isExhaustedAutoFix: false, errorText: null, d2Code: null };
  }

  let remaining = errorMessage;
  let isActiveAutoFix = false;

  if (remaining.startsWith('[AUTOFIX] ')) {
    isActiveAutoFix = true;
    remaining = remaining.slice('[AUTOFIX] '.length);
  }

  // Extract D2 code block: text before \n\n```d2\n...\n```
  const codeBlockMatch = remaining.match(/^([\s\S]*?)\n\n```d2\n([\s\S]*)\n```\s*$/);

  let errorText: string | null;
  let d2Code: string | null;

  if (codeBlockMatch) {
    errorText = codeBlockMatch[1].trim() || null;
    d2Code = codeBlockMatch[2];
  } else {
    errorText = remaining.trim() || null;
    d2Code = null;
  }

  const isExhaustedAutoFix =
    !isActiveAutoFix && errorText != null && errorText.startsWith('Unable to automatically fix');

  return { isActiveAutoFix, isExhaustedAutoFix, errorText, d2Code };
}

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------

/**
 * Fetches all DiagramConversation records in the given date range that have an
 * associated diagramId (so we can retrieve the generated D2 code from revisions).
 *
 * Groups records by diagramId to form complete conversation threads, then
 * fetches the corresponding DiagramRevision records for each diagram.
 *
 * Internal "Raja" test users and the landing-page free-tools user are excluded
 * post-fetch (case-insensitive for name/email; user id for tools account).
 */
export async function fetchDiagramThreads(
  startDate: Date,
  endDate: Date
): Promise<FetchResult> {
  // Step 1: fetch all conversations in range that are linked to a diagram
  const rawConversations = await prisma.diagramConversation.findMany({
    where: {
      createdAt: { gte: startDate, lte: endDate },
      diagramId: { not: null },
    },
    select: {
      id: true,
      userId: true,
      diagramId: true,
      prompt: true,
      llmResponse: true,
      errorMessage: true,
      conversationType: true,
      createdAt: true,
      user: {
        select: {
          email: true,
          fullName: true,
        },
      },
      diagram: {
        select: {
          id: true,
          title: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  // Filter out internal "Raja" test users and landing-page tool traffic
  const filtered = rawConversations.filter((c) => {
    if (EXCLUDED_ANALYSIS_USER_IDS.has(c.userId)) return false;
    const name = (c.user.fullName ?? '').toLowerCase();
    const email = c.user.email.toLowerCase();
    return !name.includes('raja') && !email.includes('raja');
  });

  if (filtered.length === 0) {
    return {
      threads: [],
      period: { start: startDate, end: endDate },
      totalThreads: 0,
      totalUniqueUsers: 0,
    };
  }

  // Step 2: collect unique diagramIds
  const diagramIdSet = new Set<string>();
  for (const c of filtered) {
    if (c.diagramId) diagramIdSet.add(c.diagramId);
  }
  const diagramIds = Array.from(diagramIdSet);

  // Step 3: fetch all revisions for those diagrams in one query
  const rawRevisions = await prisma.diagramRevision.findMany({
    where: {
      diagramId: { in: diagramIds },
      storageType: 'database', // Only database-stored revisions have diagramCode
    },
    select: {
      id: true,
      diagramId: true,
      version: true,
      diagramCode: true,
      compilationError: true,
      createdAt: true,
    },
    orderBy: [{ diagramId: 'asc' }, { version: 'asc' }],
  });

  // Step 4: group conversations by diagramId
  const convsByDiagram = new Map<
    string,
    typeof filtered
  >();
  for (const c of filtered) {
    if (!c.diagramId) continue;
    if (!convsByDiagram.has(c.diagramId)) {
      convsByDiagram.set(c.diagramId, []);
    }
    convsByDiagram.get(c.diagramId)!.push(c);
  }

  // Step 5: group revisions by diagramId
  const revsByDiagram = new Map<string, typeof rawRevisions>();
  for (const r of rawRevisions) {
    if (!revsByDiagram.has(r.diagramId)) {
      revsByDiagram.set(r.diagramId, []);
    }
    revsByDiagram.get(r.diagramId)!.push(r);
  }

  // Step 6: build DiagramThread objects
  const uniqueUserIds = new Set<string>();
  const threads: DiagramThread[] = [];

  for (const [diagramId, convs] of convsByDiagram.entries()) {
    const revs = revsByDiagram.get(diagramId) ?? [];

    // Use first conversation's user as the thread owner
    const firstConv = convs[0];
    uniqueUserIds.add(firstConv.userId);

    const seenPrompts = new Set<string>();
    const conversations: ConversationTurn[] = convs.map((c, idx) => {
      // Primary signal: the previous turn's errorMessage had [AUTOFIX] → this turn is a system retry.
      // Fallback: duplicate prompt detection covers older records that predate the [AUTOFIX] format.
      const prevHadActiveAutoFix =
        idx > 0 && convs[idx - 1].errorMessage?.startsWith('[AUTOFIX] ') === true;
      const isAutoFix = idx > 0 && (prevHadActiveAutoFix || seenPrompts.has(c.prompt));
      seenPrompts.add(c.prompt);

      const parsed = parseAutoFixErrorMessage(c.errorMessage);

      return {
        conversationId: c.id,
        prompt: c.prompt,
        llmResponse: c.llmResponse,
        errorMessage: c.errorMessage,
        conversationType: c.conversationType,
        createdAt: c.createdAt,
        turnIndex: idx,
        isAutoFix,
        isActiveAutoFix: parsed.isActiveAutoFix,
        isExhaustedAutoFix: parsed.isExhaustedAutoFix,
        autoFixError: parsed.errorText,
        autoFixD2Code: parsed.d2Code,
      };
    });

    const revisions: RevisionRecord[] = revs.map((r) => ({
      revisionId: r.id,
      version: r.version,
      diagramCode: r.diagramCode,
      compilationError: r.compilationError,
      createdAt: r.createdAt,
    }));

    const initialD2Code = revisions.find((r) => r.version === 1)?.diagramCode ?? null;
    const hasCompilationError = revisions.some((r) => r.compilationError != null && r.compilationError.trim() !== '');
    const autoFixCount = conversations.filter((c) => c.isAutoFix).length;
    const followUpCount = Math.max(0, conversations.length - 1 - autoFixCount);
    const hasExhaustedAutoFix = conversations.some((c) => c.isExhaustedAutoFix);

    threads.push({
      diagramId,
      userId: firstConv.userId,
      userEmail: firstConv.user.email,
      diagramTitle: firstConv.diagram?.title ?? 'Untitled',
      conversations,
      revisions,
      initialD2Code,
      hasCompilationError,
      followUpCount,
      autoFixCount,
      hasExhaustedAutoFix,
    });
  }

  return {
    threads,
    period: { start: startDate, end: endDate },
    totalThreads: threads.length,
    totalUniqueUsers: uniqueUserIds.size,
  };
}

// ---------------------------------------------------------------------------
// Statistical computation
// ---------------------------------------------------------------------------

/**
 * Computes lightweight statistics without any LLM calls.
 */
export function computeStatistics(fetchResult: FetchResult): StatisticalMetrics {
  const { threads } = fetchResult;

  if (threads.length === 0) {
    return {
      totalThreads: 0,
      totalUniqueUsers: 0,
      compilationErrorRate: 0,
      followUpRate: 0,
      avgFollowUpsPerThread: 0,
      autoFixRate: 0,
      multiTurnRate: 0,
      avgRevisionsPerThread: 0,
      conversationTypeCounts: {},
    };
  }

  const threadsWithErrors = threads.filter((t) => t.hasCompilationError).length;
  const threadsWithFollowUp = threads.filter((t) => t.followUpCount > 0).length;
  const threadsWithAutoFix = threads.filter((t) => t.autoFixCount > 0).length;
  const multiTurnThreads = threads.filter((t) => t.conversations.length >= 2).length;

  const totalFollowUps = threads.reduce((s, t) => s + t.followUpCount, 0);
  const totalRevisions = threads.reduce((s, t) => s + t.revisions.length, 0);

  // Count conversation types across all turns
  const typeCounts: Record<string, number> = {};
  for (const thread of threads) {
    for (const conv of thread.conversations) {
      const type = conv.conversationType ?? 'text';
      typeCounts[type] = (typeCounts[type] ?? 0) + 1;
    }
  }

  return {
    totalThreads: threads.length,
    totalUniqueUsers: fetchResult.totalUniqueUsers,
    compilationErrorRate: Math.round((threadsWithErrors / threads.length) * 1000) / 10,
    followUpRate: Math.round((threadsWithFollowUp / threads.length) * 1000) / 10,
    avgFollowUpsPerThread: Math.round((totalFollowUps / threads.length) * 10) / 10,
    autoFixRate: Math.round((threadsWithAutoFix / threads.length) * 1000) / 10,
    multiTurnRate: Math.round((multiTurnThreads / threads.length) * 1000) / 10,
    avgRevisionsPerThread: Math.round((totalRevisions / threads.length) * 10) / 10,
    conversationTypeCounts: typeCounts,
  };
}

/**
 * Randomly samples up to `maxSamples` threads.
 * Prioritises threads that have follow-up corrections or compilation errors,
 * as these are more likely to reveal quality issues.
 */
export function sampleThreads(
  threads: DiagramThread[],
  maxSamples: number
): DiagramThread[] {
  if (threads.length <= maxSamples) return threads;

  // Prioritise problematic threads (up to 30% of sample)
  const problematic = threads.filter(
    (t) => t.hasCompilationError || t.followUpCount > 0
  );
  const clean = threads.filter(
    (t) => !t.hasCompilationError && t.followUpCount === 0
  );

  const problematicQuota = Math.min(
    problematic.length,
    Math.floor(maxSamples * 0.3)
  );
  const cleanQuota = maxSamples - problematicQuota;

  const shuffle = <T>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);

  return [
    ...shuffle(problematic).slice(0, problematicQuota),
    ...shuffle(clean).slice(0, cleanQuota),
  ];
}

export { prisma };
