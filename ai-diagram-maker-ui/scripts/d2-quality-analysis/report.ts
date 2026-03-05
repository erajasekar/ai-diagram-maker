import type { AnalysisRun, TrendIndexEntry } from './types';
import type { TrendComparison } from './store';

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

const SEVERITY_LABEL: Record<string, string> = {
  critical: 'CRITICAL',
  major: 'MAJOR',
  minor: 'MINOR',
  // Legacy values for backward compat with stored analysis data
  high: 'HIGH',
  medium: 'MEDIUM',
  low: 'LOW',
};

function scoreBar(score: number, max = 10): string {
  const filled = Math.round((score / max) * 20);
  return '[' + '#'.repeat(filled) + '-'.repeat(20 - filled) + ']';
}

function pctBar(pct: number, total = 25): string {
  const filled = Math.round((pct / 100) * total);
  return '[' + '#'.repeat(filled) + '-'.repeat(total - filled) + ']';
}

function trendArrow(delta: number | null, lowerIsBetter = false): string {
  if (delta === null) return '—';
  if (delta === 0) return 'no change';
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  const sign = delta > 0 ? '+' : '';
  return improved ? `+${Math.abs(delta)} (improved)` : `${sign}${delta} (worsened)`;
}

function scoreLabel(score: number): string {
  if (score >= 9) return 'Excellent';
  if (score >= 7) return 'Good';
  if (score >= 5) return 'Fair';
  return 'Poor';
}

// ---------------------------------------------------------------------------
// Markdown report generator
// ---------------------------------------------------------------------------

