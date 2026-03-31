import { z } from 'zod';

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

export interface ChurnConversation {
  userId: string;
  userEmail: string;
  conversationId: string;
  prompt: string;
  llmResponse: string | null;
  errorMessage: string | null;
  createdAt: Date;
  totalConversations: number;    // total conversations this user ever had
  daysSinceFirstSession: number; // days between first conversation and analysis date
  diagramTitle: string | null;
}

export interface FetchResult {
  conversations: ChurnConversation[];
  period: { start: Date; end: Date };
  totalUsersAnalyzed: number;
}

// ---------------------------------------------------------------------------
// LLM analysis — batch extraction schema (Haiku)
// ---------------------------------------------------------------------------

export const ChurnBatchSchema = z.object({
  outcomes: jsonCoerce(z.array(
    z.object({
      index: z.number().int().describe('1-based position of the conversation in this batch'),
      succeeded: z.boolean().describe('Did the diagram generation appear to succeed and match the user request?'),
      exitReason: z.enum([
        'got_what_needed',       // user got a working diagram, likely done
        'disappointed_quality',  // diagram didn't match or was low quality
        'disappointed_wrong_type', // wrong diagram type chosen
        'hit_error',             // compilation or system error blocked progress
        'confused_ux',           // user seemed confused by the interface
        'just_exploring',        // exploratory, no strong intent signal
        'credit_limit',          // hit credit wall before completing
        'unknown',
      ]).describe('Most likely reason the user did not return after this session'),
      wowMomentMissed: z.boolean().describe('Was this a clear, high-intent request where the app failed to deliver a wow moment?'),
      keySignal: z.string().nullable().describe('Key phrase from the prompt or error that reveals intent or failure mode'),
    })
  ).default([])).describe('Outcome analysis for each conversation in this batch'),
});

export type ChurnBatch = z.infer<typeof ChurnBatchSchema>;

// ---------------------------------------------------------------------------
// LLM analysis — synthesis schema (Sonnet)
// ---------------------------------------------------------------------------

export const ChurnSynthesisSchema = z.object({
  executiveSummary: z.string().describe('2–3 sentence summary of why first-time users are not returning'),

  diagramSuccessRate: z.number().min(0).max(100).describe('% of sessions where diagram generation appeared to succeed'),

  wowMomentRate: z.number().min(0).max(100).describe('% of sessions that were high-intent requests where the app could have delivered a wow moment'),

  topExitReasons: jsonCoerce(z.array(
    z.object({
      reason: z.string().describe('Short label for this exit reason'),
      frequency: z.string().describe('How common, e.g. "~40% of users"'),
      description: z.string().describe('What this looks like — typical prompt/outcome pattern'),
      recommendation: z.string().describe('Specific product change to reduce this exit reason'),
    })
  ).max(5).default([])).describe('Top reasons users do not return after their first session, ordered by frequency'),

  failurePatterns: jsonCoerce(z.array(z.string()).max(5).default([])).describe('Recurring failure patterns in first sessions'),

  actionItems: jsonCoerce(z.array(
    z.object({
      action: z.string().describe('Specific, actionable improvement'),
      impact: z.enum(['high', 'medium', 'low']).describe('Expected impact on first-session retention'),
    })
  ).max(5).default([])).describe('Top actions to reduce first-session churn, ordered by impact'),
});

export type ChurnSynthesis = z.infer<typeof ChurnSynthesisSchema>;

// ---------------------------------------------------------------------------
// Complete run output stored to disk
// ---------------------------------------------------------------------------

export interface ChurnAnalysisRun {
  runDate: string;
  period: {
    start: string;
    end: string;
    label: string;
  };
  totalUsersAnalyzed: number;
  synthesis: ChurnSynthesis;
  metadata: {
    modelUsed: string;
    durationMs: number;
  };
}
