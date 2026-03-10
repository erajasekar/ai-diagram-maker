import { z } from 'zod';

/**
 * Coerces a JSON-encoded string into a parsed value and optionally truncates arrays.
 * Guards against models that serialise array/object fields as JSON strings, and
 * prevents hard Zod validation failures when the model returns slightly more items
 * than the schema's .max() hint allows.
 */
function jsonCoerce<T extends z.ZodTypeAny>(schema: T, maxItems?: number) {
  return z.preprocess((val) => {
    let parsed = val;
    if (typeof val === 'string') {
      try {
        parsed = JSON.parse(val);
      } catch {
        return val;
      }
    }
    if (maxItems !== undefined && Array.isArray(parsed)) {
      return parsed.slice(0, maxItems);
    }
    return parsed;
  }, schema);
}

// ---------------------------------------------------------------------------
// Raw data from the database
// ---------------------------------------------------------------------------

export interface ConversationTurn {
  conversationId: string;
  prompt: string;
  llmResponse: string | null;   // AI text explanation (no D2 code)
  errorMessage: string | null;
  conversationType: string | null;
  createdAt: Date;
  turnIndex: number;             // 0 = initial, 1+ = follow-ups
  /** True when the prompt is identical to a previous turn — system auto-fix retry, not a user correction */
  isAutoFix: boolean;
  /**
   * True when errorMessage has the [AUTOFIX] prefix — the AI generated D2 code that failed to compile
   * and the system initiated an autofix retry for the NEXT turn.
   */
  isActiveAutoFix: boolean;
  /**
   * True when errorMessage has no [AUTOFIX] prefix but still contains a D2 block, meaning
   * autofix retries were exhausted (error starts with "Unable to automatically fix").
   */
  isExhaustedAutoFix: boolean;
  /** The parsed error text extracted from the errorMessage field (strips [AUTOFIX] prefix and D2 block). */
  autoFixError: string | null;
  /** The failing D2 code extracted from the backtick block in errorMessage. */
  autoFixD2Code: string | null;
}

export interface RevisionRecord {
  revisionId: string;
  version: number;
  diagramCode: string | null;   // Full D2 code — never truncated
  compilationError: string | null;
  createdAt: Date;
}

/** A single diagram's full conversation + revision history. */
export interface DiagramThread {
  diagramId: string;
  userId: string;
  userEmail: string;
  diagramTitle: string;
  conversations: ConversationTurn[];   // Ordered by createdAt asc
  revisions: RevisionRecord[];          // Ordered by version asc
  /** Convenience: first revision's D2 code (the initial AI generation) */
  initialD2Code: string | null;
  /** Whether any revision has a compilationError */
  hasCompilationError: boolean;
  /** Number of genuine user follow-up prompts (excludes auto-fix retries) */
  followUpCount: number;
  /** Number of system auto-fix retries (same prompt resubmitted after compilation failure) */
  autoFixCount: number;
  /** True when any conversation turn's autofix retries were exhausted (system gave up fixing D2 errors) */
  hasExhaustedAutoFix: boolean;
}

export interface FetchResult {
  threads: DiagramThread[];
  period: { start: Date; end: Date };
  totalThreads: number;
  totalUniqueUsers: number;
}

// ---------------------------------------------------------------------------
// Statistical metrics (computed without LLM)
// ---------------------------------------------------------------------------

export interface StatisticalMetrics {
  totalThreads: number;
  totalUniqueUsers: number;
  compilationErrorRate: number;         // % of threads with at least one compilation error
  followUpRate: number;                 // % of threads that had at least one genuine user follow-up
  avgFollowUpsPerThread: number;
  autoFixRate: number;                  // % of threads that had at least one auto-fix retry
  multiTurnRate: number;                // % of threads with 2+ conversations
  avgRevisionsPerThread: number;
  conversationTypeCounts: Record<string, number>; // 'text', 'image', 'code', etc.
}

// ---------------------------------------------------------------------------
// Shared enums
// ---------------------------------------------------------------------------

export const SeverityEnum = z.enum(['critical', 'major', 'minor']);

// ---------------------------------------------------------------------------
// Per-thread AI evaluation schema (Pass 1)
// ---------------------------------------------------------------------------