export function generateMarkdownReport(
  run: AnalysisRun,
  trend: TrendComparison,
  dateLabel: string
): string {
  const { report, stats, period, metadata, evaluations } = run;
  const lines: string[] = [];

  // ---- Header ----
  lines.push('# D2 Quality Analysis Report');
  lines.push(`**Period**: ${period.label}`);
  lines.push(`**Generated**: ${new Date(run.runDate).toLocaleString('en-US', { timeZone: 'UTC' })} UTC`);
  lines.push('');

  // ---- Executive Summary ----
  lines.push('## Executive Summary');
  lines.push('');
  lines.push(report.executiveSummary);
  lines.push('');

  // ---- Quality Score ----
  lines.push('## Overall Quality Score');
  lines.push('');
  lines.push(
    `**${report.averageQualityScore.toFixed(1)} / 10** — ${scoreLabel(report.averageQualityScore)}  ${scoreBar(report.averageQualityScore)}`
  );
  lines.push('');
  lines.push('| Grade | Range | % of Diagrams | Visual |');
  lines.push('|-------|-------|---------------|--------|');
  lines.push(`| Excellent | 9–10 | ${report.qualityDistribution.excellent.toFixed(1)}% | ${pctBar(report.qualityDistribution.excellent)} |`);
  lines.push(`| Good      | 7–8  | ${report.qualityDistribution.good.toFixed(1)}% | ${pctBar(report.qualityDistribution.good)} |`);
  lines.push(`| Fair      | 5–6  | ${report.qualityDistribution.fair.toFixed(1)}% | ${pctBar(report.qualityDistribution.fair)} |`);
  lines.push(`| Poor      | 1–4  | ${report.qualityDistribution.poor.toFixed(1)}% | ${pctBar(report.qualityDistribution.poor)} |`);
  lines.push('');

  // ---- Key Stats ----
  lines.push('## Key Metrics');
  lines.push('');
  lines.push('| Metric | Value | Trend |');
  lines.push('|--------|-------|-------|');
  lines.push(`| Diagrams analysed | ${stats.totalThreads} | — |`);
  lines.push(`| Unique users | ${stats.totalUniqueUsers} | — |`);
  lines.push(`| Threads evaluated (LLM) | ${metadata.threadsEvaluated} | — |`);
  lines.push(`| Average quality score | ${report.averageQualityScore.toFixed(1)}/10 | ${trendArrow(trend.qualityScoreDelta)} |`);
  lines.push(`| Compilation error rate | ${stats.compilationErrorRate}% | ${trendArrow(trend.compilationErrorDelta, true)} |`);
  lines.push(`| Follow-up correction rate | ${stats.followUpRate}% | ${trendArrow(trend.followUpRateDelta, true)} |`);
  lines.push(`| Auto-fix retry rate | ${stats.autoFixRate}% | — |`);
  lines.push(`| Avg follow-ups per diagram | ${stats.avgFollowUpsPerThread} | — |`);
  lines.push(`| Multi-turn conversation rate | ${stats.multiTurnRate}% | — |`);
  lines.push(`| Avg revisions per diagram | ${stats.avgRevisionsPerThread} | — |`);
  lines.push('');

  if (trend.previous) {
    lines.push(
      `> Previous run: **${trend.previous.date}** — avg quality ${trend.previous.stats.avgQualityScore.toFixed(1)}/10, compilation errors ${trend.previous.stats.compilationErrorRate}%`
    );
    lines.push('');
  }

  // ---- Syntax & Validity Stats (from evaluations) ----
  if (evaluations.length > 0) {
    const syntaxValidCount = evaluations.filter((e) => e.syntaxValid).length;
    const typeAppropriateCount = evaluations.filter((e) => e.diagramTypeAppropriate).length;
    const correctionNeededCount = evaluations.filter((e) => e.followUpAnalysis.neededCorrection).length;
    const n = evaluations.length;

    const avgSyntactic = evaluations.reduce((s, e) => s + e.syntacticValidity, 0) / n;
    const avgSemantic = evaluations.reduce((s, e) => s + e.semanticCorrectness, 0) / n;
    const avgStyle = evaluations.reduce((s, e) => s + e.styleValidity, 0) / n;
    const avgStructure = evaluations.reduce((s, e) => s + e.structuralQuality, 0) / n;
    const avgCompleteness = evaluations.reduce((s, e) => s + e.completenessAndIntent, 0) / n;

    lines.push('## Quality Breakdown');
    lines.push('');
    lines.push('### Dimension Scores (avg across all diagrams)');
    lines.push('');
    lines.push('| Dimension | Weight | Avg Score | Visual |');
    lines.push('|-----------|--------|-----------|--------|');
    lines.push(`| Syntactic Validity | 35% | ${avgSyntactic.toFixed(1)}/10 | ${scoreBar(avgSyntactic)} |`);
    lines.push(`| Semantic Correctness | 25% | ${avgSemantic.toFixed(1)}/10 | ${scoreBar(avgSemantic)} |`);
    lines.push(`| Style Validity | 15% | ${avgStyle.toFixed(1)}/10 | ${scoreBar(avgStyle)} |`);
    lines.push(`| Structural Quality | 15% | ${avgStructure.toFixed(1)}/10 | ${scoreBar(avgStructure)} |`);
    lines.push(`| Completeness & Intent | 10% | ${avgCompleteness.toFixed(1)}/10 | ${scoreBar(avgCompleteness)} |`);
    lines.push('');
    lines.push('### Validity Counts');
    lines.push('');
    lines.push('| Check | Result |');
    lines.push('|-------|--------|');
    lines.push(`| Syntax valid (syntacticValidity ≥ 7) | ${syntaxValidCount}/${n} (${Math.round((syntaxValidCount / n) * 100)}%) |`);
    lines.push(`| Diagram type appropriate | ${typeAppropriateCount}/${n} (${Math.round((typeAppropriateCount / n) * 100)}%) |`);
    lines.push(`| Required follow-up correction | ${correctionNeededCount}/${n} (${Math.round((correctionNeededCount / n) * 100)}%) |`);
    lines.push('');
  }

  // ---- Top Issue Patterns ----
  lines.push('## Top Issue Patterns');
  lines.push('');
  if (report.topIssuePatterns.length === 0) {
    lines.push('_No recurring issues identified._');
  } else {
    report.topIssuePatterns.forEach((issue, i) => {
      lines.push(`### ${i + 1}. ${issue.pattern}`);
      lines.push('');
      lines.push(`**Severity**: ${SEVERITY_LABEL[issue.severity]} | **Frequency**: ${issue.frequency}`);
      lines.push('');
      lines.push(issue.description);
      lines.push('');
      lines.push(`**Recommendation**: ${issue.recommendation}`);
      lines.push('');
    });
  }

  // ---- Top Recommendations ----
  lines.push('## Top Recommendations');
  lines.push('');
  if (report.topRecommendations.length === 0) {
    lines.push('_No recommendations generated._');
  } else {
    report.topRecommendations.forEach((rec, i) => {
      lines.push(`${i + 1}. ${rec}`);
    });
  }
  lines.push('');

  // ---- Diagram Type Insights ----
  if (report.diagramTypeInsights.length > 0) {
    lines.push('## Diagram Type Insights');
    lines.push('');
    report.diagramTypeInsights.forEach((insight) => {
      lines.push(`### ${insight.diagramType}`);
      lines.push('');
      lines.push(insight.qualityObservation);
      lines.push('');
      lines.push(`**Suggestion**: ${insight.suggestion}`);
      lines.push('');
    });
  }

  // ---- Follow-up Patterns ----
  if (report.followUpPatterns.length > 0) {
    lines.push('## Follow-up Correction Patterns');
    lines.push('');
    lines.push('_Common reasons users needed to correct the initial D2 output:_');
    lines.push('');
    report.followUpPatterns.forEach((pattern) => {
      lines.push(`- ${pattern}`);
    });
    lines.push('');
  }

  // ---- Action Items ----
  lines.push('## Action Items');
  lines.push('');

  const { immediate, shortTerm, longTerm } = report.actionItems;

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

  // ---- Per-thread Summary Table ----
  if (evaluations.length > 0) {
    lines.push('## Per-Thread Evaluation Summary');
    lines.push('');
    lines.push('| # | Diagram ID | Title | Score | Syn | Sem | Sty | Str | Cmp | Follow-up | Issues |');
    lines.push('|---|------------|-------|-------|-----|-----|-----|-----|-----|-----------|--------|');
    evaluations.forEach((e, i) => {
      const idShort = e.diagramId ? `\`${e.diagramId.slice(0, 8)}…\`` : '—';
      const title = (e.diagramTitle ?? 'Untitled').slice(0, 30);
      lines.push(
        `| ${i + 1} | ${idShort} | ${title} | ${e.qualityScore.toFixed(1)} | ${e.syntacticValidity} | ${e.semanticCorrectness} | ${e.styleValidity} | ${e.structuralQuality} | ${e.completenessAndIntent} | ${e.followUpAnalysis.neededCorrection ? 'Yes' : 'No'} | ${e.issues.length} |`
      );
    });
    lines.push('');
    lines.push('_Columns: Syn=Syntactic Validity, Sem=Semantic Correctness, Sty=Style Validity, Str=Structural Quality, Cmp=Completeness & Intent (all 0–10)_');
    lines.push('');
  }

  // ---- Source Data Reference ----
  lines.push('---');
  lines.push('');
  lines.push('## Source Data Reference');
  lines.push('');
  lines.push('To investigate a specific finding, look up the diagram or conversation ID in the raw data file:');
  lines.push('');
  lines.push('```');
  lines.push(`data/d2-quality-analysis/${dateLabel}/diagrams.json`);
  lines.push('```');
  lines.push('');
  lines.push('Each entry contains: `diagramId`, `conversations[].id`, `conversations[].prompt`, `conversations[].llmResponse`, `conversations[].error`, `revisions[].diagramCode`, `revisions[].compilationError`');
  lines.push('');
  lines.push('Diagram IDs in the per-thread table above (format: `diagramId: <uuid>`) can be searched directly in this file.');
  lines.push('');

  // ---- Metadata ----
  lines.push('---');
  lines.push('');
  lines.push('## Analysis Metadata');
  lines.push('');
  lines.push('| Field | Value |');
  lines.push('|-------|-------|');
  lines.push(`| Diagram threads evaluated | ${metadata.threadsEvaluated} |`);
  lines.push(`| AI model | ${metadata.modelUsed} |`);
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
  const { report, stats, evaluations } = run;

  console.log('\n' + '='.repeat(70));
  console.log('  D2 QUALITY ANALYSIS COMPLETE');
  console.log('='.repeat(70));
  console.log('');
  console.log(`Period         : ${run.period.label}`);
  console.log(`Threads        : ${stats.totalThreads}  |  Evaluated: ${run.metadata.threadsEvaluated}  |  Users: ${stats.totalUniqueUsers}`);
  console.log('');
  console.log('QUALITY SCORES:');
  console.log(
    `  Average: ${report.averageQualityScore.toFixed(1)}/10 (${scoreLabel(report.averageQualityScore)})${trend.qualityScoreDelta !== null ? `  [${trendArrow(trend.qualityScoreDelta)}]` : ''}`
  );
  console.log(
    `  Excellent: ${report.qualityDistribution.excellent}%  |  Good: ${report.qualityDistribution.good}%  |  Fair: ${report.qualityDistribution.fair}%  |  Poor: ${report.qualityDistribution.poor}%`
  );
  console.log('');
  console.log('KEY METRICS:');
  console.log(`  Compilation errors  : ${stats.compilationErrorRate}%`);
  console.log(`  Follow-up rate      : ${stats.followUpRate}% (genuine user corrections)`);
  console.log(`  Auto-fix rate       : ${stats.autoFixRate}% (system retried same prompt)`);
  console.log(`  Multi-turn rate     : ${stats.multiTurnRate}%`);

  if (evaluations.length > 0) {
    const syntaxValid = evaluations.filter((e) => e.syntaxValid).length;
    console.log(`  Syntax valid        : ${syntaxValid}/${evaluations.length}`);
  }
  console.log('');

  if (report.topIssuePatterns.length > 0) {
    console.log('TOP ISSUES:');
    report.topIssuePatterns.slice(0, 5).forEach((issue, i) => {
      console.log(`  ${i + 1}. [${SEVERITY_LABEL[issue.severity]}] ${issue.pattern} — ${issue.frequency}`);
    });
    console.log('');
  }

  if (report.topRecommendations.length > 0) {
    console.log('TOP RECOMMENDATIONS:');
    report.topRecommendations.slice(0, 4).forEach((rec) => {
      console.log(`  - ${rec}`);
    });
    console.log('');
  }

  if (report.actionItems.immediate.length > 0) {
    console.log('IMMEDIATE ACTION ITEMS:');
    report.actionItems.immediate.forEach((a) => console.log(`  - ${a}`));
    console.log('');
  }

  if (trend.previous) {
    console.log('TREND vs PREVIOUS RUN:');
    if (trend.qualityScoreDelta !== null) {
      console.log(`  Quality score : ${trendArrow(trend.qualityScoreDelta)}`);
    }
    if (trend.compilationErrorDelta !== null) {
      console.log(`  Compile errors: ${trendArrow(trend.compilationErrorDelta, true)}`);
    }
    if (trend.followUpRateDelta !== null) {
      console.log(`  Follow-up rate: ${trendArrow(trend.followUpRateDelta, true)}`);
    }
    console.log('');
  }

  console.log('OUTPUT FILES:');
  console.log(`  Report      : ${savedPaths.reportPath}`);
  console.log(`  Analysis    : ${savedPaths.analysisPath}`);
  console.log(`  Trend index : ${savedPaths.trendIndexPath}`);
  console.log('');
  console.log('='.repeat(70));
}

// ---------------------------------------------------------------------------
// Trend table (--trend flag)
// ---------------------------------------------------------------------------

export function printTrendTable(entries: TrendIndexEntry[]): void {
  if (entries.length === 0) {
    console.log('No previous runs found.');
    return;
  }

  console.log('\nD2 QUALITY ANALYSIS — TREND HISTORY');
  console.log('='.repeat(90));
  console.log(
    'Date        | Threads | QualityScore | CompileErr% | FollowUpRate | TopIssue'
  );
  console.log('-'.repeat(90));

  entries.slice(0, 10).forEach((e) => {
    const topIssue = (e.topIssue ?? 'None').slice(0, 30).padEnd(30);
    const row = [
      e.date.padEnd(12),
      String(e.stats.totalThreads).padEnd(9),
      `${e.stats.avgQualityScore.toFixed(1)}/10`.padEnd(14),
      `${e.stats.compilationErrorRate}%`.padEnd(13),
      `${e.stats.followUpRate}%`.padEnd(14),
      topIssue,
    ].join('| ');
    console.log(row);
  });

  console.log('='.repeat(90));
}
