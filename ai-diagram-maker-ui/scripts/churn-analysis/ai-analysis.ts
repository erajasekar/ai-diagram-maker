import { generateObject } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import type { ChurnConversation, ChurnBatch, ChurnSynthesis } from './types';
import { ChurnBatchSchema, ChurnSynthesisSchema } from './types';

// Haiku for cheap per-conversation scoring; Sonnet for synthesis
const BATCH_MODEL = 'claude-haiku-4-5-20251001';
const SYNTHESIS_MODEL = 'claude-sonnet-4-5';

const MAX_PROMPT_CHARS = 500;
const MAX_RESPONSE_CHARS = 300;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function truncate(text: string | null | undefined, maxChars: number): string {
  if (!text) return '';
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '…';
}

function formatConversations(conversations: ChurnConversation[]): string {
  return conversations
    .map((c, i) => {
      const parts = [
        `[${i + 1}] user=${c.userEmail} days_since_first=${c.daysSinceFirstSession} total_sessions=${c.totalConversations}`,
        `  PROMPT: ${truncate(c.prompt, MAX_PROMPT_CHARS)}`,
      ];
      if (c.llmResponse) {
        parts.push(`  AI: ${truncate(c.llmResponse, MAX_RESPONSE_CHARS)}`);
      }
      if (c.errorMessage) {
        parts.push(`  ERROR: ${truncate(c.errorMessage, 200)}`);
      }
      if (c.diagramTitle) {
        parts.push(`  DIAGRAM: "${c.diagramTitle}"`);
      }
      return parts.filter(Boolean).join('\n');
    })
    .join('\n\n');
}

function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

// ---------------------------------------------------------------------------
// Pass 1 — Batch scoring (Haiku)
// ---------------------------------------------------------------------------

