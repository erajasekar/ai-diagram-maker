#!/usr/bin/env tsx

/**
 * Churn Analysis — Main Entry Point
 *
 * Analyses first-session users who never returned to understand WHY they churned.
 * Looks back a configurable window (default: 7–21 days before the analysis date)
 * and finds users whose total conversation count is ≤ 3, indicating early churn.
 *
 * Usage:
 *   npm run analyze:churn                               # yesterday (default)
 *   npm run analyze:churn -- --date 2026-03-28         # specific date
 *   npm run analyze:churn -- --window 14               # look back 14 days for first sessions
 *   npm run analyze:churn -- --min-days 7              # first session must be ≥7 days before date
 *   npm run analyze:churn -- --max-sessions 3          # users with ≤3 total sessions
 *   npm run analyze:churn -- --dry-run                 # stats only, skip LLM
 */

import * as dotenv from 'dotenv';
import { join } from 'path';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

import { fetchChurnConversations, prisma } from './fetch-data';
import { runChurnAnalysis } from './ai-analysis';
import { saveChurnRun } from './store';
import type { ChurnAnalysisRun } from './types';

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

interface CliOptions {
  date: string;
  window: number;
  minDays: number;
  maxSessions: number;
  dryRun: boolean;
}

function daysAgoStr(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().split('T')[0];
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    date: daysAgoStr(1),
    window: 14,
    minDays: 7,
    maxSessions: 3,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--date' && argv[i + 1]) opts.date = argv[++i];
    else if (arg === '--window' && argv[i + 1]) opts.window = parseInt(argv[++i], 10);
    else if (arg === '--min-days' && argv[i + 1]) opts.minDays = parseInt(argv[++i], 10);
    else if (arg === '--max-sessions' && argv[i + 1]) opts.maxSessions = parseInt(argv[++i], 10);
    else if (arg === '--dry-run') opts.dryRun = true;
  }

  return opts;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const endDate = new Date(`${opts.date}T23:59:59.999Z`);

  console.log('');
  console.log('Churn Analysis');
  console.log('='.repeat(50));
  console.log(`Analysis date  : ${opts.date}`);
  console.log(`First-session window: ${opts.window} days back, ≥${opts.minDays} days before date`);
  console.log(`Max sessions   : ≤${opts.maxSessions} total conversations`);
  console.log(`Mode           : ${opts.dryRun ? 'dry-run (no LLM)' : 'full'}`);
  console.log('');

  // Step 1: Fetch
  console.log('Step 1/3  Fetching churned first-session users...');
  const startTime = Date.now();

  let fetchResult;
  try {
    fetchResult = await fetchChurnConversations(endDate, opts.window, opts.minDays, opts.maxSessions);
  } finally {
    await prisma.$disconnect();
  }

  console.log(`          ${fetchResult.totalUsersAnalyzed} churned users, ${fetchResult.conversations.length} conversations`);
  console.log(`          Period: ${fetchResult.period.start.toISOString().split('T')[0]} → ${fetchResult.period.end.toISOString().split('T')[0]}`);

  if (fetchResult.totalUsersAnalyzed === 0) {
    console.log('');
    console.log('No churned first-session users found for this period.');
    console.log('Try increasing --window or --min-days to look further back.');
    process.exit(0);
  }

  if (opts.dryRun) {
    console.log('');
    console.log('(dry-run — skipping LLM analysis)');
    console.log('');
    console.log('Sample users:');
    const seen = new Set<string>();
    for (const c of fetchResult.conversations) {
      if (seen.has(c.userId)) continue;
      seen.add(c.userId);
      console.log(`  ${c.userEmail} — ${c.totalConversations} session(s), ${c.daysSinceFirstSession}d ago, prompt: "${c.prompt.slice(0, 80)}"`);
    }
    return;
  }

  // Step 2: Analyse
  console.log('');
  console.log('Step 2/3  Running churn analysis...');

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('  ✗ ANTHROPIC_API_KEY not set.');
    process.exit(1);
  }
  console.log(`          API key loaded (${apiKey.slice(0, 14)}...${apiKey.slice(-4)})`);

  const { synthesis, modelUsed } = await runChurnAnalysis({
    conversations: fetchResult.conversations,
    totalUsersAnalyzed: fetchResult.totalUsersAnalyzed,
  });

  // Step 3: Save
  console.log('');
  console.log('Step 3/3  Saving results...');

  const windowStart = fetchResult.period.start.toISOString().split('T')[0];
  const windowEnd = fetchResult.period.end.toISOString().split('T')[0];

  const run: ChurnAnalysisRun = {
    runDate: new Date().toISOString(),
    period: {
      start: fetchResult.period.start.toISOString(),
      end: fetchResult.period.end.toISOString(),
      label: `${windowStart} to ${windowEnd}`,
    },
    totalUsersAnalyzed: fetchResult.totalUsersAnalyzed,
    synthesis,
    metadata: {
      modelUsed,
      durationMs: Date.now() - startTime,
    },
  };

  const savedPath = saveChurnRun(opts.date, run);
  console.log(`          Saved → ${savedPath}`);

  console.log('');
  console.log('CHURN ANALYSIS SUMMARY');
  console.log('='.repeat(50));
  console.log(`Users analyzed         : ${run.totalUsersAnalyzed}`);
  console.log(`Diagram success rate   : ${synthesis.diagramSuccessRate.toFixed(1)}%`);
  console.log(`Wow-moment miss rate   : ${synthesis.wowMomentRate.toFixed(1)}%`);
  console.log('');
  console.log(synthesis.executiveSummary);
  console.log('');
  if (synthesis.topExitReasons.length > 0) {
    console.log('Top exit reasons:');
    synthesis.topExitReasons.forEach((r, i) => {
      console.log(`  ${i + 1}. ${r.reason} (${r.frequency})`);
    });
  }
  console.log('');
  console.log(`Duration: ${((Date.now() - startTime) / 1000).toFixed(1)}s`);
}

main().catch((err) => {
  console.error('\nFatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