export const QualityEvaluationSchema = z.object({
  diagramId: z.string().optional().describe('Source diagram ID for traceability'),
  diagramTitle: z.string().optional().describe('Source diagram title for traceability'),

  qualityScore: z
    .number()
    .min(0)
    .max(10)
    .describe(
      'Overall weighted quality score (0–10): (syntacticValidity × 0.35) + (semanticCorrectness × 0.25) + (styleValidity × 0.15) + (structuralQuality × 0.15) + (completenessAndIntent × 0.10)'
    ),

  syntaxValid: z
    .boolean()
    .describe('Convenience boolean — true when syntacticValidity >= 7'),

  diagramTypeAppropriate: z
    .boolean()
    .describe('Whether the chosen diagram type/structure is appropriate for the user\'s request'),

  syntacticValidity: z
    .number()
    .int()
    .min(0)
    .max(10)
    .describe('Dimension 1 — Does the code follow D2 grammar rules without parse errors? (0=unparseable, 10=zero errors)'),

  semanticCorrectness: z
    .number()
    .int()
    .min(0)
    .max(10)
    .describe('Dimension 2 — Do references, connections, and cross-container paths make sense? (0=all broken, 10=fully correct)'),

  styleValidity: z
    .number()
    .int()
    .min(0)
    .max(10)
    .describe('Dimension 3 — Are all style.* properties valid for their element type and within allowed value ranges? (0=all invalid, 10=all valid)'),

  structuralQuality: z
    .number()
    .int()
    .min(0)
    .max(10)
    .describe('Dimension 4 — Is the D2 code well-organized, readable, and idiomatic? (0=unreadable, 10=excellent structure)'),

  completenessAndIntent: z
    .number()
    .int()
    .min(0)
    .max(10)
    .describe('Dimension 5 — Does the code represent a complete, renderable, meaningful diagram matching stated intent? (0=empty, 10=fully complete)'),

  issues: jsonCoerce(
    z.array(
      z.object({
        category: z
          .enum(['syntax', 'semantic', 'style', 'quality'])
          .describe('Error type: syntax=parse/grammar errors, semantic=reference/logic errors, style=invalid style properties, quality=poor practice'),
        description: z.string().describe('Concise description of the specific issue'),
        severity: SeverityEnum,
      })
    ).default([])
  ).describe('List of specific issues found in the generated D2 code'),

  recommendations: jsonCoerce(
    z.array(z.string()).max(5).default([])
  ).describe('Specific, actionable recommendations to improve D2 generation for this type of request'),

  followUpAnalysis: z.object({
    neededCorrection: z
      .boolean()
      .describe('Whether the user\'s follow-up messages indicate the initial D2 was unsatisfactory'),
    reason: z
      .string()
      .nullable()
      .describe('If neededCorrection=true, what specifically was wrong based on follow-up prompts'),
  }).default({ neededCorrection: false, reason: null }),

  summary: z
    .string()
    .describe('1–2 sentence summary of the D2 code quality for this specific diagram request'),
});

export type QualityEvaluation = z.infer<typeof QualityEvaluationSchema>;

// ---------------------------------------------------------------------------
// Aggregate report schema (Pass 2 — synthesis across all evaluations)
// ---------------------------------------------------------------------------

export const AggregateReportSchema = z.object({
  executiveSummary: z
    .string()
    .describe('2–4 sentence plain-English summary of overall D2 generation quality'),

  averageQualityScore: z
    .number()
    .describe('Mean quality score across all evaluated threads (1–10)'),

  qualityDistribution: z.object({
    excellent: z.number().describe('% of threads scoring 9–10'),
    good: z.number().describe('% of threads scoring 7–8'),
    fair: z.number().describe('% of threads scoring 5–6'),
    poor: z.number().describe('% of threads scoring 1–4'),
  }).default({ excellent: 0, good: 0, fair: 0, poor: 0 }),

  topIssuePatterns: jsonCoerce(
    z.array(
      z.object({
        pattern: z.string().describe('Short name for the issue pattern, e.g. "Missing edge labels"'),
        description: z.string().describe('What this pattern looks like and why it occurs'),
        frequency: z.string().describe('How common, e.g. "~40% of diagrams"'),
        severity: SeverityEnum,
        recommendation: z.string().describe('Concrete improvement to the AI generation logic or prompt'),
      })
    ).default([]),
    10
  ).describe('Top recurring issue patterns across all evaluated D2 outputs'),

  topRecommendations: jsonCoerce(
    z.array(z.string()).default([]),
    8
  ).describe('Most impactful recommendations for improving D2 generation quality, ordered by impact'),

  diagramTypeInsights: jsonCoerce(
    z.array(
      z.object({
        diagramType: z.string().describe('e.g. "flowchart", "sequence", "ER", "architecture"'),
        qualityObservation: z.string().describe('Quality pattern specific to this diagram type'),
        suggestion: z.string().describe('How to improve generation for this diagram type'),
      })
    ).default([]),
    6
  ).describe('Quality observations broken down by diagram type'),

  followUpPatterns: jsonCoerce(
    z.array(z.string()).default([]),
    5
  ).describe('Common reasons users needed to follow up and correct the initial D2 output'),

  actionItems: z.object({
    immediate: jsonCoerce(z.array(z.string()).default([]), 5).describe(
      'Fix this week — typically critical generation bugs or very common failure patterns'
    ),
    shortTerm: jsonCoerce(z.array(z.string()).default([]), 5).describe(
      'Improvements for the next 2–4 weeks'
    ),
    longTerm: jsonCoerce(z.array(z.string()).default([]), 5).describe(
      'Strategic D2 generation quality improvements over 1–3 months'
    ),
  }).default({ immediate: [], shortTerm: [], longTerm: [] }),
});

export type AggregateReport = z.infer<typeof AggregateReportSchema>;

// ---------------------------------------------------------------------------
// Complete run output stored to disk
// ---------------------------------------------------------------------------

export interface AnalysisRun {
  runDate: string;
  period: {
    start: string;
    end: string;
    label: string;
  };
  stats: StatisticalMetrics;
  evaluations: QualityEvaluation[];
  report: AggregateReport;
  metadata: {
    threadsEvaluated: number;
    modelUsed: string;
    durationMs: number;
  };
}

// ---------------------------------------------------------------------------
// Trend index entry
// ---------------------------------------------------------------------------

export interface TrendIndexEntry {
  date: string;                 // YYYY-MM-DD or date-range label
  period: { start: string; end: string };
  stats: {
    totalThreads: number;
    compilationErrorRate: number;
    followUpRate: number;
    avgQualityScore: number;
  };
  topIssue: string | null;
  topRecommendation: string | null;
  executiveSummary: string;
  reportPath: string;
  analysisPath: string;
}
