import { z } from 'zod';

/**
 * Zod preprocessor that coerces a JSON-encoded string into a parsed value.
 * Needed because some Claude models (especially Haiku) occasionally return
 * array/object fields as JSON strings instead of inline JSON.
 */
function jsonCoerce<T extends z.ZodTypeAny>(schema: T) {
  return z.preprocess((val) => {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return val;
      }
    }
    return val;
  }, schema);
}

// ---------------------------------------------------------------------------
// Raw data from the database
// ---------------------------------------------------------------------------

export interface ConversationRecord {
  conversationId: string;
  userId: string;
  userEmail: string;
  userRole: string | null;
  userGoal: string | null;
  userSource: string | null;
  onboardingComplete: boolean;
  userSignupDate: Date;
  isPaidUser: boolean;
  planName: string | null;
  creditsLimit: number;
  creditsUsed: number;
  creditsRemaining: number;
  creditUsagePct: number;
  prompt: string;
  llmResponse: string | null;
  errorMessage: string | null;
  processingTime: number | null;
  creditsUsedForConversation: number;
  totalTokens: number;
  modelUsed: string;
  conversationDate: Date;
}

export interface FetchResult {
  conversations: ConversationRecord[];
  period: { start: Date; end: Date };
  totalFreeUsers: number;
  totalPaidUsers: number;
}

// ---------------------------------------------------------------------------
// Statistical metrics (computed without LLM)
// ---------------------------------------------------------------------------

export interface StatisticalMetrics {
  totalConversations: number;
  totalFreeUsers: number;
  totalPaidUsers: number;
  errorRate: number;
  topErrors: Array<{ message: string; count: number }>;
  creditPressurePct: number;         // % of free users at ≥90% credit usage
  creditExceededPct: number;         // % of free users who exceeded their limit
  avgConversationsPerFreeUser: number;
  avgConversationsPerPaidUser: number;
  oneTimeUserRate: number;           // % of free users with only 1 conversation
  medianProcessingTimeMs: number;
  p95ProcessingTimeMs: number;
  slowResponsePct: number;           // % of responses taking >10 seconds
  freeToPaydEngagementRatio: number; // paid avg / free avg conversations
}

// ---------------------------------------------------------------------------
// LLM analysis — batch extraction schema
// ---------------------------------------------------------------------------

export const BatchAnalysisSchema = z.object({
  painPoints: jsonCoerce(z.array(
    z.object({
      theme: z.string().describe('Short label for the pain point, e.g. "Diagram not rendering"'),
      description: z.string().describe('Detailed explanation of the issue'),
      severity: z.enum(['critical', 'high', 'medium', 'low']),
      exampleQuote: z.string().describe('Short verbatim or paraphrased quote from a user prompt'),
    })
  ).default([])).describe('Problems and frustrations users are experiencing'),

  featureRequests: jsonCoerce(z.array(
    z.object({
      feature: z.string().describe('Concise feature name, e.g. "Export to PDF"'),
      description: z.string().describe('What the user wants and why'),
      exampleQuote: z.string().describe('Short verbatim or paraphrased quote from a user prompt'),
    })
  ).default([])).describe('Capabilities users are asking for that do not exist yet'),

  bugIndicators: jsonCoerce(z.array(
    z.object({
      title: z.string().describe('Short bug title, e.g. "Arrow labels disappear on reload"'),
      description: z.string().describe('What appears to be broken based on user language'),
      exampleQuote: z.string().describe('Short verbatim or paraphrased quote from a user prompt'),
    })
  ).default([])).describe('Signals that something is broken or producing wrong results'),

  sentimentCounts: z.object({
    positive: z.number().int().describe('Number of conversations with positive tone'),
    neutral: z.number().int().describe('Number of conversations with neutral/informational tone'),
    negative: z.number().int().describe('Number of conversations showing frustration or disappointment'),
  }).default({ positive: 0, neutral: 0, negative: 0 }),

  satisfactionScores: jsonCoerce(z.array(
    z.object({
      index: z.number().int().describe('1-based position of the conversation in this batch'),
      score: z.number().int().min(1).max(5).describe('1=very disappointed, 2=disappointed, 3=neutral, 4=satisfied, 5=delighted'),
      reason: z.string().describe('One sentence explaining this score'),
    })
  ).default([])).describe('Per-conversation satisfaction score: did the user get what they wanted from this interaction?'),

  conversionBarriers: jsonCoerce(z.array(
    z.string().describe('A specific reason a free user might not upgrade, inferred from the conversations')
  ).default([])).describe('Reasons free users might not convert to paid, based on their prompts'),
});

export type BatchAnalysis = z.infer<typeof BatchAnalysisSchema>;

// ---------------------------------------------------------------------------
// LLM analysis — final synthesis schema
// ---------------------------------------------------------------------------

