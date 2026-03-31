#!/usr/bin/env tsx

/**
 * Combined Daily Report — Main Entry Point
 *
 * Reads daily-metrics + conversion-analysis output for a given date,
 * generates a single self-contained HTML report, and saves it to:
 *   - data/reports/YYYY-MM-DD-daily.html   (local, gitignored, uploaded as GitHub Actions artifact)
 *   - Supabase DailyAnalyticsReport   (for historical trend queries)
 *
 * Usage:
 *   npm run generate:daily-report                    # yesterday (default)
 *   npm run generate:daily-report -- --date 2026-03-28
 *   npm run generate:daily-report -- --dry-run       # generate HTML only, skip Supabase
 *
 * This script must run AFTER analyze:daily-metrics and analyze:conversion.
 *
 * Prerequisites:
 *   - DATABASE_URL in your .env (for Supabase save)
 *   - data/daily-metrics/YYYY-MM-DD.json (from analyze:daily-metrics)
 *   - data/conversion-analysis/YYYY-MM-DD/results/analysis.json (from analyze:conversion)
 */

import * as dotenv from 'dotenv';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

import { generateCombinedHtml, type TrendPoint } from './html';
import type { DailyMetrics } from '../daily-metrics/types';
import type { AnalysisRun } from '../conversion-analysis/types';
import type { ChurnAnalysisRun } from '../churn-analysis/types';

const PROJECT_ROOT = join(__dirname, '..', '..');
const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function daysAgoStr(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().split('T')[0];
}

function parseArgs(argv: string[]): { date: string; dryRun: boolean } {
  const opts = { date: daysAgoStr(1), dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--date' && argv[i + 1]) opts.date = argv[++i];
    else if (argv[i] === '--dry-run') opts.dryRun = true;
  }
  return opts;
}

// ---------------------------------------------------------------------------
// Loaders
// ---------------------------------------------------------------------------

function loadMetrics(date: string): DailyMetrics | null {
  const path = join(PROJECT_ROOT, 'data', 'daily-metrics', `${date}.json`);
  if (!existsSync(path)) {
    console.warn(`  ⚠ Daily metrics not found: ${path}`);
    return null;
  }
  return JSON.parse(readFileSync(path, 'utf-8')) as DailyMetrics;
}

function loadAnalysis(date: string): AnalysisRun | null {
  const convDir = join(PROJECT_ROOT, 'data', 'conversion-analysis');

  // 1. Try exact date folder (single-day run)
  const singlePath = join(convDir, date, 'results', 'analysis.json');
  if (existsSync(singlePath)) {
    return JSON.parse(readFileSync(singlePath, 'utf-8')) as AnalysisRun;
  }

  // 2. Try range folders ending on this date (e.g. "2026-03-27_to_2026-03-29")
  if (existsSync(convDir)) {
    const match = readdirSync(convDir)
      .filter((f) => f.endsWith(`_to_${date}`))
      .sort()
      .reverse()[0]; // most recent first if multiple

    if (match) {
      const rangePath = join(convDir, match, 'results', 'analysis.json');
      if (existsSync(rangePath)) {
        return JSON.parse(readFileSync(rangePath, 'utf-8')) as AnalysisRun;
      }
    }
  }

  console.warn(`  ⚠ Conversion analysis not found for date: ${date}`);
  return null;
}

function loadChurnAnalysis(date: string): ChurnAnalysisRun | null {
  const path = join(PROJECT_ROOT, 'data', 'churn-analysis', `${date}.json`);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as ChurnAnalysisRun;
  } catch {
    console.warn(`  ⚠ Could not parse churn analysis for date: ${date}`);
    return null;
  }
}

