import type { AnalysisRun, TrendIndexEntry } from './types';
import type { TrendComparison } from './store';

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

const PRIORITY_EMOJI: Record<string, string> = {
  critical: 'CRITICAL',
  high: 'HIGH',
  medium: 'MEDIUM',
  low: 'LOW',
};

const DEMAND_LABEL: Record<string, string> = {
  very_high: 'Very High',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const IMPACT_LABEL: Record<string, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

function bar(pct: number, total = 30): string {
  const filled = Math.round((pct / 100) * total);
  return '[' + '#'.repeat(filled) + '-'.repeat(total - filled) + ']';
}

function trendArrow(delta: number | null, lowerIsBetter = false): string {
  if (delta === null) return '';
  if (delta === 0) return '  (no change)';
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  const sign = delta > 0 ? '+' : '';
  return improved ? `  (+${Math.abs(delta)} improved)` : `  (${sign}${delta} worsened)`;
}

// ---------------------------------------------------------------------------
// Markdown report generator
// ---------------------------------------------------------------------------

export function generateMarkdownReport(
  run: AnalysisRun,
  trend: TrendComparison,
  dateLabel: string
): string {
  const { analysis, stats, period, metadata } = run;
  const lines: string[] = [];

  // ---- Header ----
  lines.push(`# Conversion Analysis Report`);
  lines.push(`**Period**: ${period.label}`);
  lines.push(`**Generated**: ${new Date(run.runDate).toLocaleString('en-US', { timeZone: 'UTC' })} UTC`);
  lines.push('');

  // ---- Executive Summary ----
  lines.push('## Executive Summary');
  lines.push('');
  lines.push(analysis.executiveSummary);
  lines.push('');

  // ---- Key Stats ----
  lines.push('## Key Metrics');
  lines.push('');
  lines.push('| Metric | Value | Trend |');
  lines.push('|--------|-------|-------|');
  lines.push(
    `| Free users (period) | ${stats.totalFreeUsers} | — |`
  );
  lines.push(
    `| Conversations analysed | ${stats.totalConversations} | — |`
  );
  lines.push(
    `| Error rate | ${stats.errorRate}% | ${trendArrow(trend.errorRateDelta, true)} |`
  );
  lines.push(
    `| Credit pressure (≥90% used) | ${stats.creditPressurePct}% | — |`
  );
  lines.push(
    `| Credit exceeded | ${stats.creditExceededPct}% | — |`
  );
  lines.push(
    `| Avg conversations / free user | ${stats.avgConversationsPerFreeUser} | ${trendArrow(trend.convDelta)} |`
  );
  lines.push(
    `| Avg conversations / paid user | ${stats.avgConversationsPerPaidUser} | — |`
  );
  lines.push(
    `| Engagement ratio (paid ÷ free) | ${stats.freeToPaydEngagementRatio}x | — |`
  );
  lines.push(
    `| One-time user rate (free) | ${stats.oneTimeUserRate}% | — |`
  );
  lines.push(
    `| Median response time | ${stats.medianProcessingTimeMs}ms | — |`
  );
  lines.push(
    `| P95 response time | ${stats.p95ProcessingTimeMs}ms | — |`
  );
  lines.push(
    `| Slow responses (>10s) | ${stats.slowResponsePct}% | — |`
  );
  lines.push('');

  if (trend.previous) {
    lines.push(`> Previous run: **${trend.previous.date}** — error rate ${trend.previous.stats.errorRate}%, sentiment score ${trend.previous.stats.sentimentScore.toFixed(2)}`);
    lines.push('');
  }

  // ---- Sentiment ----
  lines.push('## User Sentiment');
  lines.push('');
  const { positivePct, neutralPct, negativePct, interpretation } = analysis.overallSentiment;
  lines.push(`| Sentiment | % | Visual |`);
  lines.push('|-----------|---|--------|');
  lines.push(`| Positive | ${positivePct.toFixed(1)}% | ${bar(positivePct)} |`);
  lines.push(`| Neutral  | ${neutralPct.toFixed(1)}% | ${bar(neutralPct)} |`);
  lines.push(`| Negative | ${negativePct.toFixed(1)}% | ${bar(negativePct)} |`);
  lines.push('');
  lines.push(`**Interpretation**: ${interpretation}`);
  lines.push('');

  // ---- Top Errors (statistical) ----
  if (stats.topErrors.length > 0) {
    lines.push('## Top Errors (by frequency)');
    lines.push('');
    stats.topErrors.forEach((e, i) => {
      lines.push(`${i + 1}. **[${e.count}x]** \`${e.message}\``);
    });
    lines.push('');
  }

  // ---- Bugs ----
  lines.push('## Bugs to Fix');
  lines.push('');
  if (analysis.topBugs.length === 0) {
    lines.push('_No bugs identified in this period._');
  } else {
    analysis.topBugs.forEach((bug, i) => {
      lines.push(`### ${i + 1}. ${bug.title}`);
      lines.push('');
      lines.push(`**Priority**: ${PRIORITY_EMOJI[bug.priority]} | **Frequency**: ${bug.frequency}`);
      lines.push('');
      lines.push(`**Impact**: ${bug.userImpact}`);
      lines.push('');
      lines.push(`**Recommendation**: ${bug.recommendation}`);
      if (bug.exampleQuotes.length > 0) {
        lines.push('');
        lines.push('**User quotes**:');
        bug.exampleQuotes.forEach((q) => lines.push(`> "${q}"`));
      }
      lines.push('');
    });
  }

  // ---- Feature Requests ----
  lines.push('## Feature Requests');
  lines.push('');
  if (analysis.topFeatureRequests.length === 0) {
    lines.push('_No feature requests identified in this period._');
  } else {
    analysis.topFeatureRequests.forEach((feat, i) => {
      lines.push(`### ${i + 1}. ${feat.title}`);
      lines.push('');
      lines.push(
        `**Demand**: ${DEMAND_LABEL[feat.demand]} | **Conversion impact**: ${IMPACT_LABEL[feat.conversionImpact]} | **Segment**: ${feat.userSegment}`
      );
      lines.push('');
      lines.push(`**Recommendation**: ${feat.recommendation}`);
      if (feat.exampleQuotes.length > 0) {
        lines.push('');
        lines.push('**User quotes**:');
        feat.exampleQuotes.forEach((q) => lines.push(`> "${q}"`));
      }
      lines.push('');
    });
  }

  // ---- Conversion Barriers ----
  lines.push('## Conversion Barriers');
  lines.push('');
  if (analysis.conversionBarriers.length === 0) {
    lines.push('_No specific barriers identified._');
  } else {
    analysis.conversionBarriers.forEach((b, i) => {
      lines.push(`### ${i + 1}. ${b.barrier}`);
      lines.push('');
      lines.push(`**Impact**: ${IMPACT_LABEL[b.impact]}`);
      lines.push('');
      lines.push(`**Suggested fix**: ${b.suggestedFix}`);
      lines.push('');
    });
  }

  // ---- Action Items ----
  lines.push('## Action Items');
  lines.push('');

  const { immediate, shortTerm, longTerm } = analysis.actionItems;

  if (immediate.length > 0) {
    lines.push('### This Week (Immediate)');
    immediate.forEach((a) => lines.push(`- [ ] ${a}`));
    lines.push('');
  }

  if (shortTerm.length > 0) {
    lines.push('### Next 2–4 Weeks (Short-term)');
    shortTerm.forEach((a) => lines.push(`- [ ] ${a}`));
    lines.push('');
  }

  if (longTerm.length > 0) {
    lines.push('### 1–3 Months (Long-term)');
    longTerm.forEach((a) => lines.push(`- [ ] ${a}`));
    lines.push('');
  }

  // ---- Source Data Reference ----
  lines.push('---');
  lines.push('');
  lines.push('## Source Data Reference');
  lines.push('');
  lines.push('To investigate a specific finding, look up the conversation ID in the raw data file:');
  lines.push('');
  lines.push('```');
  lines.push(`data/conversion-analysis/${dateLabel}/conversations.json`);
  lines.push('```');
  lines.push('');
  lines.push('Each entry contains: `id`, `userId`, `prompt`, `llmResponse`, `error`, `modelUsed`, `conversationDate`');
  lines.push('');
  lines.push('The conversation IDs referenced in findings above (format: `id=<uuid>`) can be searched directly in this file.');
  lines.push('');

  // ---- Metadata ----
  lines.push('---');
  lines.push('');
  lines.push('## Analysis Metadata');
  lines.push('');
  lines.push(`| Field | Value |`);
  lines.push('|-------|-------|');
  lines.push(`| Conversations sampled | ${metadata.conversationsSampled} |`);
  lines.push(`| Batches processed | ${metadata.batchCount} |`);
  lines.push(`| AI model (synthesis) | ${metadata.modelUsed} |`);
  lines.push(`| Analysis duration | ${(metadata.durationMs / 1000).toFixed(1)}s |`);
  lines.push('');

  return lines.join('\n');
}

// ---------------------------------------------------------------------------
// Console summary printer
// ---------------------------------------------------------------------------

export function printConsoleSummary(
  run: AnalysisRun,
  trend: TrendComparison,
  savedPaths: { analysisPath: string; reportPath: string; trendIndexPath: string }
): void {
  const { analysis, stats } = run;

  console.log('\n' + '='.repeat(70));
  console.log('  CONVERSION ANALYSIS COMPLETE');
  console.log('='.repeat(70));
  console.log('');
  console.log(`Period : ${run.period.label}`);
  console.log(`Free users : ${stats.totalFreeUsers}  |  Conversations : ${stats.totalConversations}`);
  console.log('');
  console.log('SENTIMENT:');
  console.log(
    `  Positive ${analysis.overallSentiment.positivePct.toFixed(1)}%  |  Neutral ${analysis.overallSentiment.neutralPct.toFixed(1)}%  |  Negative ${analysis.overallSentiment.negativePct.toFixed(1)}%`
  );
  console.log('');
  console.log('KEY METRICS:');
  console.log(`  Error rate        : ${stats.errorRate}%${trendArrow(trend.errorRateDelta, true)}`);
  console.log(`  Credit pressure   : ${stats.creditPressurePct}% of free users at ≥90% usage`);
  console.log(`  One-time users    : ${stats.oneTimeUserRate}%`);
  console.log(`  Avg conversations : ${stats.avgConversationsPerFreeUser} (free) vs ${stats.avgConversationsPerPaidUser} (paid)`);
  console.log('');

  if (analysis.topBugs.length > 0) {
    console.log('TOP BUGS:');
    analysis.topBugs.slice(0, 5).forEach((bug, i) => {
      console.log(`  ${i + 1}. [${bug.priority.toUpperCase()}] ${bug.title}`);
    });
    console.log('');
  }

  if (analysis.topFeatureRequests.length > 0) {
    console.log('TOP FEATURE REQUESTS:');
    analysis.topFeatureRequests.slice(0, 5).forEach((feat, i) => {
      console.log(`  ${i + 1}. [${DEMAND_LABEL[feat.demand]}] ${feat.title}`);
    });
    console.log('');
  }

  if (analysis.actionItems.immediate.length > 0) {
    console.log('IMMEDIATE ACTION ITEMS:');
    analysis.actionItems.immediate.forEach((a) => console.log(`  - ${a}`));
    console.log('');
  }

  if (trend.previous) {
    console.log('TREND vs PREVIOUS RUN:');
    if (trend.errorRateDelta !== null) {
      const dir = trend.errorRateDelta < 0 ? 'improved' : 'worsened';
      console.log(`  Error rate  : ${dir} by ${Math.abs(trend.errorRateDelta)}%`);
    }
    if (trend.sentimentDelta !== null) {
      const dir = trend.sentimentDelta > 0 ? 'improved' : 'worsened';
      console.log(`  Sentiment   : ${dir} (${trend.sentimentDelta > 0 ? '+' : ''}${trend.sentimentDelta})`);
    }
    console.log('');
  }

  console.log('OUTPUT FILES:');
  console.log(`  Report     : ${savedPaths.reportPath}`);
  console.log(`  Analysis   : ${savedPaths.analysisPath}`);
  console.log(`  Trend index: ${savedPaths.trendIndexPath}`);
  console.log('');
  console.log('='.repeat(70));
}

// ---------------------------------------------------------------------------
// Trend summary table (for viewing multiple runs)
// ---------------------------------------------------------------------------

export function printTrendTable(entries: TrendIndexEntry[]): void {
  if (entries.length === 0) {
    console.log('No previous runs found.');
    return;
  }

  console.log('\nCONVERSION ANALYSIS — TREND HISTORY');
  console.log('='.repeat(85));
  console.log(
    'Date        | FreeUsers | Conversations | ErrorRate | CreditPress | SentimentScore | TopBug'
  );
  console.log('-'.repeat(85));

  entries.slice(0, 10).forEach((e) => {
    const topBug = (e.topBug ?? 'None').slice(0, 30).padEnd(30);
    const row = [
      e.date.padEnd(12),
      String(e.stats.freeUsers).padEnd(11),
      String(e.stats.totalConversations).padEnd(15),
      `${e.stats.errorRate}%`.padEnd(11),
      `${e.stats.creditPressurePct}%`.padEnd(13),
      e.stats.sentimentScore.toFixed(2).padEnd(16),
      topBug,
    ].join('| ');
    console.log(row);
  });

  console.log('='.repeat(85));
}
