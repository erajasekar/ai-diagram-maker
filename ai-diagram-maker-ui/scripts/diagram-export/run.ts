#!/usr/bin/env tsx

/**
 * Diagram Export — generates per-day HTML reports of user prompts, LLM responses,
 * D2 code revisions, and DiagramPlans for a given date range.
 *
 * Output: data/diagram-exports/YYYY-MM-DD.html + index.html
 *
 * Usage:
 *   npm run db:export-diagrams                              # yesterday (default)
 *   npm run db:export-diagrams -- --date 2026-04-15        # single day
 *   npm run db:export-diagrams -- --from 2026-04-01 --to 2026-04-15   # date range
 *   npm run db:export-diagrams -- --date 2026-04-15 --open # open index.html after
 *   npm run db:export-diagrams -- --date 2026-04-15 --no-svg # skip SVG compilation
 *
 * Prerequisites:
 *   DATABASE_URL (or SUPABASE_DIRECT_URL) in .env / .env.local
 */

import * as dotenv from 'dotenv';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

import { fetchDayData, prisma } from './fetch-data';
import { generateDayHtml, generateIndexHtml, type IndexRow } from './html';

const PROJECT_ROOT = join(__dirname, '..', '..');
const OUTPUT_DIR = join(PROJECT_ROOT, 'data', 'diagram-exports');

// ---------------------------------------------------------------------------
// Date utilities
// ---------------------------------------------------------------------------

function yesterdayStr(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split('T')[0];
}

function parseDate(s: string): Date {
  const d = new Date(`${s}T00:00:00.000Z`);
  if (isNaN(d.getTime())) throw new Error(`Invalid date: "${s}". Use YYYY-MM-DD format.`);
  return d;
}

