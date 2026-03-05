#!/usr/bin/env tsx

/**
 * Conversion Analysis — Main Entry Point
 *
 * Mines free user prompt and LLM response data to identify sentiment,
 * pain points, bugs, and feature requests that affect paid conversion.
 *
 * Usage:
 *   npm run analyze:conversion                                           # analyse yesterday (default)
 *   npm run analyze:conversion -- --date 2026-02-28                     # analyse a specific date
 *   npm run analyze:conversion -- --days 7                              # analyse the last 7 days
 *   npm run analyze:conversion -- --from 2026-02-01 --to 2026-02-28    # analyse a specific date range
 *   npm run analyze:conversion -- --from 2026-02-01                    # from date to yesterday
 *   npm run analyze:conversion -- --sample 150                          # limit sample to 150 conversations
 *   npm run analyze:conversion -- --trend                               # print trend history and exit
 *   npm run analyze:conversion -- --dry-run                             # fetch + stats only, skip LLM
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

import { fetchConversations, computeStatistics, sampleConversations, prisma } from './fetch-data';
import { runAnalysis } from './ai-analysis';
import { saveAnalysisRun, loadTrendIndex, computeTrendComparison } from './store';
import { generateMarkdownReport, printConsoleSummary, printTrendTable } from './report';
import type { AnalysisRun, FetchResult } from './types';

// ---------------------------------------------------------------------------
// CLI argument parsing
// ---------------------------------------------------------------------------

interface CliOptions {
  date: string | null;        // YYYY-MM-DD — analyse a single specific day
  from: string | null;        // YYYY-MM-DD — start of explicit date range
  to: string | null;          // YYYY-MM-DD — end of explicit date range (defaults to yesterday)
  days: number;               // number of days to look back (default: 1 = yesterday)
  sample: number;             // max conversations to sample for LLM (default: 200)
  dryRun: boolean;            // skip LLM, just show stats
  trendOnly: boolean;         // print trend table and exit
  batchSize: number;          // conversations per LLM batch (default: 20)
  maxBatches: number;         // max LLM batches (default: 10)
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    date: null,
    from: null,
    to: null,
    days: 1,
    sample: 200,
    dryRun: false,
    trendOnly: false,
    batchSize: 20,
    maxBatches: 10,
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
    } else if (arg === '--batch-size' && argv[i + 1]) {
      opts.batchSize = parseInt(argv[++i], 10);
    } else if (arg === '--max-batches' && argv[i + 1]) {
      opts.maxBatches = parseInt(argv[++i], 10);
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

/**
 * Returns start of day (00:00:00 UTC) for a YYYY-MM-DD string.
 */
function startOfDay(dateStr: string): Date {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  if (isNaN(d.getTime())) {
    throw new Error(`Invalid date: "${dateStr}". Use YYYY-MM-DD format.`);
  }
  return d;
}

/**
 * Returns end of day (23:59:59 UTC) for a YYYY-MM-DD string.
 */
function endOfDay(dateStr: string): Date {
  const d = new Date(`${dateStr}T23:59:59.999Z`);
  return d;
}

