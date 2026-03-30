#!/usr/bin/env tsx

/**
 * Daily Metrics — Main Entry Point
 *
 * Collects pure SQL metrics: user activity (DAU, new vs returning),
 * diagram creation, credit usage, and conversion rate.
 *
 * Usage:
 *   npm run analyze:daily-metrics                    # yesterday (default)
 *   npm run analyze:daily-metrics -- --date 2026-03-28
 *   npm run analyze:daily-metrics -- --window 14    # 14-day conversion window
 *   npm run analyze:daily-metrics -- --dry-run      # print results, skip saving
 *
 * Prerequisites:
 *   - DATABASE_URL (or SUPABASE_DIRECT_URL) in your .env
 */

import * as dotenv from 'dotenv';
import { join } from 'path';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

import { fetchDailyMetrics, prisma } from './fetch-data';
import { saveDailyMetrics } from './store';

// ---------------------------------------------------------------------------
// CLI parsing
// ---------------------------------------------------------------------------

interface CliOptions {
  date: string;
  days: number;    // number of days to cover ending on --date (default: 1)
  window: number;  // conversion rate window in days (default: 7)
  dryRun: boolean;
}

function daysAgoStr(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().split('T')[0];
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = { date: daysAgoStr(1), days: 1, window: 7, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--date' && argv[i + 1]) opts.date = argv[++i];
    else if (argv[i] === '--days' && argv[i + 1]) opts.days = parseInt(argv[++i], 10);
    else if (argv[i] === '--window' && argv[i + 1]) opts.window = parseInt(argv[++i], 10);
    else if (argv[i] === '--dry-run') opts.dryRun = true;
  }
  return opts;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  console.log('');
  console.log('Daily Metrics');
  console.log('='.repeat(50));
  console.log(`End date : ${opts.date}`);
  console.log(`Period   : ${opts.days} day${opts.days > 1 ? 's' : ''}`);
  console.log(`Window   : ${opts.window}-day conversion window`);
  console.log(`Mode     : ${opts.dryRun ? 'dry-run' : 'full'}`);
  console.log('');
  console.log('Fetching metrics from database...');

  const startTime = Date.now();

  let metrics;
  try {
    metrics = await fetchDailyMetrics(opts.date, opts.window, opts.days);
  } finally {
    await prisma.$disconnect();
  }

  const { userActivity, diagramActivity, creditMetrics, conversion } = metrics;

  // ---- Print summary ----
  console.log('');
  console.log('USER ACTIVITY');
  console.log(`  DAU              : ${userActivity.dau}`);
  console.log(`  New users        : ${userActivity.newUsers}`);
  console.log(`  Returning users  : ${userActivity.returningUsers}`);
  console.log(`  Active 30d       : ${userActivity.totalActiveUsers30d}`);
  console.log('');
  console.log('DIAGRAM ACTIVITY');
  console.log(`  Diagrams created : ${diagramActivity.diagramsCreated}`);
  console.log(`  Conversations    : ${diagramActivity.totalConversations}`);
  console.log(`  Avg revisions    : ${diagramActivity.avgRevisionsPerDiagram}`);
  console.log(`  High-retry (>3)  : ${diagramActivity.highRevisionDiagrams} diagrams`);
  console.log(`  Compile errors   : ${diagramActivity.compilationErrorRate}%`);
  console.log('');
  console.log('CREDITS');
  console.log(`  Total used today : ${creditMetrics.totalCreditsUsedToday.toFixed(2)}`);
  console.log(`  At-limit users   : ${creditMetrics.usersAtCreditLimit.length} (upgrade candidates)`);
  if (creditMetrics.topUsersByCredits.length > 0) {
    console.log(`  Top users today  :`);
    creditMetrics.topUsersByCredits.slice(0, 3).forEach((u) => {
      console.log(`    ${u.email} — ${u.creditsUsedToday} credits (${u.isPaid ? 'paid' : 'free'})`);
    });
  }
  console.log('');
  console.log('CONVERSION');
  console.log(`  Window           : last ${conversion.windowDays} days`);
  console.log(`  New users        : ${conversion.newUsersInWindow}`);
  console.log(`  Converted (paid) : ${conversion.convertedInWindow}`);
  console.log(`  Conversion rate  : ${conversion.conversionRate}%`);
  console.log(`  Churn candidates : ${conversion.churnCandidates}`);
  console.log('');
  console.log(`Completed in ${((Date.now() - startTime) / 1000).toFixed(1)}s`);

  if (opts.dryRun) {
    console.log('(dry-run — not saved)');
    return;
  }

  // ---- Save ----
  const saved = saveDailyMetrics(metrics);
  console.log(`Saved → ${saved.jsonPath}`);
}

main().catch((err) => {
  console.error('\nFatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
