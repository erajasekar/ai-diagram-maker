#!/usr/bin/env tsx

/**
 * D2 Quality Analysis — Main Entry Point
 *
 * Fetches diagram threads (user prompt + AI-generated D2 code + follow-up messages)
 * and uses an AI judge to rate D2 code quality and produce actionable recommendations.
 *
 * D2 code is NEVER truncated — each thread is evaluated with its full diagramCode.
 *
 * Usage:
 *   npm run analyze:d2-quality                                           # yesterday (default)
 *   npm run analyze:d2-quality -- --date 2026-03-01                     # specific date
 *   npm run analyze:d2-quality -- --days 7                              # last 7 days
 *   npm run analyze:d2-quality -- --from 2026-02-01 --to 2026-02-28    # date range
 *   npm run analyze:d2-quality -- --from 2026-02-01                    # from date to yesterday
 *   npm run analyze:d2-quality -- --sample 50                          # limit to 50 threads
 *   npm run analyze:d2-quality -- --concurrency 5                      # parallel evaluations
 *   npm run analyze:d2-quality -- --trend                              # print trend history
 *   npm run analyze:d2-quality -- --dry-run                            # stats only, skip LLM
 *
 * Prerequisites:
 *   - DATABASE_URL (or SUPABASE_DIRECT_URL) in your .env
 *   - ANTHROPIC_API_KEY in your .env
 */

import * as dotenv from 'dotenv';
import { join } from 'path';

// Load .env from project root before anything else
dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

import { fetchDiagramThreads, computeStatistics, sampleThreads, prisma } from './fetch-data';
import { runJudge } from './ai-judge';
import { saveAnalysisRun, loadTrendIndex, computeTrendComparison } from './store';
import { generateMarkdownReport, printConsoleSummary, printTrendTable } from './report';
import type { AnalysisRun, FetchResult } from './types';

// ---------------------------------------------------------------------------
// CLI argument parsing
// ---------------------------------------------------------------------------

interface CliOptions {
  date: string | null;
  from: string | null;
  to: string | null;
  days: number;
  sample: number;
  concurrency: number;
  dryRun: boolean;
  trendOnly: boolean;
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    date: null,
    from: null,
    to: null,
    days: 1,
    sample: 30,
    concurrency: 3,
    dryRun: false,
    trendOnly: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--date' && argv[i + 1]) {
      opts.date = argv[++i];
    } else if (arg === '--from' && argv[i + 1]) {
      opts.from = argv[++i];
    } else if (arg === '--to' && argv[i + 1]) {
      opts.to = argv[++i];
    } else if (arg === '--days' && argv[i + 1]) {
      opts.days = parseInt(argv[++i], 10);
    } else if (arg === '--sample' && argv[i + 1]) {
      opts.sample = parseInt(argv[++i], 10);
    } else if (arg === '--concurrency' && argv[i + 1]) {
      opts.concurrency = parseInt(argv[++i], 10);
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--trend') {
      opts.trendOnly = true;
    }
  }

  return opts;
}

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

function startOfDay(dateStr: string): Date {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  if (isNaN(d.getTime())) {
    throw new Error(`Invalid date: "${dateStr}". Use YYYY-MM-DD format.`);
  }
  return d;
}