/**
 * Returns a YYYY-MM-DD string for a given number of days ago (0 = today).
 */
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
  // --date: single specific day
  if (opts.date) {
    return {
      startDate: startOfDay(opts.date),
      endDate: endOfDay(opts.date),
      label: opts.date,
      dateLabel: opts.date,
    };
  }

  // --from / --to: explicit date range
  if (opts.from) {
    const endStr = opts.to ?? daysAgoStr(1);
    const startDate = startOfDay(opts.from);
    const endDate = endOfDay(endStr);
    if (endDate < startDate) {
      throw new Error(`--to date (${endStr}) must be on or after --from date (${opts.from}).`);
    }
    const dayCount = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return {
      startDate,
      endDate,
      label: `${opts.from} to ${endStr} (${dayCount} days)`,
      dateLabel: `${opts.from}_to_${endStr}`,
    };
  }

  // --days N: last N days ending yesterday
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

  // --trend: print history and exit
  if (opts.trendOnly) {
    const entries = loadTrendIndex();
    printTrendTable(entries);
    return;
  }

  const range = resolveDateRange(opts);

  console.log('');
  console.log('Conversion Analysis');
  console.log('='.repeat(50));
  console.log(`Period  : ${range.label}`);
  console.log(`Sample  : up to ${opts.sample} conversations`);
  console.log(`Mode    : ${opts.dryRun ? 'dry-run (stats only, no LLM)' : 'full (LLM analysis enabled)'}`);
  console.log('');

  // ---- Step 1: Fetch data ----
  console.log('Step 1/4  Fetching conversations from database...');
  const startTime = Date.now();

  let fetchResult: FetchResult;
  try {
    fetchResult = await fetchConversations(range.startDate, range.endDate);
  } finally {
    await prisma.$disconnect();
  }

  const totalConversations = fetchResult.conversations.filter((c) => !c.isPaidUser).length;
  console.log(
    `          ${totalConversations} free-user conversations from ${fetchResult.totalFreeUsers} users`
  );
  console.log(
    `          (${fetchResult.totalPaidUsers} paid users also active in this period)`
  );

  if (totalConversations === 0) {
    console.log('');
    console.log('No free-user conversations found for the specified period.');
    console.log('Try a different date range or check that your DATABASE_URL is correct.');
    process.exit(0);
  }

  // ---- Step 2: Statistical analysis ----
  console.log('');
  console.log('Step 2/4  Computing statistics...');
  const stats = computeStatistics(fetchResult);
  console.log(`          Error rate: ${stats.errorRate}%  |  Credit pressure: ${stats.creditPressurePct}%  |  One-time users: ${stats.oneTimeUserRate}%`);

  // ---- Step 3: LLM analysis ----
  let analysis;
  let batchCount = 0;
  let conversationsSampled = 0;
  const modelUsed = 'claude-sonnet-4-5';

  if (opts.dryRun) {
    console.log('');
    console.log('Step 3/4  Skipping LLM analysis (--dry-run mode)');
    analysis = null;
  } else {
    console.log('');
    console.log('Step 3/4  Running LLM analysis...');

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.error('  ✗ ANTHROPIC_API_KEY is not set. Check your .env or .env.local file.');
      process.exit(1);
    }
    console.log(`          API key loaded (${apiKey.slice(0, 14)}...${apiKey.slice(-4)})`);

    const sampled = sampleConversations(fetchResult.conversations, opts.sample);
    console.log(`          Sampled ${sampled.length} of ${totalConversations} free-user conversations`);

    const result = await runAnalysis({
      conversations: sampled,
      stats,
      batchSize: opts.batchSize,
      maxBatches: opts.maxBatches,
    });

    analysis = result.analysis;
    batchCount = result.batchCount;
    conversationsSampled = result.conversationsSampled;
  }

  if (!analysis) {
    // Dry-run: just print stats and exit
    console.log('');
    console.log('STATISTICS SUMMARY');
    console.log('='.repeat(50));
    console.log(`Free users         : ${stats.totalFreeUsers}`);
    console.log(`Total conversations: ${stats.totalConversations}`);
    console.log(`Error rate         : ${stats.errorRate}%`);
    console.log(`Credit pressure    : ${stats.creditPressurePct}%`);
    console.log(`One-time users     : ${stats.oneTimeUserRate}%`);
    console.log(`Avg conversations  : ${stats.avgConversationsPerFreeUser} (free) / ${stats.avgConversationsPerPaidUser} (paid)`);
    if (stats.topErrors.length > 0) {
      console.log(`\nTop errors:`);
      stats.topErrors.forEach((e) => console.log(`  [${e.count}x] ${e.message}`));
    }
    console.log('');
    console.log('Run without --dry-run to get the full LLM analysis.');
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
    analysis,
    metadata: {
      conversationsSampled,
      batchCount,
      modelUsed,
      durationMs: Date.now() - startTime,
    },
  };

  // Load trend index and compute comparison before saving
  const existingEntries = loadTrendIndex();
  const tempEntry = {
    date: range.dateLabel,
    period: { start: run.period.start, end: run.period.end },
    stats: {
      freeUsers: stats.totalFreeUsers,
      totalConversations: stats.totalConversations,
      errorRate: stats.errorRate,
      creditPressurePct: stats.creditPressurePct,
      sentimentScore: (analysis.overallSentiment.positivePct - analysis.overallSentiment.negativePct) / 100,
      avgFreeUserConversations: stats.avgConversationsPerFreeUser,
    },
    topBug: analysis.topBugs[0]?.title ?? null,
    topFeature: analysis.topFeatureRequests[0]?.title ?? null,
    executiveSummary: analysis.executiveSummary,
    reportPath: `data/conversion-analysis/${range.dateLabel}/results/report.md`,
    analysisPath: `data/conversion-analysis/${range.dateLabel}/results/analysis.json`,
  };
  const trend = computeTrendComparison(tempEntry, existingEntries);

  const reportMarkdown = generateMarkdownReport(run, trend, range.dateLabel);

  // Save raw conversations JSON for potential re-analysis and debugging (gitignored)
  const rawConversationsJson = JSON.stringify(
    fetchResult.conversations.map((c) => ({
      id: c.conversationId,
      userId: c.userId,
      role: c.userRole,
      goal: c.userGoal,
      creditUsagePct: Math.round(c.creditUsagePct),
      prompt: c.prompt,
      llmResponse: c.llmResponse,
      error: c.errorMessage,
      modelUsed: c.modelUsed,
      conversationDate: c.conversationDate,
    })),
    null,
    2
  );

  const savedPaths = saveAnalysisRun({
    dateLabel: range.dateLabel,
    run,
    reportMarkdown,
    rawConversationsJson,
  });

  // ---- Print summary ----
  printConsoleSummary(run, trend, savedPaths);
}

main().catch((err) => {
  console.error('\nFatal error:', err instanceof Error ? err.message : String(err));
  if (err instanceof Error && err.stack) {
    console.error(err.stack);
  }
  process.exit(1);
});
