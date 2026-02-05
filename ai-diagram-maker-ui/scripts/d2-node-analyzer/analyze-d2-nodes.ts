#!/usr/bin/env node
/**
 * D2 Node Analyzer
 * Parses D2 diagram code and counts unique node labels with nested field extraction
 * 
 * This script reads D2 code from an input file, extracts all node labels and their inner fields,
 * and outputs counts including both unique labels and connection references.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname, isAbsolute } from 'path';
import { fileURLToPath } from 'url';
import { D2NodeAnalyzer } from './d2_analyzer.js';
import { autoSplitDiagrams, filterEmptyDiagrams } from './d2_splitter.js';
import { prismaClient } from '../../src/prisma/db';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface Options {
  input: string;
  output: string;
  separator: string;
  source: 'file' | 'db';
  start?: string;
  end?: string;
  outputProvided?: boolean;
}

function parseArgs(): Options {
  const args = process.argv.slice(2);
  const options: Options = {
    input: 'sample-d2-input.txt',
    output: 'd2-node-analysis-output.txt',
    separator: '---DIAGRAM_SEPARATOR---',
    source: 'file',
    outputProvided: false
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if ((arg === '-i' || arg === '--input') && args[i + 1]) {
      options.input = args[++i];
    } else if ((arg === '-o' || arg === '--output') && args[i + 1]) {
      options.output = args[++i];
      options.outputProvided = true;
    } else if ((arg === '-s' || arg === '--separator') && args[i + 1]) {
      options.separator = args[++i];
    } else if ((arg === '--source') && args[i + 1]) {
      const source = args[++i];
      if (source === 'file' || source === 'db') {
        options.source = source;
      } else {
        console.error(`Error: Invalid --source value: ${source}. Expected 'file' or 'db'.`);
        process.exit(1);
      }
    } else if ((arg === '--start') && args[i + 1]) {
      options.start = args[++i];
    } else if ((arg === '--end') && args[i + 1]) {
      options.end = args[++i];
    } else if (arg === '-h' || arg === '--help') {
      console.log(`
D2 Node Analyzer - Analyze D2 diagram code and count node labels with fields

Usage:
  tsx analyze-d2-nodes.ts [options]

Options:
  -i, --input <file>       Input file containing D2 code (default: sample-d2-input.txt)
  -o, --output <file>      Output file for results (default: d2-node-analysis-output.txt)
  -s, --separator <string> Separator between diagrams (default: ---DIAGRAM_SEPARATOR---)
  --source <file|db>       Source for D2 code (default: file)
  --start <iso-date>       Start date/time for db mode (inclusive)
  --end <iso-date>         End date/time for db mode (inclusive)
  -h, --help               Show this help message

Examples:
  tsx analyze-d2-nodes.ts
  tsx analyze-d2-nodes.ts -i custom-input.txt
  tsx analyze-d2-nodes.ts -i input.txt -o output.txt
  tsx analyze-d2-nodes.ts --source db --start 2026-02-01T00:00:00.000Z --end 2026-02-04T23:59:59.999Z
      `);
      process.exit(0);
    }
  }

  return options;
}

function parseIsoDate(value: string, flagName: string): Date {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    console.error(`Error: Invalid ${flagName} value: ${value}. Expected an ISO date string.`);
    process.exit(1);
  }
  return d;
}

function formatDateDdMmYyyy(date: Date): string {
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = String(date.getUTCFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

function formatDateForFilename(date: Date): string {
  return formatDateDdMmYyyy(date).replaceAll('/', '-');
}

function isSimpleFilename(value: string): boolean {
  return !value.includes('/') && !value.includes('\\');
}

function resolveInputPathFromCli(value: string): string {
  if (isAbsolute(value)) {
    return value;
  }

  const byScriptDir = resolve(__dirname, value);
  if (existsSync(byScriptDir)) {
    return byScriptDir;
  }

  return resolve(process.cwd(), value);
}

function resolveOutputPathFromCli(value: string): string {
  if (isAbsolute(value)) {
    return value;
  }

  if (isSimpleFilename(value)) {
    return resolve(__dirname, value);
  }

  return resolve(process.cwd(), value);
}

function isErdOrClassDiagram(d2Code: string): boolean {
  const lower = d2Code.toLowerCase();

  const hasSqlTableShape = lower.includes('shape: sql_table') || lower.includes('shape:sql_table');
  const hasClassShape = lower.includes('shape: class') || lower.includes('shape:class');

  const titleHints =
    lower.includes(' erd') ||
    lower.includes('entity relationship') ||
    lower.includes('class diagram') ||
    lower.includes('uml');

  return hasSqlTableShape || hasClassShape || titleHints;
}

async function loadDiagramsFromDb(options: Options): Promise<{ diagrams: string[]; metaText: string }> {
  if (!options.start || !options.end) {
    console.error(`Error: --start and --end are required when --source db is used.`);
    process.exit(1);
  }

  const start = parseIsoDate(options.start, '--start');
  const end = parseIsoDate(options.end, '--end');
  if (start > end) {
    console.error(`Error: --start must be <= --end.`);
    process.exit(1);
  }

  const diagramIdsInRangeRows = await prismaClient.diagramRevision.findMany({
    where: {
      createdAt: {
        gte: start,
        lte: end,
      },
    },
    select: {
      diagramId: true,
    },
    distinct: ['diagramId'],
  });

  const diagramIds = diagramIdsInRangeRows.map((r) => r.diagramId);

  const rows = await prismaClient.diagramRevision.findMany({
    where: {
      diagramId: {
        in: diagramIds,
      },
      storageType: 'database',
      diagramCode: {
        not: null,
      },
      NOT: {
        diagramCode: '',
      },
    },
    orderBy: [{ diagramId: 'asc' }, { version: 'desc' }],
    select: {
      diagramId: true,
      version: true,
      diagramCode: true,
      createdAt: true,
    },
  });

  const latestByDiagramId = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latestByDiagramId.has(row.diagramId)) {
      latestByDiagramId.set(row.diagramId, row);
    }
  }

  const diagrams: string[] = [];
  const metaLines: string[] = [];
  metaLines.push(`DB mode: DiagramRevision (storageType='database')`);
  metaLines.push(`Date range (createdAt): ${formatDateDdMmYyyy(start)} - ${formatDateDdMmYyyy(end)}`);
  metaLines.push(`DiagramIds with any revision in range: ${diagramIds.length}`);

  if (diagramIds.length === 0) {
    const stats = await prismaClient.diagramRevision.aggregate({
      _count: true,
      _min: { createdAt: true },
      _max: { createdAt: true },
    });

    metaLines.push(`Total revisions in DiagramRevision table: ${stats._count}`);
    metaLines.push(
      `Table createdAt range: ${stats._min.createdAt?.toISOString() || 'n/a'} .. ${stats._max.createdAt?.toISOString() || 'n/a'
      }`
    );
    metaLines.push(`Note: If this range doesn't overlap your --start/--end, adjust dates (timezone is UTC in ISO strings).`);
    metaLines.push(`Note: If the table is unexpectedly empty, verify DATABASE_URL points to the correct Supabase/DB.`);
    return { diagrams, metaText: metaLines.join('\n') };
  }
  metaLines.push(`Latest revisions fetched (with diagramCode): ${latestByDiagramId.size}`);

  for (const row of latestByDiagramId.values()) {
    const code = row.diagramCode || '';
    if (!code.trim()) {
      continue;
    }
    metaLines.push(`diagramId=${row.diagramId} version=${row.version} createdAt=${row.createdAt.toISOString()}`);
    diagrams.push(code);
  }

  return { diagrams, metaText: metaLines.join('\n') };
}

async function main(): Promise<number> {
  const options = parseArgs();

  try {
    if (options.source === 'db' && options.start && options.end && !options.outputProvided) {
      const start = parseIsoDate(options.start, '--start');
      const end = parseIsoDate(options.end, '--end');
      options.output = `d2-node-analysis-db-output-${formatDateForFilename(start)}-${formatDateForFilename(end)}.txt`;
    }

    const inputPath = resolveInputPathFromCli(options.input);
    const outputPath = resolveOutputPathFromCli(options.output);

    let content = '';
    let dbMetaText = '';
    let diagrams: string[] = [];

    if (options.source === 'file') {
      if (!existsSync(inputPath)) {
        console.error(`Error: Input file not found: ${inputPath}`);
        console.error(`Please create the file or specify a different input file with -i`);
        return 1;
      }

      console.log(`Reading D2 code from: ${inputPath}`);
      content = readFileSync(inputPath, 'utf-8');

      if (content.includes(options.separator)) {
        diagrams = content.split(options.separator).map(d => d.trim()).filter(d => d);
      } else {
        diagrams = autoSplitDiagrams(content);
      }

      diagrams = filterEmptyDiagrams(diagrams, 3);
    } else {
      console.log(`Loading D2 code from database (DiagramRevision) ...`);
      const dbResult = await loadDiagramsFromDb(options);
      dbMetaText = dbResult.metaText;

      const expanded: string[] = [];
      for (const code of dbResult.diagrams) {
        const split = autoSplitDiagrams(code);
        expanded.push(...split);
      }

      diagrams = filterEmptyDiagrams(expanded, 3);
    }

    console.log(`Found ${diagrams.length} diagram(s) to analyze`);

    const diagramsToAnalyze = diagrams.filter((d) => !isErdOrClassDiagram(d));
    const skippedCount = diagrams.length - diagramsToAnalyze.length;
    if (skippedCount > 0) {
      console.log(`Skipping ${skippedCount} ERD/UML-Class diagram(s)`);
    }

    // Analyze diagrams
    const analyzer = new D2NodeAnalyzer();
    const results = analyzer.analyzeMultipleDiagrams(diagramsToAnalyze);

    // Format and save results
    const analysisText = analyzer.formatResults(results);
    const outputText = dbMetaText ? `${dbMetaText}\n\n${analysisText}` : analysisText;

    writeFileSync(outputPath, outputText, 'utf-8');

    console.log(`\nAnalysis complete!`);
    console.log(`Results saved to: ${outputPath}`);
    console.log(`\nQuick Summary:`);
    console.log(`  - Diagrams analyzed: ${diagramsToAnalyze.length}`);
    if (skippedCount > 0) {
      console.log(`  - Diagrams skipped (ERD/UML-Class): ${skippedCount}`);
    }

    const allLabels = new Set<string>();
    for (const r of results) {
      for (const label of Object.keys(r.label_counts)) {
        allLabels.add(label);
      }
    }
    console.log(`  - Total unique node labels: ${allLabels.size}`);

    // Also print to console
    console.log('\n' + outputText);

    return 0;
  } finally {
    await prismaClient.$disconnect();
  }
}

// Run the main function
main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error('Unhandled error:', err);
    process.exit(1);
  });