export const FinalAnalysisSchema = z.object({
  executiveSummary: z.string().describe('2–4 sentence plain-English summary of the overall findings'),

  overallSentiment: z.object({
    positivePct: z.number().default(0).describe('Percentage of conversations with positive tone (0–100)'),
    neutralPct: z.number().default(0).describe('Percentage of conversations with neutral tone (0–100)'),
    negativePct: z.number().default(0).describe('Percentage of conversations with negative/frustrated tone (0–100)'),
    interpretation: z.string().default('').describe('What this sentiment distribution means for the product'),
  }).default({ positivePct: 0, neutralPct: 0, negativePct: 0, interpretation: '' }),

  topBugs: jsonCoerce(z.array(
    z.object({
      title: z.string(),
      priority: z.enum(['critical', 'high', 'medium', 'low']),
      frequency: z.string().describe('How common this bug appears to be, e.g. "Very common — 30%+ of users"'),
      userImpact: z.string().describe('How this bug affects the user experience'),
      recommendation: z.string().describe('Concrete fix or investigation step'),
      exampleQuotes: jsonCoerce(z.array(z.string()).max(3)).default([]),
    })
  ).max(5).default([])).describe('Top 5 bugs to fix, ordered by priority'),

  topFeatureRequests: jsonCoerce(z.array(
    z.object({
      title: z.string(),
      demand: z.enum(['very_high', 'high', 'medium', 'low']),
      conversionImpact: z.enum(['high', 'medium', 'low']).describe('Likely impact on free-to-paid conversion'),
      userSegment: z.string().describe('Who is asking for this — e.g. "developers", "all users", "designers"'),
      recommendation: z.string().describe('Suggested implementation direction'),
      exampleQuotes: jsonCoerce(z.array(z.string()).max(3)).default([]),
    })
  ).max(5).default([])).describe('Top 5 feature requests ordered by demand and conversion impact'),

  conversionBarriers: jsonCoerce(z.array(
    z.object({
      barrier: z.string().describe('Description of the conversion barrier'),
      impact: z.enum(['high', 'medium', 'low']),
      suggestedFix: z.string().describe('How to address this barrier to improve conversion'),
    })
  ).max(5).default([])).describe('Top 5 barriers preventing free users from converting to paid'),

  satisfactionDistribution: z.object({
    avgScore: z.number().describe('Mean satisfaction score across all conversations (1–5)'),
    delightedPct: z.number().describe('% of conversations scoring 4–5 (user got what they wanted)'),
    disappointedPct: z.number().describe('% of conversations scoring 1–2 (user did not get what they wanted)'),
    topDrivers: jsonCoerce(z.array(z.string()).max(3)).default([]).describe('Top factors driving satisfaction'),
    topDetractors: jsonCoerce(z.array(z.string()).max(3)).default([]).describe('Top factors driving dissatisfaction'),
  }).default({ avgScore: 0, delightedPct: 0, disappointedPct: 0, topDrivers: [], topDetractors: [] }),

  actionItems: z.object({
    immediate: jsonCoerce(z.array(z.string()).max(5)).default([]).describe('Actions to take this week — typically critical bugs or quick wins'),
    shortTerm: jsonCoerce(z.array(z.string()).max(5)).default([]).describe('Actions for the next 2–4 weeks'),
    longTerm: jsonCoerce(z.array(z.string()).max(5)).default([]).describe('Strategic improvements over the next 1–3 months'),
  }).default({ immediate: [], shortTerm: [], longTerm: [] }),
});

export type FinalAnalysis = z.infer<typeof FinalAnalysisSchema>;

// ---------------------------------------------------------------------------
// Complete run output stored to disk
// ---------------------------------------------------------------------------

export interface AnalysisRun {
  runDate: string;              // ISO date string for when the analysis was run
  period: {
    start: string;
    end: string;
    label: string;              // Human-readable, e.g. "2026-02-28" or "Last 7 days"
  };
  stats: StatisticalMetrics;
  analysis: FinalAnalysis;
  metadata: {
    conversationsSampled: number;
    batchCount: number;
    modelUsed: string;
    durationMs: number;
  };
}

// ---------------------------------------------------------------------------
// Trend index entry (docs/conversion-analysis/index.json)
// ---------------------------------------------------------------------------

export interface TrendIndexEntry {
  date: string;                 // YYYY-MM-DD
  period: { start: string; end: string };
  stats: {
    freeUsers: number;
    totalConversations: number;
    errorRate: number;
    creditPressurePct: number;
    sentimentScore: number;     // Derived: (positive - negative) / total, range -1 to +1
    avgFreeUserConversations: number;
  };
  topBug: string | null;
  topFeature: string | null;
  executiveSummary: string;
  reportPath: string;           // Relative path to the report.md
  analysisPath: string;         // Relative path to the analysis.json
}