function endOfDayUtc(start: Date): Date {
  const d = new Date(start);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

function dateRange(fromStr: string, toStr: string): string[] {
  const from = parseDate(fromStr);
  const to = parseDate(toStr);
  if (from > to) throw new Error(`--from (${fromStr}) must be ≤ --to (${toStr})`);
  const dates: string[] = [];
  const cur = new Date(from);
  while (cur <= to) {
    dates.push(cur.toISOString().split('T')[0]);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return dates;
}

// ---------------------------------------------------------------------------
// CLI parsing
// ---------------------------------------------------------------------------

interface Options {
  dates: string[];
  open: boolean;
  compileSvg: boolean;
}

function parseArgs(argv: string[]): Options {
  let from: string | null = null;
  let to: string | null = null;
  let date: string | null = null;
  let open = false;
  let compileSvg = true;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--from' && argv[i + 1]) from = argv[++i];
    else if (arg === '--to' && argv[i + 1]) to = argv[++i];
    else if (arg === '--date' && argv[i + 1]) date = argv[++i];
    else if (arg === '--open') open = true;
    else if (arg === '--no-svg') compileSvg = false;
    // Back-compat: positional date as first non-flag argument
    else if (!arg.startsWith('--') && !date) date = arg;
  }

  let dates: string[];
  if (from && to) {
    dates = dateRange(from, to);
  } else if (from) {
    dates = dateRange(from, yesterdayStr());
  } else {
    dates = [date ?? yesterdayStr()];
  }

  return { dates, open, compileSvg };
}

// ---------------------------------------------------------------------------
// Index rebuild — reads existing metadata stored in the HTML files' filenames
// and combines with freshly written rows
// ---------------------------------------------------------------------------

function readExistingIndexRows(outputDir: string, freshDates: Set<string>): IndexRow[] {
  if (!existsSync(outputDir)) return [];
  return readdirSync(outputDir)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.html$/.test(f))
    .map((f) => f.replace('.html', ''))
    .filter((d) => !freshDates.has(d))
    .sort()
    .reverse()
    .map((d) => {
      // Try to parse counts from the existing HTML comment we embed
      const filePath = join(outputDir, `${d}.html`);
      try {
        const html = readFileSync(filePath, 'utf-8');
        const m = html.match(/<!--export-meta:(\{[^}]+\})-->/);
        if (m) {
          const meta = JSON.parse(m[1]) as Partial<IndexRow>;
          return {
            date: d,
            fileName: `${d}.html`,
            users: meta.users ?? 0,
            diagrams: meta.diagrams ?? 0,
            conversations: meta.conversations ?? 0,
            revisions: meta.revisions ?? 0,
            plans: meta.plans ?? 0,
          };
        }
      } catch {
        // fall through to defaults
      }
      return { date: d, fileName: `${d}.html`, users: 0, diagrams: 0, conversations: 0, revisions: 0, plans: 0 };
    });
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  let opts: Options;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  console.log('');
  console.log('Diagram Export');
  console.log('='.repeat(50));
  console.log(`Dates : ${opts.dates[0]}${opts.dates.length > 1 ? ` → ${opts.dates[opts.dates.length - 1]} (${opts.dates.length} days)` : ''}`);
  console.log(`SVG   : ${opts.compileSvg ? 'enabled (use --no-svg to skip)' : 'disabled'}`);
  console.log(`Output: ${OUTPUT_DIR}`);
  console.log('');

  mkdirSync(OUTPUT_DIR, { recursive: true });

  const freshRows: IndexRow[] = [];

  try {
    for (const dateStr of opts.dates) {
      const start = parseDate(dateStr);
      const end = endOfDayUtc(start);

      process.stdout.write(`  Fetching ${dateStr}...`);
      const data = await fetchDayData(start, end, dateStr, opts.compileSvg);

      if (data.users.length === 0 && data.totalPlans === 0) {
        process.stdout.write(` (no data)\n`);
      } else {
        process.stdout.write(
          ` ${data.users.length} users, ${data.totalConversations} convs, ${data.totalRevisions} revs, ${data.totalPlans} plans\n`,
        );
      }

      const totalDiagrams = data.users.reduce((s, u) => s + u.diagrams.length, 0);
      const row: IndexRow = {
        date: dateStr,
        fileName: `${dateStr}.html`,
        users: data.users.length,
        diagrams: totalDiagrams,
        conversations: data.totalConversations,
        revisions: data.totalRevisions,
        plans: data.totalPlans,
      };

      // Embed metadata in the HTML as a comment so the index can be rebuilt later
      const metaComment = `<!--export-meta:${JSON.stringify(row)}-->`;
      const html = generateDayHtml(data) + `\n${metaComment}\n`;
      writeFileSync(join(OUTPUT_DIR, `${dateStr}.html`), html, 'utf-8');
      freshRows.push(row);
    }
  } finally {
    await prisma.$disconnect();
  }

  // Rebuild index combining existing + fresh rows, sorted newest first
  const existingRows = readExistingIndexRows(OUTPUT_DIR, new Set(opts.dates));
  const allRows = [...freshRows, ...existingRows].sort((a, b) => b.date.localeCompare(a.date));
  writeFileSync(join(OUTPUT_DIR, 'index.html'), generateIndexHtml(allRows), 'utf-8');

  console.log('');
  console.log(`Index  → ${join(OUTPUT_DIR, 'index.html')}`);

  const totalConversations = freshRows.reduce((s, r) => s + r.conversations, 0);
  const totalRevisions = freshRows.reduce((s, r) => s + r.revisions, 0);
  const totalPlans = freshRows.reduce((s, r) => s + r.plans, 0);
  console.log('');
  console.log(`Summary (${freshRows.length} day${freshRows.length !== 1 ? 's' : ''} exported):`);
  console.log(`  Conversations : ${totalConversations}`);
  console.log(`  Revisions     : ${totalRevisions}`);
  console.log(`  Plans         : ${totalPlans}`);

  if (opts.open) {
    const indexPath = join(OUTPUT_DIR, 'index.html');
    execSync(`open "${indexPath}"`);
    console.log('');
    console.log('Opened index.html in browser.');
  } else {
    console.log('');
    console.log(`Open with: open "${join(OUTPUT_DIR, 'index.html')}"`);
  }
}

main().catch((err) => {
  console.error('\nFatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
