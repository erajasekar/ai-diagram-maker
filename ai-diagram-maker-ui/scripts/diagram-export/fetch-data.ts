import * as dotenv from 'dotenv';
import { join } from 'path';
import { execFileSync } from 'child_process';
import { PrismaClient } from '@prisma/client';

// The literal prompt text used in DiagramChatPage.tsx when the user triggers "generate from plan".
// If that string ever changes, update it here too.
const GENERATE_FROM_PLAN_PROMPT = 'Generate diagram from plan';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local'), override: true });

function createPrismaClient(): PrismaClient {
  // Scripts run locally and need a direct postgres:// URL, not a Prisma Accelerate proxy URL.
  // Prefer SUPABASE_DIRECT_URL; fall back to DATABASE_URL only if it's a plain postgres URL.
  const directUrl = process.env.SUPABASE_DIRECT_URL;
  const dbUrl = process.env.DATABASE_URL;
  const url = directUrl ?? dbUrl;

  if (!url) {
    throw new Error('Missing DB URL. Set SUPABASE_DIRECT_URL or DATABASE_URL in .env/.env.local.');
  }
  if (url.startsWith('prisma://') || url.startsWith('prisma+postgres://')) {
    throw new Error(
      'DATABASE_URL looks like a Prisma Accelerate URL. Set SUPABASE_DIRECT_URL to a direct postgresql:// URL for this script.',
    );
  }

  return new PrismaClient({ datasources: { db: { url } } });
}

const prisma = createPrismaClient();

// ---------------------------------------------------------------------------
// D2 → SVG via CLI
// ---------------------------------------------------------------------------

/**
 * Compile D2 code to an SVG string using the `d2` CLI binary.
 * Returns null if compilation fails (error is swallowed — callers handle it gracefully).
 */
