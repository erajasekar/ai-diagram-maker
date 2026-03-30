export interface UserActivityMetrics {
  dau: number;
  newUsers: number;
  returningUsers: number;
  totalActiveUsers30d: number;
}

export interface DiagramActivityMetrics {
  diagramsCreated: number;
  totalConversations: number;
  avgRevisionsPerDiagram: number;  // satisfaction proxy: more retries = struggling
  highRevisionDiagrams: number;    // diagrams with >3 revisions (struggle indicator)
  totalRevisions: number;
  compilationErrorRate: number;    // % of revisions with errors (0–100)
}

export interface CreditUserSummary {
  userId: string;
  email: string;
  creditsUsedToday: number;
  isPaid: boolean;
}

export interface CreditLimitUser {
  userId: string;
  email: string;
  creditUsagePct: number;
  planName: string | null;
  creditsRemaining: number;
}

export interface CreditMetrics {
  totalCreditsUsedToday: number;
  topUsersByCredits: CreditUserSummary[];   // top 10
  usersAtCreditLimit: CreditLimitUser[];    // >= 90% used — upgrade candidates
}

export interface ConversionMetrics {
  windowDays: number;          // configurable (default 7)
  newUsersInWindow: number;
  convertedInWindow: number;
  conversionRate: number;      // percentage (0–100)
  churnCandidates: number;     // free users active 7-14d ago, silent last 7d
}

export interface DailyMetrics {
  reportDate: string;          // YYYY-MM-DD
  generatedAt: string;         // ISO timestamp
  period: {
    start: string;
    end: string;
  };
  userActivity: UserActivityMetrics;
  diagramActivity: DiagramActivityMetrics;
  creditMetrics: CreditMetrics;
  conversion: ConversionMetrics;
}
