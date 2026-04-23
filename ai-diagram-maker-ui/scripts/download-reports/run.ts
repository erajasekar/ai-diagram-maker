#!/usr/bin/env tsx

/**
 * Download Reports — pulls HTML reports from Supabase and generates a local index.
 *
 * Usage:
 *   npm run download:reports                  # download all reports
 *   npm run download:reports -- --limit 30    # last 30 reports
 *   npm run download:reports -- --open        # open index.html after download
 *
 * Prerequisites:
 *   - DATABASE_URL in your .env or .env.local
 */

import * as dotenv from 'dotenv';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

const prisma = new PrismaClient();
const PROJECT_ROOT = join(__dirname, '..', '..');
const REPORTS_DIR = join(PROJECT_ROOT, 'data', 'reports');

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function parseArgs(argv: string[]): { limit: number; open: boolean } {
  const opts = { limit: 0, open: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--limit' && argv[i + 1]) opts.limit = parseInt(argv[++i], 10);
    else if (argv[i] === '--open') opts.open = true;
  }
  return opts;
}

// ---------------------------------------------------------------------------
// Index HTML generator
// ---------------------------------------------------------------------------

function esc(s: string | null | undefined): string {
  return (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function metricVal(json: unknown, ...keys: string[]): string {
  try {
    let val: unknown = json;
    for (const k of keys) val = (val as Record<string, unknown>)[k];
    return val != null ? String(val) : '—';
  } catch {
    return '—';
  }
}

interface ReportRow {
  date: string;
  fileName: string;
  dau: string;
  newUsers: string;
  conversionRate: string;
  churnCandidates: string;
  atLimitCount: string;
  diagramsCreated: string;
}

function generateIndexHtml(rows: ReportRow[]): string {
  const tableRows = rows.map((r) => `
    <tr>
      <td><a href="${esc(r.fileName)}">${esc(r.date)}</a></td>
      <td>${esc(r.dau)}</td>
      <td>${esc(r.newUsers)}</td>
      <td>${esc(r.diagramsCreated)}</td>
      <td>${esc(r.conversionRate)}${r.conversionRate !== '—' ? '%' : ''}</td>
      <td>${esc(r.churnCandidates)}</td>
      <td>${esc(r.atLimitCount)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Analytics Reports</title>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #F3F4F6; color: #111827; padding: 32px 24px; }
h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
.meta { font-size: 13px; color: #6B7280; margin-bottom: 24px; }
.card { background: white; border: 1px solid #E5E7EB; border-radius: 10px; overflow: hidden; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th { text-align: left; padding: 10px 14px; background: #F9FAFB; color: #6B7280; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #E5E7EB; }
td { padding: 11px 14px; border-bottom: 1px solid #F3F4F6; }
tr:last-child td { border-bottom: none; }
tr:hover td { background: #F9FAFB; }
a { color: #4F46E5; text-decoration: none; font-weight: 600; }
a:hover { text-decoration: underline; }
.empty { text-align: center; padding: 40px; color: #9CA3AF; }
</style>
</head>
<body>
<h1>Analytics Reports</h1>
<p class="meta">Generated ${new Date().toLocaleString('en-US', { timeZone: 'UTC' })} UTC · ${rows.length} report${rows.length !== 1 ? 's' : ''}</p>
<div class="card">
  ${rows.length === 0
    ? '<div class="empty">No reports found. Run <code>npm run generate:daily-report</code> first.</div>'
    : `<table>
        <thead>
          <tr>
            <th>Date</th>
            <th>DAU</th>
            <th>New Users</th>
            <th>Diagrams</th>
            <th>Conversion</th>
            <th>Churn Candidates</th>
            <th>At Credit Limit</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>`
  }
</div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Existing report discovery — picks up previously downloaded *-daily.html files
// ---------------------------------------------------------------------------

function readExistingReportRows(reportsDir: string, freshDates: Set<string>): ReportRow[] {
  if (!existsSync(reportsDir)) return [];
  return readdirSync(reportsDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}-daily\.html$/.test(f))
    .map((f) => f.replace('-daily.html', ''))
    .filter((d) => !freshDates.has(d))
    .sort()
    .reverse()
    .map((d) => ({
      date: d,
      fileName: `${d}-daily.html`,
      dau: '—',
      newUsers: '—',
      conversionRate: '—',
      churnCandidates: '—',
      atLimitCount: '—',
      diagramsCreated: '—',
    }));
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  console.log('');
  console.log('Download Reports');
  console.log('='.repeat(50));
  console.log(`Limit : ${opts.limit > 0 ? opts.limit : 'all'}`);
  console.log('');
  console.log('Fetching reports from Supabase...');

  let records;
  try {
    records = await prisma.dailyAnalyticsReport.findMany({
      orderBy: { reportDate: 'desc' },
      ...(opts.limit > 0 ? { take: opts.limit } : {}),
      select: {
        reportDate: true,
        metricsJson: true,
        htmlReport: true,
      },
    });
  } finally {
    await prisma.$disconnect();
  }

  console.log(`Found ${records.length} report${records.length !== 1 ? 's' : ''}`);

  if (records.length === 0) {
    console.log('No reports in Supabase yet. Run the full pipeline first.');
    return;
  }

  if (!existsSync(REPORTS_DIR)) mkdirSync(REPORTS_DIR, { recursive: true });

  const freshRows: ReportRow[] = [];
  const freshDates = new Set<string>();

  for (const rec of records) {
    const date = rec.reportDate.toISOString().split('T')[0];
    const fileName = `${date}-daily.html`;
    const filePath = join(REPORTS_DIR, fileName);

    if (rec.htmlReport) {
      writeFileSync(filePath, rec.htmlReport, 'utf-8');
      process.stdout.write(`  ✓ ${date}\n`);
    } else {
      process.stdout.write(`  ⚠ ${date} — no HTML stored (dry-run report)\n`);
    }

    const m = rec.metricsJson as Record<string, unknown> | null;
    freshRows.push({
      date,
      fileName,
      dau: metricVal(m, 'userActivity', 'dau'),
      newUsers: metricVal(m, 'userActivity', 'newUsers'),
      conversionRate: metricVal(m, 'conversion', 'conversionRate'),
      churnCandidates: metricVal(m, 'conversion', 'churnCandidates'),
      atLimitCount: m
        ? String(((m.creditMetrics as Record<string, unknown>)?.usersAtCreditLimit as unknown[])?.length ?? '—')
        : '—',
      diagramsCreated: metricVal(m, 'diagramActivity', 'diagramsCreated'),
    });
    freshDates.add(date);
  }

  // Merge with existing downloaded reports so the index always reflects all local files
  const existingRows = readExistingReportRows(REPORTS_DIR, freshDates);
  const allRows = [...freshRows, ...existingRows].sort((a, b) => b.date.localeCompare(a.date));

  const indexPath = join(REPORTS_DIR, 'index.html');
  writeFileSync(indexPath, generateIndexHtml(allRows), 'utf-8');
  console.log('');
  console.log(`Index  → ${indexPath}`);

  if (opts.open) {
    execSync(`open "${indexPath}"`);
    console.log('Opened in browser.');
  } else {
    console.log(`Open with: open "${indexPath}"`);
  }
}

main().catch((err) => {
  console.error('\nFatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