async function loadTrendData(date: string): Promise<TrendPoint[]> {
  const endDate = new Date(`${date}T23:59:59.999Z`);
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 29); // last 30 days inclusive

  try {
    const rows = await prisma.dailyAnalyticsReport.findMany({
      where: {
        reportDate: { gte: startDate, lte: endDate },
        reportType: 'combined',
      },
      select: { reportDate: true, metricsJson: true },
      orderBy: { reportDate: 'asc' },
    });

    return rows
      .map((row) => {
        const m = row.metricsJson as Record<string, unknown> | null;
        if (!m) return null;

        const conv = m.conversion as Record<string, unknown> | undefined;
        const ua = m.userActivity as Record<string, unknown> | undefined;
        const cm = m.creditMetrics as Record<string, unknown> | undefined;

        return {
          date: row.reportDate.toISOString().split('T')[0],
          conversionRate: Number(conv?.conversionRate ?? 0),
          dau: Number(ua?.dau ?? 0),
          atCreditLimit: Array.isArray(cm?.usersAtCreditLimit)
            ? (cm.usersAtCreditLimit as unknown[]).length
            : Number(cm?.atCreditLimit ?? 0),
          churnCandidates: Number(conv?.churnCandidates ?? 0),
        } satisfies TrendPoint;
      })
      .filter((p): p is TrendPoint => p !== null);
  } catch {
    // Non-fatal: trend chart will be omitted if query fails
    return [];
  }
}

// ---------------------------------------------------------------------------
// Save to Supabase
// ---------------------------------------------------------------------------

async function saveToSupabase(
  date: string,
  metrics: DailyMetrics,
  analysis: AnalysisRun | null,
  churnRun: ChurnAnalysisRun | null,
  htmlReport: string
): Promise<void> {
  const reportDate = new Date(`${date}T00:00:00.000Z`);

  // Combine analysis + churn into a single analysisJson blob
  const analysisJson = (analysis || churnRun)
    ? { conversion: analysis ?? null, churn: churnRun ?? null }
    : undefined;

  await prisma.dailyAnalyticsReport.upsert({
    where: { reportDate_reportType: { reportDate, reportType: 'combined' } },
    create: {
      reportDate,
      reportType: 'combined',
      metricsJson: metrics as object,
      analysisJson: analysisJson as object | undefined,
      htmlReport,
    },
    update: {
      metricsJson: metrics as object,
      analysisJson: analysisJson as object | undefined,
      htmlReport,
    },
  });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  console.log('');
  console.log('Combined Daily Report');
  console.log('='.repeat(50));
  console.log(`Date  : ${opts.date}`);
  console.log(`Mode  : ${opts.dryRun ? 'dry-run (HTML only, no Supabase)' : 'full'}`);
  console.log('');

  // Load data
  console.log('Step 1/3  Loading data...');
  const metrics = loadMetrics(opts.date);
  const analysis = loadAnalysis(opts.date);
  const churnRun = loadChurnAnalysis(opts.date);
  const trendData = await loadTrendData(opts.date);

  if (!metrics) {
    console.error(
      '\nError: Daily metrics are required. Run `npm run analyze:daily-metrics` first.'
    );
    process.exit(1);
  }

  console.log(`          Metrics: loaded`);
  console.log(`          Analysis: ${analysis ? 'loaded' : 'not found (report will be partial)'}`);
  console.log(`          Churn: ${churnRun ? `loaded (${churnRun.totalUsersAnalyzed} users)` : 'not found (run analyze:churn to add)'}`);
  console.log(`          Trend: ${trendData.length} days of history`);

  // Generate HTML
  console.log('');
  console.log('Step 2/3  Generating HTML report...');
  const html = generateCombinedHtml(metrics, analysis, churnRun, trendData);

  // Save HTML locally
  const reportsDir = join(PROJECT_ROOT, 'data', 'reports');
  if (!existsSync(reportsDir)) mkdirSync(reportsDir, { recursive: true });
  const htmlPath = join(reportsDir, `${opts.date}-daily.html`);
  writeFileSync(htmlPath, html, 'utf-8');
  console.log(`          Saved → ${htmlPath}`);

  if (opts.dryRun) {
    console.log('');
    console.log('(dry-run — Supabase save skipped)');
    return;
  }

  // Save to Supabase
  console.log('');
  console.log('Step 3/3  Saving to Supabase...');
  try {
    await saveToSupabase(opts.date, metrics, analysis, churnRun, html);
    console.log('          Saved to DailyAnalyticsReport table');
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // Non-fatal: HTML is already saved locally
    if (msg.includes('does not exist') || msg.includes('relation')) {
      console.warn(
        '          ⚠ DailyAnalyticsReport table not found — run the migration first:'
      );
      console.warn('            set -a && source .env.local && set +a && npx prisma migrate deploy');
    } else {
      console.warn(`          ⚠ Supabase save failed: ${msg}`);
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log('');
  console.log(`Report ready: ${htmlPath}`);
}

main().catch((err) => {
  console.error('\nFatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
