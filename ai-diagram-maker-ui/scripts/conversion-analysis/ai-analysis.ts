import { generateObject } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import type { ConversationRecord, StatisticalMetrics, BatchAnalysis, FinalAnalysis } from './types';
import { BatchAnalysisSchema, FinalAnalysisSchema } from './types';

// Use Sonnet for both passes — Haiku truncates its output on complex multi-field schemas.
const BATCH_MODEL = 'claude-sonnet-4-5';
const SYNTHESIS_MODEL = 'claude-sonnet-4-5';

// Max output tokens for each generateObject call.
// NOTE: Keeping batch tokens high enough so Claude doesn't resort to
// serialising arrays as JSON strings to fit within the budget.
const BATCH_MAX_TOKENS = 4096;
const SYNTHESIS_MAX_TOKENS = 8192;

// Max characters per prompt/response before truncating (keeps token costs low)
const MAX_PROMPT_CHARS = 400;
const MAX_RESPONSE_CHARS = 300;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function truncate(text: string | null | undefined, maxChars: number): string {
  if (!text) return '';
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '…';
}

/**
 * Formats a list of conversations into a numbered, compact text block
 * suitable for sending to an LLM for batch analysis.
 */
function formatConversationsForPrompt(conversations: ConversationRecord[]): string {
  return conversations
    .map((c, i) => {
      const promptText = truncate(c.prompt, MAX_PROMPT_CHARS);
      const responseText = truncate(c.llmResponse, MAX_RESPONSE_CHARS);
      const errorText = c.errorMessage ? `  ERROR: ${truncate(c.errorMessage, 150)}` : '';
      const context = [
        `id=${c.conversationId}`,
        c.userRole ? `role=${c.userRole}` : null,
        c.userGoal ? `goal=${c.userGoal}` : null,
        c.creditUsagePct > 0 ? `credits=${Math.round(c.creditUsagePct)}%` : null,
      ]
        .filter(Boolean)
        .join(', ');

      return [
        `[${i + 1}] (${context})`,
        `  USER: ${promptText}`,
        responseText ? `  AI: ${responseText}` : '',
        errorText,
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');
}

/**
 * Splits an array into chunks of `size`.
 */
function chunk<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

// ---------------------------------------------------------------------------
// Schema recovery helper
// ---------------------------------------------------------------------------

/**
 * Claude occasionally returns array fields as JSON-encoded strings instead of
 * inline JSON arrays (e.g. `featureRequests: "[...]"` instead of `featureRequests: [...]`).
 * The `jsonCoerce` / `z.preprocess` wrappers in the schema are meant to handle this, but
 * AI SDK v5 can throw an AI_TypeValidationError before the Zod preprocessors run.
 *
 * This function extracts the raw value from the error, coerces any string-encoded
 * array fields to actual arrays, and re-parses the corrected object with the schema.
 */
function recoverBatchAnalysisFromValidationError(err: unknown): BatchAnalysis | null {
  if (!err || typeof err !== 'object') return null;

  // The AI_TypeValidationError (or its cause) carries a `value` property with the raw LLM output.
  const candidates = [err, (err as Record<string, unknown>).cause];
  let rawValue: unknown = null;
  for (const candidate of candidates) {
    if (candidate && typeof candidate === 'object' && 'value' in (candidate as object)) {
      rawValue = (candidate as Record<string, unknown>).value;
      break;
    }
  }

  if (!rawValue || typeof rawValue !== 'object') return null;

  const obj = { ...(rawValue as Record<string, unknown>) };
  const arrayFields = ['painPoints', 'featureRequests', 'bugIndicators', 'conversionBarriers', 'satisfactionScores'] as const;
  for (const field of arrayFields) {
    if (typeof obj[field] === 'string') {
      try {
        const parsed = JSON.parse(obj[field] as string);
        if (Array.isArray(parsed)) {
          obj[field] = parsed;
        }
      } catch {
        obj[field] = [];
      }
    }
  }

  try {
    return BatchAnalysisSchema.parse(obj);
  } catch {
    return null;
  }
}

/**
 * Same coercion logic as recoverBatchAnalysisFromValidationError but for the
 * FinalAnalysis synthesis pass.  Claude occasionally serialises top-level array
 * fields (topBugs, topFeatureRequests, conversionBarriers) and nested arrays
 * (actionItems.*, satisfactionDistribution.top*) as JSON-encoded strings instead
 * of inline JSON arrays.  The AI SDK throws AI_TypeValidationError before Zod's
 * z.preprocess wrappers can run, so we must coerce the raw value manually here.
 */
function recoverFinalAnalysisFromValidationError(err: unknown): FinalAnalysis | null {
  if (!err || typeof err !== 'object') return null;

  const candidates = [err, (err as Record<string, unknown>).cause];
  let rawValue: unknown = null;
  for (const candidate of candidates) {
    if (candidate && typeof candidate === 'object' && 'value' in (candidate as object)) {
      rawValue = (candidate as Record<string, unknown>).value;
      break;
    }
  }

  if (!rawValue || typeof rawValue !== 'object') return null;

  const obj = { ...(rawValue as Record<string, unknown>) };

  // Coerce top-level array fields
  const topLevelArrayFields = ['topBugs', 'topFeatureRequests', 'conversionBarriers'] as const;
  for (const field of topLevelArrayFields) {
    if (typeof obj[field] === 'string') {
      try {
        const parsed = JSON.parse(obj[field] as string);
        if (Array.isArray(parsed)) obj[field] = parsed;
      } catch {
        obj[field] = [];
      }
    }
  }

  // Coerce nested actionItems array fields
  if (obj.actionItems && typeof obj.actionItems === 'object') {
    const ai = { ...(obj.actionItems as Record<string, unknown>) };
    for (const field of ['immediate', 'shortTerm', 'longTerm'] as const) {
      if (typeof ai[field] === 'string') {
        try {
          const parsed = JSON.parse(ai[field] as string);
          if (Array.isArray(parsed)) ai[field] = parsed;
        } catch {
          ai[field] = [];
        }
      }
    }
    obj.actionItems = ai;
  }

  // Coerce nested satisfactionDistribution array fields
  if (obj.satisfactionDistribution && typeof obj.satisfactionDistribution === 'object') {
    const sd = { ...(obj.satisfactionDistribution as Record<string, unknown>) };
    for (const field of ['topDrivers', 'topDetractors'] as const) {
      if (typeof sd[field] === 'string') {
        try {
          const parsed = JSON.parse(sd[field] as string);
          if (Array.isArray(parsed)) sd[field] = parsed;
        } catch {
          sd[field] = [];
        }
      }
    }
    obj.satisfactionDistribution = sd;
  }

  try {
    return FinalAnalysisSchema.parse(obj);
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Pass 1 — Batch analysis
// ---------------------------------------------------------------------------

/**
 * Analyses a single batch of conversations and extracts structured signals.
 */
async function analyseBatch(
  conversations: ConversationRecord[],
  batchIndex: number,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<BatchAnalysis> {
  const conversationText = formatConversationsForPrompt(conversations);

  const systemPrompt = `You are a product analyst for an AI-powered diagram maker app (users describe diagrams in plain language and the AI generates D2 diagram code). 
Your job is to analyse user conversations and extract structured insights to help improve the product and increase free-to-paid conversion.

The app lets users:
- Create diagrams from text descriptions (flowcharts, sequence diagrams, architecture diagrams, ER diagrams, etc.)
- Edit and refine diagrams through conversation
- Manage workspaces and diagrams

Free users have a credit limit. Paid plans remove or increase this limit.

IMPORTANT: Always return arrays as actual JSON arrays — never as JSON-encoded strings.`;

  const userPrompt = `Analyse the following ${conversations.length} user conversations with the AI diagram maker. Each shows a user prompt and the AI's response.

${conversationText}

Extract:
1. Pain points — what are users struggling with or frustrated about?
2. Feature requests — what capabilities do users want that don't exist?
3. Bug indicators — what seems broken or producing wrong results?
4. Sentiment — count how many are positive, neutral, or negative/frustrated
5. Conversion barriers — why might these free users NOT upgrade to paid?
6. Satisfaction scores — for EACH conversation, rate satisfaction 1-5:
   - 5 = Delighted: user got exactly what they wanted, no friction
   - 4 = Satisfied: user got a useful result with minor issues
   - 3 = Neutral: unclear outcome, informational request, or partial success
   - 2 = Disappointed: user did not get what they wanted, visible frustration
   - 1 = Very disappointed: error, complete mismatch, or explicit complaint
   Score based on: response quality, error presence, follow-up frustration signals, and whether the diagram request was fulfilled.

Be specific. Quote directly from user prompts where possible.`;

  let object: BatchAnalysis;
  try {
    const result = await generateObject({
      model: anthropic(BATCH_MODEL),
      schema: BatchAnalysisSchema,
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: BATCH_MAX_TOKENS,
    });
    object = result.object;
  } catch (err) {
    // Claude occasionally serialises array fields as JSON strings instead of
    // inline arrays. Try to recover by coercing those fields before re-throwing.
    const recovered = recoverBatchAnalysisFromValidationError(err);
    if (recovered) {
      console.log(`  Batch ${batchIndex + 1}: Recovered from string-array coercion error`);
      object = recovered;
    } else {
      const cause = err instanceof Error && (err as NodeJS.ErrnoException).cause
        ? ` (cause: ${String((err as NodeJS.ErrnoException).cause)})`
        : '';
      throw new Error(`Anthropic API call failed for batch ${batchIndex + 1}: ${err instanceof Error ? err.message : String(err)}${cause}`);
    }
  }

  console.log(`  Batch ${batchIndex + 1}: ${object.sentimentCounts.negative} negative, ${object.painPoints.length} pain points, ${object.bugIndicators.length} bugs`);

  return object;
}

// ---------------------------------------------------------------------------
// Pass 2 — Synthesis
// ---------------------------------------------------------------------------

/**
 * Takes all batch results plus statistical metrics and synthesises a final
 * prioritised analysis using the more capable Sonnet model.
 */
async function synthesiseAnalysis(
  batchResults: BatchAnalysis[],
  stats: StatisticalMetrics,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<FinalAnalysis> {
  // Aggregate sentiment counts across all batches
  const totalSentiment = batchResults.reduce(
    (acc, b) => ({
      positive: acc.positive + b.sentimentCounts.positive,
      neutral: acc.neutral + b.sentimentCounts.neutral,
      negative: acc.negative + b.sentimentCounts.negative,
    }),
    { positive: 0, neutral: 0, negative: 0 }
  );

  // Collect all pain points, bugs, features, barriers, and satisfaction scores from all batches
  const allPainPoints = batchResults.flatMap((b) => b.painPoints);
  const allBugs = batchResults.flatMap((b) => b.bugIndicators);
  const allFeatures = batchResults.flatMap((b) => b.featureRequests);
  const allBarriers = batchResults.flatMap((b) => b.conversionBarriers);
  const allSatisfactionScores = batchResults.flatMap((b) => b.satisfactionScores);

  // Pre-compute satisfaction distribution for the synthesis prompt
  const satScores = allSatisfactionScores.map((s) => s.score).filter((s) => s >= 1 && s <= 5);
  const satAvg = satScores.length > 0 ? satScores.reduce((a, b) => a + b, 0) / satScores.length : 0;
  const satDelighted = satScores.length > 0 ? (satScores.filter((s) => s >= 4).length / satScores.length) * 100 : 0;
  const satDisappointed = satScores.length > 0 ? (satScores.filter((s) => s <= 2).length / satScores.length) * 100 : 0;

  const systemPrompt = `You are a senior product analyst for an AI-powered diagram maker SaaS. 
Your task is to synthesise findings from multiple batch analyses into a final, prioritised report 
that will guide engineering and product decisions to improve free-to-paid conversion.

Be concrete, specific, and actionable. Prioritise findings by impact on conversion rate.`;

  const statsText = `
STATISTICAL METRICS (from ${stats.totalConversations} free-user conversations, ${stats.totalFreeUsers} free users, ${stats.totalPaidUsers} paid users):
- Error rate: ${stats.errorRate}%
- Top errors: ${stats.topErrors.map((e) => `"${e.message}" (${e.count}x)`).join('; ')}
- Credit pressure: ${stats.creditPressurePct}% of free users at ≥90% usage; ${stats.creditExceededPct}% exceeded limit
- Avg conversations per free user: ${stats.avgConversationsPerFreeUser}
- Avg conversations per paid user: ${stats.avgConversationsPerPaidUser} (${stats.freeToPaydEngagementRatio}x more)
- One-time user rate (free): ${stats.oneTimeUserRate}%
- Median response time: ${stats.medianProcessingTimeMs}ms, P95: ${stats.p95ProcessingTimeMs}ms
- Slow responses (>10s): ${stats.slowResponsePct}%`;

  const sentimentText = `
AGGREGATED SENTIMENT ACROSS ${batchResults.length} BATCHES:
- Positive: ${totalSentiment.positive}
- Neutral: ${totalSentiment.neutral}
- Negative/Frustrated: ${totalSentiment.negative}`;

  const painPointsText =
    allPainPoints.length > 0
      ? `\nPAIN POINTS IDENTIFIED (${allPainPoints.length} total):\n${allPainPoints.map((p) => `- [${p.severity}] ${p.theme}: ${p.description}${p.exampleQuote ? ` | Quote: "${p.exampleQuote}"` : ''}`).join('\n')}`
      : '\nPAIN POINTS: None identified';

  const bugsText =
    allBugs.length > 0
      ? `\nBUG INDICATORS (${allBugs.length} total):\n${allBugs.map((b) => `- ${b.title}: ${b.description}${b.exampleQuote ? ` | Quote: "${b.exampleQuote}"` : ''}`).join('\n')}`
      : '\nBUG INDICATORS: None identified';

  const featuresText =
    allFeatures.length > 0
      ? `\nFEATURE REQUESTS (${allFeatures.length} total):\n${allFeatures.map((f) => `- ${f.feature}: ${f.description}${f.exampleQuote ? ` | Quote: "${f.exampleQuote}"` : ''}`).join('\n')}`
      : '\nFEATURE REQUESTS: None identified';

  const barriersText =
    allBarriers.length > 0
      ? `\nCONVERSION BARRIERS:\n${[...new Set(allBarriers)].map((b) => `- ${b}`).join('\n')}`
      : '\nCONVERSION BARRIERS: None identified';

  const satisfactionText = satScores.length > 0
    ? `\nSATISFACTION SCORES (${satScores.length} conversations scored):
- Average score: ${satAvg.toFixed(2)}/5
- Delighted (4–5): ${satDelighted.toFixed(1)}%
- Disappointed (1–2): ${satDisappointed.toFixed(1)}%
- Score distribution: ${[1, 2, 3, 4, 5].map((s) => `${s}★: ${satScores.filter((x) => x === s).length}`).join(', ')}
- Low-scoring conversations (score ≤ 2): ${allSatisfactionScores.filter((s) => s.score <= 2).map((s) => s.reason).slice(0, 8).join(' | ')}`
    : '\nSATISFACTION SCORES: No data';

  const userPrompt = `Synthesise the following analysis data into a final prioritised product report.

${statsText}
${sentimentText}
${satisfactionText}
${painPointsText}
${bugsText}
${featuresText}
${barriersText}

Produce a prioritised report with:
1. An executive summary (2–4 sentences)
2. Overall sentiment interpretation
3. Satisfaction distribution — avg score, % delighted (4–5), % disappointed (1–2), top 3 drivers of satisfaction, top 3 detractors
4. Top 5 bugs to fix — deduplicated, each with a 1-sentence recommendation and up to 3 example quotes
5. Top 5 feature requests — deduplicated, each with a 1-sentence recommendation and up to 3 example quotes
6. Top 5 conversion barriers with a concise suggested fix each
7. Action items: up to 5 per bucket — immediate (this week), short-term (2–4 weeks), long-term (1–3 months)

Be concise. Each field should be 1–2 sentences max. Focus on what will move the needle on free-to-paid conversion.`;

  let object: FinalAnalysis;
  try {
    const result = await generateObject({
      model: anthropic(SYNTHESIS_MODEL),
      schema: FinalAnalysisSchema,
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: SYNTHESIS_MAX_TOKENS,
    });
    object = result.object;
  } catch (err) {
    // Claude occasionally serialises array fields as JSON strings instead of
    // inline arrays. Try to recover by coercing those fields before re-throwing.
    const recovered = recoverFinalAnalysisFromValidationError(err);
    if (recovered) {
      console.log('  Synthesis: Recovered from string-array coercion error');
      object = recovered;
    } else {
      const cause = err instanceof Error && (err as NodeJS.ErrnoException).cause
        ? ` (cause: ${String((err as NodeJS.ErrnoException).cause)})`
        : '';
      throw new Error(`Anthropic API call failed for synthesis: ${err instanceof Error ? err.message : String(err)}${cause}`);
    }
  }

  return object;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface RunAnalysisOptions {
  conversations: ConversationRecord[];
  stats: StatisticalMetrics;
  batchSize?: number;       // Conversations per batch (default: 20)
  maxBatches?: number;      // Max number of batches to run (default: 10)
}

export interface RunAnalysisResult {
  analysis: FinalAnalysis;
  batchCount: number;
  conversationsSampled: number;
  modelUsed: string;
}

/**
 * Runs the full two-pass LLM analysis.
 * Pass 1: batch extraction across multiple small batches.
 * Pass 2: synthesis into final prioritised report.
 */
export async function runAnalysis(options: RunAnalysisOptions): Promise<RunAnalysisResult> {
  const {
    conversations,
    stats,
    batchSize = 20,
    maxBatches = 10,
  } = options;

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is required for AI analysis');
  }

  const anthropic = createAnthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  // If there are no conversations, return a minimal analysis
  if (conversations.length === 0) {
    console.log('  No conversations to analyse — returning empty analysis');
    const emptyAnalysis: FinalAnalysis = {
      executiveSummary: 'No free-user conversations found for this period.',
      overallSentiment: {
        positivePct: 0,
        neutralPct: 0,
        negativePct: 0,
        interpretation: 'No data available for this period.',
      },
      topBugs: [],
      topFeatureRequests: [],
      conversionBarriers: [],
      satisfactionDistribution: { avgScore: 0, delightedPct: 0, disappointedPct: 0, topDrivers: [], topDetractors: [] },
      actionItems: { immediate: [], shortTerm: [], longTerm: [] },
    };
    return {
      analysis: emptyAnalysis,
      batchCount: 0,
      conversationsSampled: 0,
      modelUsed: SYNTHESIS_MODEL,
    };
  }

  // Split into batches, respecting the max batch limit
  const batches = chunk(conversations, batchSize).slice(0, maxBatches);
  const conversationsSampled = batches.reduce((s, b) => s + b.length, 0);

  console.log(`\nRunning Pass 1 — analysing ${batches.length} batches (${conversationsSampled} conversations)...`);

  const batchResults: BatchAnalysis[] = [];
  let lastBatchError: unknown = null;

  for (let i = 0; i < batches.length; i++) {
    try {
      const result = await analyseBatch(batches[i], i, anthropic);
      batchResults.push(result);
    } catch (err) {
      lastBatchError = err;
      const errMessage = err instanceof Error ? err.message : String(err);
      console.error(`  ✗ Batch ${i + 1} failed: ${errMessage}`);
      if (err instanceof Error && err.stack) {
        console.error(`    Cause: ${err.stack.split('\n')[1]?.trim() ?? ''}`);
      }
      // If the first batch fails with an auth/network error, abort early
      if (i === 0 && batchResults.length === 0) {
        const isAuthError = errMessage.toLowerCase().includes('401') || errMessage.toLowerCase().includes('unauthorized') || errMessage.toLowerCase().includes('api key') || errMessage.toLowerCase().includes('authentication');
        const isNetworkError = errMessage.toLowerCase().includes('network') || errMessage.toLowerCase().includes('econnrefused') || errMessage.toLowerCase().includes('fetch failed');
        if (isAuthError || isNetworkError) {
          console.error('\n  Aborting: first batch hit a fatal error, skipping remaining batches.');
          break;
        }
      }
    }
  }

  if (batchResults.length === 0) {
    const cause = lastBatchError instanceof Error ? lastBatchError.message : String(lastBatchError ?? 'unknown');
    throw new Error(`All batches failed.\n  Root cause: ${cause}\n  Check your ANTHROPIC_API_KEY and network connection.`);
  }

  console.log(`\nRunning Pass 2 — synthesising findings from ${batchResults.length} batches...`);
  const analysis = await synthesiseAnalysis(batchResults, stats, anthropic);

  return {
    analysis,
    batchCount: batchResults.length,
    conversationsSampled,
    modelUsed: SYNTHESIS_MODEL,
  };
}
