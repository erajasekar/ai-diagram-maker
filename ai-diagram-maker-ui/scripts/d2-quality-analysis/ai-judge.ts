import { generateObject } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import type {
  DiagramThread,
  QualityEvaluation,
  AggregateReport,
  StatisticalMetrics,
} from './types';
import { QualityEvaluationSchema, AggregateReportSchema } from './types';

// Sonnet for both passes — strong reasoning for code quality judgment
const JUDGE_MODEL = 'claude-sonnet-4-5';
const SYNTHESIS_MODEL = 'claude-sonnet-4-5';

// Per-thread evaluation tokens — generous since full D2 code is included
const JUDGE_MAX_TOKENS = 4096;
// Synthesis tokens — larger since it aggregates many evaluations
const SYNTHESIS_MAX_TOKENS = 8192;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Builds a human-readable text block for a single diagram thread.
 * D2 code is NEVER truncated.
 */
function formatThreadForPrompt(thread: DiagramThread): string {
  const lines: string[] = [];

  lines.push(`DIAGRAM: "${thread.diagramTitle}" (diagramId: ${thread.diagramId})`);
  lines.push('');

  // Initial user request
  const initial = thread.conversations[0];
  lines.push(`--- INITIAL USER REQUEST (conversationId: ${initial.conversationId}) ---`);
  lines.push(initial.prompt);
  lines.push('');

  if (initial.llmResponse) {
    lines.push('--- AI TEXT RESPONSE (non-D2 part) ---');
    lines.push(initial.llmResponse);
    lines.push('');
  }

  // Initial D2 code — full, untruncated
  if (thread.initialD2Code) {
    lines.push('--- GENERATED D2 CODE (version 1, full — not truncated) ---');
    lines.push(thread.initialD2Code);
    lines.push('');
  } else {
    lines.push('--- GENERATED D2 CODE ---');
    lines.push('(no D2 code found for this diagram)');
    lines.push('');
  }

  // Compilation error if any
  const initialRevision = thread.revisions.find((r) => r.version === 1);
  if (initialRevision?.compilationError) {
    lines.push('--- D2 COMPILATION ERROR ---');
    lines.push(initialRevision.compilationError);
    lines.push('');
  }

  // Follow-up prompts (quality signals)
  const followUps = thread.conversations.slice(1);
  if (followUps.length > 0) {
    lines.push(`--- USER FOLLOW-UP MESSAGES (${followUps.length} total — indicate quality issues with initial D2) ---`);
    followUps.forEach((c, i) => {
      lines.push(`[Follow-up ${i + 1}] (conversationId: ${c.conversationId}): ${c.prompt}`);
      if (c.errorMessage) {
        lines.push(`  [Error]: ${c.errorMessage}`);
      }
    });
    lines.push('');
  }

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Pass 1 — Per-thread evaluation
// ---------------------------------------------------------------------------

const JUDGE_SYSTEM_PROMPT = `You are an expert D2 diagram language reviewer and software architect.

D2 is a modern diagram scripting language. Here are key D2 syntax rules:
- Nodes: \`nodeName\` or \`nodeName: "Label"\`
- Edges: \`a -> b\` (directed), \`a -- b\` (undirected), \`a <-> b\` (bidirectional)
- Edge labels: \`a -> b: "label"\`
- Shapes: \`node.shape: rectangle\` (or circle, diamond, hexagon, oval, etc.)
- Containers/groups: \`group: { child1; child2 }\`
- Styling: \`node.style.fill: "color"\`
- Sequence diagrams: use \`shape: sequence_diagram\` with actors and arrows
- SQL tables: \`table.shape: sql_table\` with column definitions
- Classes/objects: use containers with methods

Your job is to evaluate the quality of AI-generated D2 code against the user's original request.
Focus on:
1. Does the D2 code correctly represent what the user asked for?
2. Is the D2 syntax valid? (check for obvious errors)
3. Is the diagram complete or are key elements missing?
4. Is the diagram type/structure appropriate for the request?
5. Do the user's follow-up messages reveal that the initial D2 was unsatisfactory?

Be specific and precise. Always return arrays as actual JSON arrays, not JSON-encoded strings.`;

/**
 * Evaluates a single diagram thread using the AI judge.
 * The full D2 code is always sent — never truncated.
 */
async function evaluateThread(
  thread: DiagramThread,
  threadIndex: number,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<QualityEvaluation> {
  const threadText = formatThreadForPrompt(thread);
  const hasCode = thread.initialD2Code != null;
  const hasFollowUps = thread.followUpCount > 0;

  const userPrompt = `Evaluate the quality of the AI-generated D2 diagram code below.

${threadText}

Assess:
1. Overall quality score (1–10): Does the D2 code do a good job fulfilling the user's request?
2. Syntax validity: Is the D2 code syntactically correct?${hasCode ? '' : ' (no code was generated)'}
3. Relevance (1–5): How well does the diagram match what the user asked for?
4. Completeness (1–5): Are all requested elements present?
5. Diagram type: Is the diagram structure (flowchart, sequence, ER, etc.) appropriate?
6. Specific issues: List any concrete problems found in the D2 code.
7. Recommendations: What should be improved in the AI generation logic for this type of request?
${hasFollowUps ? '8. Follow-up analysis: The user sent follow-up messages — did they indicate the initial D2 was wrong or incomplete?' : ''}

Be concrete and actionable.`;

  const result = await generateObject({
    model: anthropic(JUDGE_MODEL),
    schema: QualityEvaluationSchema,
    system: JUDGE_SYSTEM_PROMPT,
    prompt: userPrompt,
    maxOutputTokens: JUDGE_MAX_TOKENS,
  });

  console.log(
    `  [${threadIndex + 1}] "${thread.diagramTitle.slice(0, 40)}" — score: ${result.object.qualityScore}/10, issues: ${result.object.issues.length}`
  );

  return {
    ...result.object,
    diagramId: thread.diagramId,
    diagramTitle: thread.diagramTitle,
  };
}

// ---------------------------------------------------------------------------
// Pass 2 — Synthesis across all evaluations
// ---------------------------------------------------------------------------

/**
 * Synthesises all per-thread evaluations and statistical metrics into a
 * final prioritised aggregate quality report.
 */
async function synthesiseResults(
  evaluations: QualityEvaluation[],
  stats: StatisticalMetrics,
  anthropic: ReturnType<typeof createAnthropic>
): Promise<AggregateReport> {
  // Compute average score
  const avgScore =
    evaluations.length > 0
      ? evaluations.reduce((s, e) => s + e.qualityScore, 0) / evaluations.length
      : 0;

  // Tally quality distribution
  const dist = { excellent: 0, good: 0, fair: 0, poor: 0 };
  for (const e of evaluations) {
    if (e.qualityScore >= 9) dist.excellent++;
    else if (e.qualityScore >= 7) dist.good++;
    else if (e.qualityScore >= 5) dist.fair++;
    else dist.poor++;
  }
  const total = evaluations.length || 1;
  const qualityDistribution = {
    excellent: Math.round((dist.excellent / total) * 1000) / 10,
    good: Math.round((dist.good / total) * 1000) / 10,
    fair: Math.round((dist.fair / total) * 1000) / 10,
    poor: Math.round((dist.poor / total) * 1000) / 10,
  };

  // Aggregate all issues and recommendations
  const allIssues = evaluations.flatMap((e) => e.issues);
  const allRecommendations = evaluations.flatMap((e) => e.recommendations);
  const allFollowUpReasons = evaluations
    .filter((e) => e.followUpAnalysis.neededCorrection && e.followUpAnalysis.reason)
    .map((e) => e.followUpAnalysis.reason!);
  const allSummaries = evaluations.map((e, i) => `[${i + 1}] ${e.summary}`);

  const systemPrompt = `You are a senior AI systems engineer responsible for improving an AI diagram generation system.
Your task is to synthesise quality evaluation findings from multiple diagram threads into a prioritised improvement report.
Be concrete, specific, and actionable. Focus on patterns across all evaluations, not individual cases.
Always return arrays as actual JSON arrays, not JSON-encoded strings.`;

  const statsText = `
STATISTICAL OVERVIEW (${stats.totalThreads} threads from ${stats.totalUniqueUsers} users):
- Compilation error rate: ${stats.compilationErrorRate}%
- Follow-up correction rate: ${stats.followUpRate}%
- Average follow-ups per thread: ${stats.avgFollowUpsPerThread}
- Multi-turn conversation rate: ${stats.multiTurnRate}%
- Average revisions per diagram: ${stats.avgRevisionsPerThread}
- Conversation types: ${Object.entries(stats.conversationTypeCounts).map(([k, v]) => `${k}=${v}`).join(', ')}`;

  const evalStatsText = `
EVALUATION SUMMARY (${evaluations.length} threads evaluated):
- Average quality score: ${avgScore.toFixed(1)}/10
- Quality distribution: Excellent(9-10): ${qualityDistribution.excellent}% | Good(7-8): ${qualityDistribution.good}% | Fair(5-6): ${qualityDistribution.fair}% | Poor(1-4): ${qualityDistribution.poor}%
- Syntax valid: ${evaluations.filter((e) => e.syntaxValid).length}/${evaluations.length}
- Diagram type appropriate: ${evaluations.filter((e) => e.diagramTypeAppropriate).length}/${evaluations.length}
- Needed follow-up correction: ${evaluations.filter((e) => e.followUpAnalysis.neededCorrection).length}/${evaluations.length}`;

  const issuesText =
    allIssues.length > 0
      ? `\nALL ISSUES FOUND (${allIssues.length} total):\n${allIssues.map((i) => `- [${i.severity}/${i.category}] ${i.description}`).join('\n')}`
      : '\nISSUES: None identified';

  const recommendationsText =
    allRecommendations.length > 0
      ? `\nALL RECOMMENDATIONS (${allRecommendations.length} total):\n${[...new Set(allRecommendations)].map((r) => `- ${r}`).join('\n')}`
      : '\nRECOMMENDATIONS: None identified';

  const followUpText =
    allFollowUpReasons.length > 0
      ? `\nFOLLOW-UP CORRECTION REASONS:\n${allFollowUpReasons.map((r) => `- ${r}`).join('\n')}`
      : '\nFOLLOW-UP REASONS: No correction follow-ups detected';

  const summariesText = `\nINDIVIDUAL THREAD SUMMARIES:\n${allSummaries.join('\n')}`;

  const userPrompt = `Synthesise the following D2 generation quality evaluation data into a final prioritised improvement report.

${statsText}
${evalStatsText}
${issuesText}
${recommendationsText}
${followUpText}
${summariesText}

Produce a prioritised report with:
1. An executive summary (2–4 sentences on overall D2 generation quality)
2. Average quality score and distribution breakdown
3. Top 10 issue patterns — deduplicated and ordered by severity/frequency, each with a concrete recommendation for the AI generation system
4. Top 8 actionable recommendations (most impactful improvements to the AI D2 generator)
5. Diagram-type-specific quality insights (up to 6)
6. Common follow-up correction patterns
7. Action items: up to 5 each — immediate (this week), short-term (2–4 weeks), long-term (1–3 months)

Be specific about what in the AI's D2 generation logic or prompts should change.`;

  const result = await generateObject({
    model: anthropic(SYNTHESIS_MODEL),
    schema: AggregateReportSchema,
    system: systemPrompt,
    prompt: userPrompt,
    maxOutputTokens: SYNTHESIS_MAX_TOKENS,
  });

  // Patch the computed values that don't need LLM judgment
  return {
    ...result.object,
    averageQualityScore: Math.round(avgScore * 10) / 10,
    qualityDistribution,
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface RunJudgeOptions {
  threads: DiagramThread[];
  stats: StatisticalMetrics;
  concurrency?: number;   // How many threads to evaluate in parallel (default: 3)
}

export interface RunJudgeResult {
  evaluations: QualityEvaluation[];
  report: AggregateReport;
  threadsEvaluated: number;
  modelUsed: string;
}

/**
 * Runs the full two-pass AI quality analysis.
 *
 * Pass 1: Evaluates each diagram thread individually with full D2 code (never truncated).
 * Pass 2: Synthesises all evaluations into a prioritised quality report.
 */
export async function runJudge(options: RunJudgeOptions): Promise<RunJudgeResult> {
  const { threads, stats, concurrency = 3 } = options;

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY environment variable is required');
  }

  const anthropic = createAnthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  if (threads.length === 0) {
    const emptyReport: AggregateReport = {
      executiveSummary: 'No diagram threads found for this period.',
      averageQualityScore: 0,
      qualityDistribution: { excellent: 0, good: 0, fair: 0, poor: 0 },
      topIssuePatterns: [],
      topRecommendations: [],
      diagramTypeInsights: [],
      followUpPatterns: [],
      actionItems: { immediate: [], shortTerm: [], longTerm: [] },
    };
    return {
      evaluations: [],
      report: emptyReport,
      threadsEvaluated: 0,
      modelUsed: JUDGE_MODEL,
    };
  }

  console.log(`\nPass 1 — Evaluating ${threads.length} diagram threads (concurrency: ${concurrency})...`);

  const evaluations: QualityEvaluation[] = new Array(threads.length);
  let completedCount = 0;

  // Process in parallel chunks respecting the concurrency limit
  for (let i = 0; i < threads.length; i += concurrency) {
    const chunk = threads.slice(i, i + concurrency);
    const results = await Promise.allSettled(
      chunk.map((thread, offset) => evaluateThread(thread, i + offset, anthropic))
    );

    for (let j = 0; j < results.length; j++) {
      const result = results[j];
      const idx = i + j;
      if (result.status === 'fulfilled') {
        evaluations[idx] = result.value;
        completedCount++;
      } else {
        const errMsg = result.reason instanceof Error ? result.reason.message : String(result.reason);
        console.error(`  ✗ Thread ${idx + 1} failed: ${errMsg}`);
        // Insert a minimal fallback evaluation so the synthesis still runs
        evaluations[idx] = {
          diagramId: threads[idx].diagramId,
          diagramTitle: threads[idx].diagramTitle,
          qualityScore: 1,
          syntaxValid: false,
          relevanceScore: 1,
          completenessScore: 1,
          diagramTypeAppropriate: false,
          issues: [{ category: 'other', description: `Evaluation failed: ${errMsg}`, severity: 'low' }],
          recommendations: [],
          followUpAnalysis: { neededCorrection: false, reason: null },
          summary: `Evaluation failed for thread ${idx + 1}.`,
        };
      }
    }
  }

  console.log(`  Completed ${completedCount}/${threads.length} evaluations`);

  if (completedCount === 0) {
    throw new Error('All thread evaluations failed. Check your ANTHROPIC_API_KEY and network connection.');
  }

  console.log('\nPass 2 — Synthesising findings...');
  const report = await synthesiseResults(evaluations, stats, anthropic);

  return {
    evaluations,
    report,
    threadsEvaluated: completedCount,
    modelUsed: JUDGE_MODEL,
  };
}