function endOfDay(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999Z`);
}

function daysAgoStr(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().split('T')[0];
}

interface DateRange {
  startDate: Date;
  endDate: Date;
  label: string;
  dateLabel: string;
}

function resolveDateRange(opts: CliOptions): DateRange {
  if (opts.date) {
    return {
      startDate: startOfDay(opts.date),
      endDate: endOfDay(opts.date),
      label: opts.date,
      dateLabel: opts.date,
    };
  }

  if (opts.from) {
    const endStr = opts.to ?? daysAgoStr(1);
    const startDate = startOfDay(opts.from);
    const endDate = endOfDay(endStr);
    if (endDate < startDate) {
      throw new Error(`--to date (${endStr}) must be on or after --from date (${opts.from}).`);
    }
    const dayCount =
      Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return {
      startDate,
      endDate,
      label: `${opts.from} to ${endStr} (${dayCount} days)`,
      dateLabel: `${opts.from}_to_${endStr}`,
    };
  }

  if (opts.days === 1) {
    const yesterday = daysAgoStr(1);
    return {
      startDate: startOfDay(yesterday),
      endDate: endOfDay(yesterday),
      label: yesterday,
      dateLabel: yesterday,
    };
  }

  const endStr = daysAgoStr(1);
  const startStr = daysAgoStr(opts.days);
  return {
    startDate: startOfDay(startStr),
    endDate: endOfDay(endStr),
    label: `${startStr} to ${endStr} (${opts.days} days)`,
    dateLabel: `${startStr}_to_${endStr}`,
  };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.trendOnly) {
    const entries = loadTrendIndex();
    printTrendTable(entries);
    return;
  }

  const range = resolveDateRange(opts);

  console.log('');
  console.log('D2 Quality Analysis');
  console.log('='.repeat(50));
  console.log(`Period      : ${range.label}`);
  console.log(`Sample      : up to ${opts.sample} diagram threads`);
  console.log(`Concurrency : ${opts.concurrency} threads evaluated in parallel`);
  console.log(`Mode        : ${opts.dryRun ? 'dry-run (stats only, no LLM)' : 'full (AI judge enabled)'}`);
  console.log('');

  // ---- Step 1: Fetch diagram threads ----
  console.log('Step 1/4  Fetching diagram threads from database...');
  const startTime = Date.now();

  let fetchResult: FetchResult;
  try {
    fetchResult = await fetchDiagramThreads(range.startDate, range.endDate);
  } finally {
    await prisma.$disconnect();
  }

  console.log(
    `          ${fetchResult.totalThreads} diagram threads from ${fetchResult.totalUniqueUsers} users`
  );

  if (fetchResult.totalThreads === 0) {
    console.log('');
    console.log('No diagram threads found for the specified period.');
    console.log('Note: Only conversations with an associated diagramId are included.');
    console.log('Try a different date range or check your DATABASE_URL.');
    process.exit(0);
  }

  // ---- Step 2: Statistical analysis ----
  console.log('');
  console.log('Step 2/4  Computing statistics...');
  const stats = computeStatistics(fetchResult);
  console.log(
    `          Compilation errors: ${stats.compilationErrorRate}%  |  Follow-up rate: ${stats.followUpRate}%  |  Auto-fix rate: ${stats.autoFixRate}%  |  Multi-turn: ${stats.multiTurnRate}%`
  );

  // ---- Step 3: AI judge ----
  let evaluations;
  let aggregateReport;
  let threadsEvaluated = 0;
  const modelUsed = 'claude-sonnet-4-5';

  if (opts.dryRun) {
    console.log('');
    console.log('Step 3/4  Skipping AI judge (--dry-run mode)');
    evaluations = null;
    aggregateReport = null;
  } else {
    console.log('');
    console.log('Step 3/4  Running AI quality judge...');

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.error('  ✗ ANTHROPIC_API_KEY is not set. Check your .env or .env.local file.');
      process.exit(1);
    }
    console.log(`          API key loaded (${apiKey.slice(0, 14)}...${apiKey.slice(-4)})`);

    const sampled = sampleThreads(fetchResult.threads, opts.sample);
    console.log(
      `          Sampled ${sampled.length} of ${fetchResult.totalThreads} threads (full D2 code included, no truncation)`
    );

    const judgeResult = await runJudge({
      threads: sampled,
      stats,
      concurrency: opts.concurrency,
    });

    evaluations = judgeResult.evaluations;
    aggregateReport = judgeResult.report;
    threadsEvaluated = judgeResult.threadsEvaluated;
  }

  if (!evaluations || !aggregateReport) {
    // Dry-run: print stats and exit
    console.log('');
    console.log('STATISTICS SUMMARY');
    console.log('='.repeat(50));
    console.log(`Total threads       : ${stats.totalThreads}`);
    console.log(`Unique users        : ${stats.totalUniqueUsers}`);
    console.log(`Compilation errors  : ${stats.compilationErrorRate}%`);
    console.log(`Follow-up rate      : ${stats.followUpRate}%`);
    console.log(`Auto-fix rate       : ${stats.autoFixRate}%`);
    console.log(`Avg follow-ups      : ${stats.avgFollowUpsPerThread}`);
    console.log(`Multi-turn rate     : ${stats.multiTurnRate}%`);
    console.log(`Avg revisions       : ${stats.avgRevisionsPerThread}`);
    if (Object.keys(stats.conversationTypeCounts).length > 0) {
      console.log(
        `Conversation types  : ${Object.entries(stats.conversationTypeCounts)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')}`
      );
    }
    console.log('');
    console.log('Run without --dry-run to get the full AI quality analysis.');
    return;
  }

  // ---- Step 4: Save results ----
  console.log('');
  console.log('Step 4/4  Saving results...');

  const run: AnalysisRun = {
    runDate: new Date().toISOString(),
    period: {
      start: range.startDate.toISOString(),
      end: range.endDate.toISOString(),
      label: range.label,
    },
    stats,
    evaluations,
    report: aggregateReport,
    metadata: {
      threadsEvaluated,
      modelUsed,
      durationMs: Date.now() - startTime,
    },
  };

  const existingEntries = loadTrendIndex();
  const tempEntry = {
    date: range.dateLabel,
    period: { start: run.period.start, end: run.period.end },
    stats: {
      totalThreads: stats.totalThreads,
      compilationErrorRate: stats.compilationErrorRate,
      followUpRate: stats.followUpRate,
      avgQualityScore: aggregateReport.averageQualityScore,
    },
    topIssue: aggregateReport.topIssuePatterns[0]?.pattern ?? null,
    topRecommendation: aggregateReport.topRecommendations[0] ?? null,
    executiveSummary: aggregateReport.executiveSummary,
    reportPath: `data/d2-quality-analysis/${range.dateLabel}/results/report.md`,
    analysisPath: `data/d2-quality-analysis/${range.dateLabel}/results/analysis.json`,
  };
  const trend = computeTrendComparison(tempEntry, existingEntries);

  const reportMarkdown = generateMarkdownReport(run, trend, range.dateLabel);

  // Save raw diagram threads (gitignored — may contain user code)
  const rawDiagramsJson = JSON.stringify(
    fetchResult.threads.map((t) => ({
      diagramId: t.diagramId,
      userId: t.userId,
      title: t.diagramTitle,
      followUpCount: t.followUpCount,
      autoFixCount: t.autoFixCount,
      hasCompilationError: t.hasCompilationError,
      conversations: t.conversations.map((c) => ({
        id: c.conversationId,
        turnIndex: c.turnIndex,
        type: c.conversationType,
        isAutoFix: c.isAutoFix,
        prompt: c.prompt,
        llmResponse: c.llmResponse,
        error: c.errorMessage,
        createdAt: c.createdAt,
      })),
      revisions: t.revisions.map((r) => ({
        id: r.revisionId,
        version: r.version,
        diagramCode: r.diagramCode,
        compilationError: r.compilationError,
        createdAt: r.createdAt,
      })),
    })),
    null,
    2
  );

  const savedPaths = saveAnalysisRun({
    dateLabel: range.dateLabel,
    run,
    reportMarkdown,
    rawDiagramsJson,
  });

  printConsoleSummary(run, trend, savedPaths);
}

main().catch((err) => {
  console.error('\nFatal error:', err instanceof Error ? err.message : String(err));
  if (err instanceof Error && err.stack) {
    console.error(err.stack);
  }
  process.exit(1);
});