async function scoreBatch(
  conversations: ChurnConversation[],
  batchIndex: number,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<ChurnBatch> {
  const text = formatConversations(conversations);

  const systemPrompt = `You are a product analyst studying why users of an AI diagram maker do not return after their first session.
The app converts natural language descriptions into D2 diagram code (flowcharts, sequence diagrams, architecture diagrams, ER diagrams, etc.).
These users tried the app once and never came back. Your job is to understand why.`;

  const userPrompt = `These are conversations from users who tried the app ONCE and never returned (they had ${conversations.length} first sessions).

${text}

For each conversation, determine:
1. succeeded — did the diagram generation appear to succeed and match the user's request? (yes/no)
2. exitReason — most likely reason they didn't return:
   - got_what_needed: got a working diagram, task done
   - disappointed_quality: diagram didn't match or was low quality
   - disappointed_wrong_type: wrong diagram type was chosen
   - hit_error: compilation or system error blocked them
   - confused_ux: seemed confused about how to use the app
   - just_exploring: no clear intent, casual browse
   - credit_limit: hit credit limit before finishing
   - unknown: can't tell
3. wowMomentMissed — was this a clear, specific request where the app could have made a great impression but didn't?
4. keySignal — the key phrase (from prompt or error) that reveals why they left`;

  let object: ChurnBatch;
  try {
    const result = await generateObject({
      model: anthropic(BATCH_MODEL),
      schema: ChurnBatchSchema,
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: 2048,
    });
    object = result.object;
  } catch (err) {
    // Try to recover from string-array coercion errors
    if (err && typeof err === 'object' && 'cause' in (err as object)) {
      const cause = (err as Record<string, unknown>).cause;
      const rawValue = cause && typeof cause === 'object' && 'value' in (cause as object)
        ? (cause as Record<string, unknown>).value
        : null;
      if (rawValue && typeof rawValue === 'object') {
        const obj = { ...(rawValue as Record<string, unknown>) };
        if (typeof obj.outcomes === 'string') {
          try { obj.outcomes = JSON.parse(obj.outcomes as string); } catch { obj.outcomes = []; }
        }
        try {
          object = ChurnBatchSchema.parse(obj);
          console.log(`  Churn batch ${batchIndex + 1}: Recovered from string-array coercion`);
        } catch {
          throw new Error(`Churn batch ${batchIndex + 1} failed: ${err instanceof Error ? err.message : String(err)}`);
        }
      } else {
        throw new Error(`Churn batch ${batchIndex + 1} failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    } else {
      throw new Error(`Churn batch ${batchIndex + 1} failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const successes = object.outcomes.filter((o) => o.succeeded).length;
  const wowMissed = object.outcomes.filter((o) => o.wowMomentMissed).length;
  console.log(`  Batch ${batchIndex + 1}: ${successes}/${conversations.length} succeeded, ${wowMissed} wow-moment misses`);

  return object;
}

// ---------------------------------------------------------------------------
// Pass 2 — Synthesis (Sonnet)
// ---------------------------------------------------------------------------

async function synthesise(
  batchResults: ChurnBatch[],
  totalUsers: number,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<ChurnSynthesis> {
  const allOutcomes = batchResults.flatMap((b) => b.outcomes);

  if (allOutcomes.length === 0) {
    return {
      executiveSummary: 'No churn data available for this period.',
      diagramSuccessRate: 0,
      wowMomentRate: 0,
      topExitReasons: [],
      failurePatterns: [],
      actionItems: [],
    };
  }

  const successRate = (allOutcomes.filter((o) => o.succeeded).length / allOutcomes.length) * 100;
  const wowRate = (allOutcomes.filter((o) => o.wowMomentMissed).length / allOutcomes.length) * 100;

  const reasonCounts = allOutcomes.reduce<Record<string, number>>((acc, o) => {
    acc[o.exitReason] = (acc[o.exitReason] ?? 0) + 1;
    return acc;
  }, {});
  const reasonSummary = Object.entries(reasonCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([r, n]) => `${r}: ${n} (${Math.round((n / allOutcomes.length) * 100)}%)`)
    .join(', ');

  const keySignals = allOutcomes
    .filter((o) => o.keySignal)
    .map((o) => `[${o.exitReason}] ${o.keySignal}`)
    .slice(0, 20)
    .join('\n');

  const systemPrompt = `You are a senior product analyst for an AI diagram maker SaaS.
You are studying first-session churn: users who tried the app once and never returned.
Your goal is to identify specific, actionable reasons and recommend concrete fixes.`;

  const userPrompt = `Synthesise the following first-session churn analysis.

STATS (${allOutcomes.length} first sessions from ${totalUsers} churned users):
- Diagram success rate: ${successRate.toFixed(1)}%
- Wow-moment miss rate: ${wowRate.toFixed(1)}% (high-intent requests the app failed to impress)
- Exit reasons: ${reasonSummary}

KEY SIGNALS (from actual conversations):
${keySignals || '(none)'}

Produce:
1. Executive summary (2–3 sentences) — the single biggest reason users don't return
2. diagramSuccessRate — % of sessions where diagram appeared to succeed (use the data above)
3. wowMomentRate — % of sessions that were high-intent wow-moment opportunities
4. Top 5 exit reasons — each with frequency estimate, description of the pattern, and a specific product fix
5. Top failure patterns — recurring specific failure modes seen in the signals
6. Top 5 action items with impact rating — concrete product changes to reduce first-session churn

Be specific and actionable. Prioritise fixes that could improve first-session wow moments.`;

  const result = await generateObject({
    model: anthropic(SYNTHESIS_MODEL),
    schema: ChurnSynthesisSchema,
    system: systemPrompt,
    prompt: userPrompt,
    maxOutputTokens: 4096,
  });

  return result.object;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface RunChurnAnalysisOptions {
  conversations: ChurnConversation[];
  totalUsersAnalyzed: number;
  batchSize?: number;
}

export interface RunChurnAnalysisResult {
  synthesis: ChurnSynthesis;
  modelUsed: string;
}

export async function runChurnAnalysis(options: RunChurnAnalysisOptions): Promise<RunChurnAnalysisResult> {
  const { conversations, totalUsersAnalyzed, batchSize = 15 } = options;

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is required');
  }

  const anthropic = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  if (conversations.length === 0) {
    return {
      synthesis: {
        executiveSummary: 'No churned first-session users found for this period.',
        diagramSuccessRate: 0,
        wowMomentRate: 0,
        topExitReasons: [],
        failurePatterns: [],
        actionItems: [],
      },
      modelUsed: SYNTHESIS_MODEL,
    };
  }

  const batches = chunk(conversations, batchSize);
  console.log(`\nPass 1 — scoring ${batches.length} batch(es) (${conversations.length} conversations) with ${BATCH_MODEL}...`);

  const batchResults: ChurnBatch[] = [];
  for (let i = 0; i < batches.length; i++) {
    try {
      const result = await scoreBatch(batches[i], i, anthropic);
      batchResults.push(result);
    } catch (err) {
      console.error(`  ✗ Batch ${i + 1} failed: ${err instanceof Error ? err.message : String(err)}`);
      if (i === 0 && batchResults.length === 0) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('401') || msg.includes('api key') || msg.includes('unauthorized')) {
          throw new Error(`Auth error on first batch — aborting. Check ANTHROPIC_API_KEY.`);
        }
      }
    }
  }

  if (batchResults.length === 0) {
    throw new Error('All churn analysis batches failed.');
  }

  console.log(`\nPass 2 — synthesising with ${SYNTHESIS_MODEL}...`);
  const synthesis = await synthesise(batchResults, totalUsersAnalyzed, anthropic);

  return { synthesis, modelUsed: SYNTHESIS_MODEL };
}