export function compileD2ToSvg(d2Code: string): string | null {
  if (!d2Code?.trim()) return null;
  try {
    const svg = execFileSync('d2', ['--layout', 'dagre', '--theme', '0', '-', '-'], {
      input: d2Code,
      encoding: 'utf-8',
      timeout: 15_000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return svg || null;
  } catch {
    return null;
  }
}

export { prisma };

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ConversationData {
  id: string;
  prompt: string;
  llmResponse: string | null;
  createdAt: Date;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  creditsUsed: string;
  costUsd: string | null;
  modelUsed: string;
  conversationType: string | null;
  errorMessage: string | null;
}

export interface RevisionData {
  id: string;
  version: number;
  diagramCode: string | null;
  svg: string | null;
  changeComment: string | null;
  compilationError: string | null;
  createdAt: Date;
}

export interface PlanData {
  id: string;
  title: string | null;
  content: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DiagramData {
  diagramId: string;
  diagramTitle: string;
  plan: PlanData | null;
  conversations: ConversationData[];
  revisions: RevisionData[];
}

export interface UserData {
  userId: string;
  fullName: string | null;
  email: string;
  diagrams: DiagramData[];
  standalonePlans: PlanData[];
}

export interface PlanStatusCounts {
  draft: number;
  approved: number;
  generating: number;
  completed: number;
}

export interface DayData {
  date: string; // YYYY-MM-DD
  users: UserData[];
  totalConversations: number;
  totalRevisions: number;
  /** Plans linked to a diagram (diagramId is set) */
  linkedPlans: number;
  /** Plans not yet linked to any diagram */
  standalonePlans: number;
  /** Combined linked + standalone */
  totalPlans: number;
  /** Breakdown of all plans by status */
  plansByStatus: PlanStatusCounts;
}

// ---------------------------------------------------------------------------
// Fetch for a single day
// ---------------------------------------------------------------------------

export async function fetchDayData(startUtc: Date, endUtc: Date, dateStr: string, compileSvg = true): Promise<DayData> {
  // 1. Conversations
  const conversations = await prisma.diagramConversation.findMany({
    where: { createdAt: { gte: startUtc, lte: endUtc } },
    include: {
      user: { select: { id: true, email: true, fullName: true } },
      diagram: { select: { id: true, title: true } },
    },
    orderBy: [{ userId: 'asc' }, { diagramId: 'asc' }, { createdAt: 'asc' }],
  });

  // Collect unique diagram IDs that have conversations
  const diagramIdSet = new Set<string>();
  for (const c of conversations) {
    if (c.diagramId != null) diagramIdSet.add(c.diagramId);
  }
  const diagramIds = Array.from(diagramIdSet);

  // 2. Revisions for all those diagrams (batched)
  const revisionRows = diagramIds.length > 0
    ? await prisma.diagramRevision.findMany({
        where: { diagramId: { in: diagramIds } },
        orderBy: [{ diagramId: 'asc' }, { version: 'asc' }],
      })
    : [];

  // 3. Plans linked to those diagrams
  const linkedPlanRows = diagramIds.length > 0
    ? await prisma.diagramPlan.findMany({
        where: { diagramId: { in: diagramIds } },
        select: {
          id: true,
          title: true,
          content: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          diagramId: true,
          userId: true,
        },
      })
    : [];

  // 4. Resolve original user prompts for linked plans.
  //
  //    When a diagram is generated from a plan, the saved DiagramConversation has
  //    prompt = GENERATE_FROM_PLAN_PROMPT.  The real user intent was captured earlier
  //    in a separate DiagramConversation with conversationType='plan' and
  //    llmResponse = the plan content.  We join on that equality to recover the prompt.
  //
  //    Strategy:
  //      a) Exact match: find a 'plan' conversation whose llmResponse equals plan.content.
  //      b) Time-proximity fallback: for plans that were edited after creation (so the
  //         llmResponse no longer matches), pick the most-recent 'plan' conversation by
  //         the same user with createdAt <= plan.createdAt + 60 s.
  //
  //    No date filter — the originating conversation is often from a different day.

  const originalPromptByDiagramId = new Map<string, string>();

  if (linkedPlanRows.length > 0) {
    const planUserIds = [...new Set(linkedPlanRows.map((p) => p.userId))];
    const planContents = [...new Set(linkedPlanRows.map((p) => p.content))];

    // (a) Exact match batch
    const exactMatchRows = await prisma.diagramConversation.findMany({
      where: {
        conversationType: 'plan',
        userId: { in: planUserIds },
        llmResponse: { in: planContents },
      },
      select: { userId: true, llmResponse: true, prompt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    // Build a map: (userId + llmResponse) → most-recent prompt
    const exactByKey = new Map<string, string>();
    for (const row of exactMatchRows) {
      if (row.llmResponse == null) continue;
      const key = `${row.userId}::${row.llmResponse}`;
      if (!exactByKey.has(key)) exactByKey.set(key, row.prompt); // already desc-ordered
    }

    // Assign exact matches; collect plans that still need the fallback
    const plansNeedingFallback: typeof linkedPlanRows = [];
    for (const plan of linkedPlanRows) {
      if (!plan.diagramId) continue;
      const key = `${plan.userId}::${plan.content}`;
      if (exactByKey.has(key)) {
        originalPromptByDiagramId.set(plan.diagramId, exactByKey.get(key)!);
      } else {
        plansNeedingFallback.push(plan);
      }
    }

    // (b) Time-proximity fallback — one query per unresolved plan to stay safe
    for (const plan of plansNeedingFallback) {
      if (!plan.diagramId) continue;
      const windowEnd = new Date(plan.createdAt.getTime() + 60_000);
      const fallback = await prisma.diagramConversation.findFirst({
        where: {
          conversationType: 'plan',
          userId: plan.userId,
          diagramId: null,
          createdAt: { lte: windowEnd },
        },
        select: { prompt: true },
        orderBy: { createdAt: 'desc' },
      });
      if (fallback) {
        originalPromptByDiagramId.set(plan.diagramId, fallback.prompt);
      }
    }
  }

  // 5. Standalone plans (no diagram) touched on this day
  const standalonePlanRows = await prisma.diagramPlan.findMany({
    where: {
      diagramId: null,
      OR: [
        { createdAt: { gte: startUtc, lte: endUtc } },
        { updatedAt: { gte: startUtc, lte: endUtc } },
      ],
    },
    include: { user: { select: { id: true, email: true, fullName: true } } },
    orderBy: [{ userId: 'asc' }, { createdAt: 'asc' }],
  });

  // ---------------------------------------------------------------------------
  // Build lookup maps
  // ---------------------------------------------------------------------------

  const revisionsByDiagram = new Map<string, RevisionData[]>();
  for (const rev of revisionRows) {
    const list = revisionsByDiagram.get(rev.diagramId) ?? [];
    list.push({
      id: rev.id,
      version: rev.version,
      diagramCode: rev.diagramCode,
      svg: compileSvg && rev.diagramCode ? compileD2ToSvg(rev.diagramCode) : null,
      changeComment: rev.changeComment,
      compilationError: rev.compilationError,
      createdAt: rev.createdAt,
    });
    revisionsByDiagram.set(rev.diagramId, list);
  }

  const planByDiagram = new Map<string, PlanData>();
  for (const p of linkedPlanRows) {
    if (p.diagramId) {
      planByDiagram.set(p.diagramId, {
        id: p.id,
        title: p.title,
        content: p.content,
        status: p.status,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Group conversations by user → diagram
  // ---------------------------------------------------------------------------

  const userMap = new Map<string, UserData>();

  for (const conv of conversations) {
    if (!conv.diagramId || !conv.diagram) continue;

    const { userId } = conv;
    if (!userMap.has(userId)) {
      userMap.set(userId, {
        userId,
        fullName: conv.user.fullName,
        email: conv.user.email,
        diagrams: [],
        standalonePlans: [],
      });
    }

    const user = userMap.get(userId)!;
    let diagram = user.diagrams.find((d) => d.diagramId === conv.diagramId);

    if (!diagram) {
      diagram = {
        diagramId: conv.diagramId,
        diagramTitle: conv.diagram.title,
        plan: planByDiagram.get(conv.diagramId) ?? null,
        conversations: [],
        revisions: revisionsByDiagram.get(conv.diagramId) ?? [],
      };
      user.diagrams.push(diagram);
    }

    // If the conversation is a "generate from plan" synthetic message, swap in the
    // original user prompt recovered via the plan → conversation join above.
    const displayPrompt =
      conv.prompt === GENERATE_FROM_PLAN_PROMPT && conv.diagramId && originalPromptByDiagramId.has(conv.diagramId)
        ? originalPromptByDiagramId.get(conv.diagramId)!
        : conv.prompt;

    diagram.conversations.push({
      id: conv.id,
      prompt: displayPrompt,
      llmResponse: conv.llmResponse,
      createdAt: conv.createdAt,
      inputTokens: conv.inputTokens,
      outputTokens: conv.outputTokens,
      totalTokens: conv.totalTokens,
      creditsUsed: conv.creditsUsed.toString(),
      costUsd: conv.costUsd?.toString() ?? null,
      modelUsed: conv.modelUsed,
      conversationType: conv.conversationType,
      errorMessage: conv.errorMessage,
    });
  }

  // ---------------------------------------------------------------------------
  // Attach standalone plans to their users
  // ---------------------------------------------------------------------------

  for (const p of standalonePlanRows) {
    const { userId } = p;
    if (!userMap.has(userId)) {
      userMap.set(userId, {
        userId,
        fullName: p.user.fullName,
        email: p.user.email,
        diagrams: [],
        standalonePlans: [],
      });
    }
    userMap.get(userId)!.standalonePlans.push({
      id: p.id,
      title: p.title,
      content: p.content,
      status: p.status,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    });
  }

  // Sort users by email
  const users = Array.from(userMap.values()).sort((a, b) => a.email.localeCompare(b.email));

  const totalConversations = users.reduce((s, u) => s + u.diagrams.reduce((ss, d) => ss + d.conversations.length, 0), 0);
  const totalRevisions = users.reduce((s, u) => s + u.diagrams.reduce((ss, d) => ss + d.revisions.length, 0), 0);

  // Linked plans = plans attached to a diagram in today's conversations
  const linkedPlansCount = users.reduce((s, u) => s + u.diagrams.filter((d) => d.plan).length, 0);
  // Standalone plans = plans with no diagram link
  const standalonePlansCount = users.reduce((s, u) => s + u.standalonePlans.length, 0);

  // Status breakdown across all plans (linked + standalone)
  const plansByStatus: PlanStatusCounts = { draft: 0, approved: 0, generating: 0, completed: 0 };
  for (const u of users) {
    for (const d of u.diagrams) {
      if (d.plan) {
        const s = d.plan.status as keyof PlanStatusCounts;
        if (s in plansByStatus) plansByStatus[s]++;
      }
    }
    for (const p of u.standalonePlans) {
      const s = p.status as keyof PlanStatusCounts;
      if (s in plansByStatus) plansByStatus[s]++;
    }
  }

  return {
    date: dateStr,
    users,
    totalConversations,
    totalRevisions,
    linkedPlans: linkedPlansCount,
    standalonePlans: standalonePlansCount,
    totalPlans: linkedPlansCount + standalonePlansCount,
    plansByStatus,
  };
}
