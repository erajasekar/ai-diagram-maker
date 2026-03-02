import { generateObject } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import type { ConversationRecord, StatisticalMetrics, BatchAnalysis, FinalAnalysis } from './types';
import { BatchAnalysisSchema, FinalAnalysisSchema } from './types';

// The analysis model — use the faster/cheaper Haiku-class model for batches,
// and the smarter Sonnet model for the final synthesis.
const BATCH_MODEL = 'claude-haiku-4-5';
const SYNTHESIS_MODEL = 'claude-sonnet-4-5';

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
        c.userRole ? `role=${c.userRole}` : null,
        c.userGoal ? `goal=${c.userGoal}` : null,
        c.creditUsagePct > 0 ? `credits=${Math.round(c.creditUsagePct)}%` : null,
      ]
        .filter(Boolean)
        .join(', ');

      return [
        `[${i + 1}] ${context ? `(${context})` : ''}`,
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

Free users have a credit limit. Paid plans remove or increase this limit.`;

  const userPrompt = `Analyse the following ${conversations.length} user conversations with the AI diagram maker. Each shows a user prompt and the AI's response.

${conversationText}

Extract:
1. Pain points — what are users struggling with or frustrated about?
2. Feature requests — what capabilities do users want that don't exist?
3. Bug indicators — what seems broken or producing wrong results?
4. Sentiment — count how many are positive, neutral, or negative/frustrated
5. Conversion barriers — why might these free users NOT upgrade to paid?

Be specific. Quote directly from user prompts where possible.`;

  const { object } = await generateObject({
    model: anthropic(BATCH_MODEL),
    schema: BatchAnalysisSchema,
    system: systemPrompt,
    prompt: userPrompt,
  });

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

  // Collect all pain points, bugs, features, and barriers from all batches
  const allPainPoints = batchResults.flatMap((b) => b.painPoints);
  const allBugs = batchResults.flatMap((b) => b.bugIndicators);
  const allFeatures = batchResults.flatMap((b) => b.featureRequests);
  const allBarriers = batchResults.flatMap((b) => b.conversionBarriers);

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

  const userPrompt = `Synthesise the following analysis data into a final prioritised product report.

${statsText}
${sentimentText}
${painPointsText}
${bugsText}
${featuresText}
${barriersText}

Produce a prioritised report with:
1. An executive summary (2–4 sentences)
2. Overall sentiment interpretation
3. Top bugs to fix (deduplicated, prioritised by frequency and impact on conversion)
4. Top feature requests (deduplicated, ordered by conversion impact)
5. Specific conversion barriers with suggested fixes
6. Concrete action items: immediate (this week), short-term (2–4 weeks), long-term (1–3 months)

Focus on what will move the needle on free-to-paid conversion.`;

  const { object } = await generateObject({
    model: anthropic(SYNTHESIS_MODEL),
    schema: FinalAnalysisSchema,
    system: systemPrompt,
    prompt: userPrompt,
  });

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
  for (let i = 0; i < batches.length; i++) {
    try {
      const result = await analyseBatch(batches[i], i, anthropic);
      batchResults.push(result);
    } catch (err) {
      console.warn(`  Warning: Batch ${i + 1} failed, skipping. Error: ${err}`);
    }
  }

  if (batchResults.length === 0) {
    throw new Error('All batches failed — check your ANTHROPIC_API_KEY and network connection');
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
