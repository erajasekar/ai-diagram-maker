import { PrismaClient } from '@prisma/client';
import { EXCLUDED_ANALYSIS_USER_IDS } from '../analysis-user-exclusions';
import type { ConversationRecord, FetchResult, StatisticalMetrics } from './types';

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Calculates the percentile value from a sorted array of numbers.
 */
function percentile(sorted: number[], pct: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((pct / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------

/**
 * Fetches all DiagramConversation records for the given date range,
 * joined with user plan, credit balance, and onboarding context.
 * Excludes internal "Raja" test users and the landing-page free-tools user.
 */
export async function fetchConversations(
  startDate: Date,
  endDate: Date
): Promise<FetchResult> {
  // Fetch conversations with full user context in a single query.
  // Prisma nested filters don't support mode:'insensitive', so we filter
  // internal "Raja" users with a post-fetch check instead.
  const rawConversations = await prisma.diagramConversation.findMany({
    where: {
      createdAt: { gte: startDate, lte: endDate },
    },
    select: {
      id: true,
      userId: true,
      prompt: true,
      llmResponse: true,
      errorMessage: true,
      processingTime: true,
      creditsUsed: true,
      totalTokens: true,
      modelUsed: true,
      createdAt: true,
      user: {
        select: {
          email: true,
          fullName: true,
          createdAt: true,
          userPlan: {
            select: {
              lemonPlanName: true,
              status: true,
              plan: {
                select: {
                  name: true,
                  price: true,
                },
              },
            },
          },
          creditBalance: {
            select: {
              planCreditsLimit: true,
              planCreditsUsed: true,
              totalCreditsLimit: true,
              totalCreditsUsed: true,
            },
          },
          UserOnboarding: {
            select: {
              role: true,
              goal: true,
              source: true,
              isComplete: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Filter out internal "Raja" test users and landing-page tool traffic
  const filtered = rawConversations.filter((c) => {
    if (EXCLUDED_ANALYSIS_USER_IDS.has(c.userId)) return false;
    const name = (c.user.fullName ?? '').toLowerCase();
    const email = c.user.email.toLowerCase();
    return !name.includes('raja') && !email.includes('raja');
  });

  // Track distinct paid vs free users
  const paidUserIds = new Set<string>();
  const freeUserIds = new Set<string>();

  const conversations: ConversationRecord[] = filtered.map((c) => {
    const onboarding = c.user.UserOnboarding[0] ?? null;

    // A user is "paid" only if they have an active subscription to a plan
    // with a real price (>0). Free/Basic/BetaUsers plans have price="0.00"
    // and must be classified as free users.
    const planPrice = c.user.userPlan?.plan?.price ?? '0';
    const isPaidUser =
      c.user.userPlan !== null &&
      Number(planPrice) > 0 &&
      c.user.userPlan.status !== 'expired' &&
      c.user.userPlan.status !== 'cancelled';

    const creditsLimit = Number(c.user.creditBalance?.totalCreditsLimit ?? 0);
    const creditsUsed = Number(c.user.creditBalance?.totalCreditsUsed ?? 0);
    const creditsRemaining = Math.max(0, creditsLimit - creditsUsed);
    const creditUsagePct = creditsLimit > 0 ? (creditsUsed / creditsLimit) * 100 : 0;

    if (isPaidUser) {
      paidUserIds.add(c.userId);
    } else {
      freeUserIds.add(c.userId);
    }

    return {
      conversationId: c.id,
      userId: c.userId,
      userEmail: c.user.email,
      userRole: onboarding?.role ?? null,
      userGoal: onboarding?.goal ?? null,
      userSource: onboarding?.source ?? null,
      onboardingComplete: onboarding?.isComplete ?? false,
      userSignupDate: c.user.createdAt,
      isPaidUser,
      planName: c.user.userPlan?.plan?.name ?? c.user.userPlan?.lemonPlanName ?? null,
      creditsLimit,
      creditsUsed,
      creditsRemaining,
      creditUsagePct,
      prompt: c.prompt,
      llmResponse: c.llmResponse,
      errorMessage: c.errorMessage,
      processingTime: c.processingTime,
      creditsUsedForConversation: Number(c.creditsUsed),
      totalTokens: c.totalTokens,
      modelUsed: c.modelUsed,
      conversationDate: c.createdAt,
    };
  });

  return {
    conversations,
    period: { start: startDate, end: endDate },
    totalFreeUsers: freeUserIds.size,
    totalPaidUsers: paidUserIds.size,
  };
}

// ---------------------------------------------------------------------------
// Statistical computation
// ---------------------------------------------------------------------------

/**
 * Computes all statistical metrics from raw conversation records
 * without any LLM calls — fast and deterministic.
 */
export function computeStatistics(fetchResult: FetchResult): StatisticalMetrics {
  const { conversations, totalFreeUsers, totalPaidUsers } = fetchResult;

  // Only analyse free user conversations for pain-point purposes
  const freeConversations = conversations.filter((c) => !c.isPaidUser);
  const paidConversations = conversations.filter((c) => c.isPaidUser);

  // --- Error rate ---
  const conversationsWithErrors = freeConversations.filter((c) => c.errorMessage);
  const errorRate =
    freeConversations.length > 0
      ? (conversationsWithErrors.length / freeConversations.length) * 100
      : 0;

  // Top errors by frequency
  const errorCounts = new Map<string, number>();
  for (const c of conversationsWithErrors) {
    const msg = (c.errorMessage ?? '').trim().slice(0, 200); // normalise length
    errorCounts.set(msg, (errorCounts.get(msg) ?? 0) + 1);
  }
  const topErrors = Array.from(errorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([message, count]) => ({ message, count }));

  // --- Credit pressure ---
  // Compute per-user latest credit usage (each user has one balance record)
  const latestCreditByUser = new Map<string, { pct: number }>();
  for (const c of freeConversations) {
    if (!latestCreditByUser.has(c.userId)) {
      latestCreditByUser.set(c.userId, { pct: c.creditUsagePct });
    }
  }

  const freeUserCreditEntries = Array.from(latestCreditByUser.values());
  const nearLimitUsers = freeUserCreditEntries.filter((u) => u.pct >= 90).length;
  const exceededUsers = freeUserCreditEntries.filter((u) => u.pct >= 100).length;

  const creditPressurePct =
    freeUserCreditEntries.length > 0
      ? (nearLimitUsers / freeUserCreditEntries.length) * 100
      : 0;
  const creditExceededPct =
    freeUserCreditEntries.length > 0
      ? (exceededUsers / freeUserCreditEntries.length) * 100
      : 0;

  // --- Engagement ---
  const freeConvByUser = new Map<string, number>();
  for (const c of freeConversations) {
    freeConvByUser.set(c.userId, (freeConvByUser.get(c.userId) ?? 0) + 1);
  }
  const paidConvByUser = new Map<string, number>();
  for (const c of paidConversations) {
    paidConvByUser.set(c.userId, (paidConvByUser.get(c.userId) ?? 0) + 1);
  }

  const avgConversationsPerFreeUser =
    freeConvByUser.size > 0
      ? Array.from(freeConvByUser.values()).reduce((s, v) => s + v, 0) / freeConvByUser.size
      : 0;

  const avgConversationsPerPaidUser =
    paidConvByUser.size > 0
      ? Array.from(paidConvByUser.values()).reduce((s, v) => s + v, 0) / paidConvByUser.size
      : 0;

  const oneTimeUsers = Array.from(freeConvByUser.values()).filter((n) => n === 1).length;
  const oneTimeUserRate =
    freeConvByUser.size > 0 ? (oneTimeUsers / freeConvByUser.size) * 100 : 0;

  // --- Processing times ---
  const processingTimes = freeConversations
    .map((c) => c.processingTime)
    .filter((t): t is number => t !== null)
    .sort((a, b) => a - b);

  const medianProcessingTimeMs = percentile(processingTimes, 50);
  const p95ProcessingTimeMs = percentile(processingTimes, 95);

  const slowResponsePct =
    processingTimes.length > 0
      ? (processingTimes.filter((t) => t > 10_000).length / processingTimes.length) * 100
      : 0;

  const freeToPaydEngagementRatio =
    avgConversationsPerFreeUser > 0
      ? avgConversationsPerPaidUser / avgConversationsPerFreeUser
      : 0;

  return {
    totalConversations: freeConversations.length,
    totalFreeUsers,
    totalPaidUsers,
    errorRate: Math.round(errorRate * 10) / 10,
    topErrors,
    creditPressurePct: Math.round(creditPressurePct * 10) / 10,
    creditExceededPct: Math.round(creditExceededPct * 10) / 10,
    avgConversationsPerFreeUser: Math.round(avgConversationsPerFreeUser * 10) / 10,
    avgConversationsPerPaidUser: Math.round(avgConversationsPerPaidUser * 10) / 10,
    oneTimeUserRate: Math.round(oneTimeUserRate * 10) / 10,
    medianProcessingTimeMs,
    p95ProcessingTimeMs,
    slowResponsePct: Math.round(slowResponsePct * 10) / 10,
    freeToPaydEngagementRatio: Math.round(freeToPaydEngagementRatio * 100) / 100,
  };
}

/**
 * Samples up to `maxSamples` free-user conversations, randomised.
 * Always includes conversations with errors to ensure bugs are represented.
 */
export function sampleConversations(
  conversations: ConversationRecord[],
  maxSamples: number
): ConversationRecord[] {
  const freeOnly = conversations.filter((c) => !c.isPaidUser);
  if (freeOnly.length <= maxSamples) return freeOnly;

  // Prioritise error conversations (up to 20% of the sample)
  const withErrors = freeOnly.filter((c) => c.errorMessage);
  const withoutErrors = freeOnly.filter((c) => !c.errorMessage);

  const errorQuota = Math.min(withErrors.length, Math.floor(maxSamples * 0.2));
  const normalQuota = maxSamples - errorQuota;

  // Shuffle both arrays and take up to quota from each
  const shuffled = (arr: ConversationRecord[]) =>
    [...arr].sort(() => Math.random() - 0.5);

  return [
    ...shuffled(withErrors).slice(0, errorQuota),
    ...shuffled(withoutErrors).slice(0, normalQuota),
  ];
}

export { prisma };
