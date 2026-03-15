#!/usr/bin/env tsx

/**
 * Export DiagramConversation error records for a date range.
 *
 * Extracts: user prompt (prompt), parsed error message (text before ```d2 block),
 * diagramId. Only includes rows where errorMessage is not null.
 *
 * Date range:
 *   --from YYYY-MM-DD --to YYYY-MM-DD   use both
 *   --from YYYY-MM-DD                   from date through yesterday
 *   --date YYYY-MM-DD                  single day
 *
 * Usage:
 *   npm run export:conversation-errors
 *   npm run export:conversation-errors -- --date 2026-03-01
 *   npm run export:conversation-errors -- --from 2026-03-01
 *   npm run export:conversation-errors -- --from 2026-03-01 --to 2026-03-10
 *   npm run export:conversation-errors -- --from 2026-03-01 --output errors.json
 *
 * When --output is omitted, saves to data/export-conversation-errors/ with a timestamped
 * filename (conversation-errors_MM-DD.json for single day, conversation-errors_MM-DD_to_MM-DD.json for a range).
 *
 * Output fields: id, diagramId, prompt, errorMessage (parsed), d2Code (extracted), createdAt (ISO), createdAtReadable.
 */

import * as dotenv from 'dotenv';
import { join } from 'path';
import { writeFileSync, mkdirSync } from 'fs';
import { PrismaClient } from '@prisma/client';

dotenv.config({ path: join(__dirname, '..', '..', '.env') });
dotenv.config({ path: join(__dirname, '..', '..', '.env.local') });

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Error message parser (matches app / d2-quality-analysis format)
// ---------------------------------------------------------------------------

interface ParsedError {
  /** Error text before the ```d2 code block (e.g. [AUTOFIX] Error: [...]) */
  errorText: string | null;
  /** D2 code from the backtick block, if present */
  d2Code: string | null;
}

/**
 * Parses errorMessage: error text at the beginning, then optional ```d2\n...\n``` block.
 */
function parseErrorMessage(errorMessage: string | null): ParsedError {
  if (!errorMessage) {
    return { errorText: null, d2Code: null };
  }

  let remaining = errorMessage.trim();

  const codeBlockMatch = remaining.match(/^([\s\S]*?)\n\n```d2\n([\s\S]*)\n```\s*$/);
  if (codeBlockMatch) {
    return {
      errorText: codeBlockMatch[1].trim() || null,
      d2Code: codeBlockMatch[2] ?? null,
    };
  }

  return { errorText: remaining || null, d2Code: null };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

interface CliOptions {
  from: string | null;
  to: string | null;
  date: string | null;
  output: string | null;
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    from: null,
    to: null,
    date: null,
    output: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--from' && argv[i + 1]) opts.from = argv[++i];
    else if (arg === '--to' && argv[i + 1]) opts.to = argv[++i];
    else if (arg === '--date' && argv[i + 1]) opts.date = argv[++i];
    else if (arg === '--output' && argv[i + 1]) opts.output = argv[++i];
  }

  return opts;
}

function startOfDay(dateStr: string): Date {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  if (isNaN(d.getTime())) {
    throw new Error(`Invalid date: "${dateStr}". Use YYYY-MM-DD.`);
  }
  return d;
}

function endOfDay(dateStr: string): Date {
  return new Date(`${dateStr}T23:59:59.999Z`);
}

function yesterdayStr(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split('T')[0];
}

/** Format date as MM-DD for filename. */
function formatMonthDay(d: Date): string {
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  return `${m.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

function resolveDateRange(opts: CliOptions): { startDate: Date; endDate: Date; label: string } {
  if (opts.date) {
    return {
      startDate: startOfDay(opts.date),
      endDate: endOfDay(opts.date),
      label: opts.date,
    };
  }

  if (opts.from) {
    const endStr = opts.to ?? yesterdayStr();
    const startDate = startOfDay(opts.from);
    const endDate = endOfDay(endStr);
    if (endDate < startDate) {
      throw new Error(`--to (${endStr}) must be on or after --from (${opts.from}).`);
    }
    return {
      startDate,
      endDate,
      label: `${opts.from} to ${endStr}`,
    };
  }

  const yesterday = yesterdayStr();
  return {
    startDate: startOfDay(yesterday),
    endDate: endOfDay(yesterday),
    label: yesterday,
  };
}

// ---------------------------------------------------------------------------
// Export type
// ---------------------------------------------------------------------------

export interface ConversationErrorRecord {
  id: string;
  diagramId: string | null;
  prompt: string;
  errorMessage: string; // parsed: text before ```d2 block
  d2Code: string | null; // extracted D2 code from backtick block
  createdAt: string; // ISO 8601
  createdAtReadable: string; // e.g. "Mar 14, 2026, 3:45:12 PM"
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { startDate, endDate, label } = resolveDateRange(opts);

  console.error(`Exporting conversation errors: ${label}`);
  console.error(`  createdAt >= ${startDate.toISOString()} AND <= ${endDate.toISOString()}`);
  console.error('  (errorMessage IS NOT NULL)\n');

  const rows = await prisma.diagramConversation.findMany({
    where: {
      createdAt: { gte: startDate, lte: endDate },
      errorMessage: { not: null },
    },
    select: {
      id: true,
      diagramId: true,
      prompt: true,
      errorMessage: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const records: ConversationErrorRecord[] = rows.map((r) => {
    const parsed = parseErrorMessage(r.errorMessage);
    return {
      id: r.id,
      diagramId: r.diagramId,
      prompt: r.prompt,
      errorMessage: parsed.errorText ?? '',
      d2Code: parsed.d2Code ?? null,
      createdAt: r.createdAt.toISOString(),
      createdAtReadable: r.createdAt.toLocaleString('en-US', {
        dateStyle: 'medium',
        timeStyle: 'medium',
      }),
    };
  });

  const json = JSON.stringify(records, null, 2);

  const outputPath =
    opts.output ??
    (() => {
      const dataDir = join(__dirname, '..', '..', 'data', 'export-conversation-errors');
      mkdirSync(dataDir, { recursive: true });
      const fromPart = formatMonthDay(startDate);
      const toPart = formatMonthDay(endDate);
      const datePart =
        fromPart === toPart ? fromPart : `${fromPart}_to_${toPart}`;
      const filename = `conversation-errors_${datePart}.json`;
      return join(dataDir, filename);
    })();

  writeFileSync(outputPath, json, 'utf-8');
  console.error(`Wrote ${records.length} record(s) to ${outputPath}`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error('Fatal:', err instanceof Error ? err.message : String(err));
  if (err instanceof Error && err.stack) console.error(err.stack);
  process.exit(1);
});
