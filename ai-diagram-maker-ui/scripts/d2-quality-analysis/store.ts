import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import type { AnalysisRun, TrendIndexEntry } from './types';

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

// Project root is two levels up from scripts/d2-quality-analysis/
const PROJECT_ROOT = join(__dirname, '..', '..');

// Layout:
//   data/d2-quality-analysis/
//     index.json                       ← trend index across all runs
//     YYYY-MM-DD/
//       diagrams.json                  ← raw thread data (gitignored)
//       results/
//         analysis.json                ← structured LLM output
//         report.md                    ← human-readable markdown
const DATA_BASE = join(PROJECT_ROOT, 'data', 'd2-quality-analysis');
const TREND_INDEX_PATH = join(DATA_BASE, 'index.json');

function ensureDir(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Trend index helpers
// ---------------------------------------------------------------------------

export function loadTrendIndex(): TrendIndexEntry[] {
  if (!existsSync(TREND_INDEX_PATH)) return [];
  try {
    const raw = readFileSync(TREND_INDEX_PATH, 'utf-8');
    return JSON.parse(raw) as TrendIndexEntry[];
  } catch {
    console.warn('Warning: Could not parse trend index — starting fresh');
    return [];
  }
}

function saveTrendIndex(entries: TrendIndexEntry[]): void {
  ensureDir(dirname(TREND_INDEX_PATH));
  const sorted = entries.sort((a, b) => b.date.localeCompare(a.date));
  writeFileSync(TREND_INDEX_PATH, JSON.stringify(sorted, null, 2), 'utf-8');
}

// ---------------------------------------------------------------------------
// Trend comparison
// ---------------------------------------------------------------------------

export interface TrendComparison {
  previous: TrendIndexEntry | null;
  qualityScoreDelta: number | null;   // positive = improved
  compilationErrorDelta: number | null; // positive = worse
  followUpRateDelta: number | null;     // positive = worse
}

/**
 * Compares the current run against the most recent previous entry in the index.
 */
export function computeTrendComparison(
  currentEntry: TrendIndexEntry,
  allEntries: TrendIndexEntry[]
): TrendComparison {
  const older = allEntries
    .filter((e) => e.date < currentEntry.date)
    .sort((a, b) => b.date.localeCompare(a.date));

  const previous = older[0] ?? null;

  if (!previous) {
    return {
      previous: null,
      qualityScoreDelta: null,
      compilationErrorDelta: null,
      followUpRateDelta: null,
    };
  }

  return {
    previous,
    qualityScoreDelta:
      Math.round((currentEntry.stats.avgQualityScore - previous.stats.avgQualityScore) * 10) / 10,
    compilationErrorDelta:
      Math.round((currentEntry.stats.compilationErrorRate - previous.stats.compilationErrorRate) * 10) / 10,
    followUpRateDelta:
      Math.round((currentEntry.stats.followUpRate - previous.stats.followUpRate) * 10) / 10,
  };
}

// ---------------------------------------------------------------------------
// Save full run
// ---------------------------------------------------------------------------

export interface SaveOptions {
  dateLabel: string;
  run: AnalysisRun;
  reportMarkdown: string;
  rawDiagramsJson?: string;
}

export interface SaveResult {
  analysisPath: string;
  reportPath: string;
  rawDataPath: string | null;
  trendIndexPath: string;
}

export function saveAnalysisRun(options: SaveOptions): SaveResult {
  const { dateLabel, run, reportMarkdown, rawDiagramsJson } = options;

  const dateDir = join(DATA_BASE, dateLabel);
  const resultsDir = join(dateDir, 'results');

  ensureDir(resultsDir);

  const analysisPath = join(resultsDir, 'analysis.json');
  writeFileSync(analysisPath, JSON.stringify(run, null, 2), 'utf-8');

  const reportPath = join(resultsDir, 'report.md');
  writeFileSync(reportPath, reportMarkdown, 'utf-8');

  let rawDataPath: string | null = null;
  if (rawDiagramsJson) {
    rawDataPath = join(dateDir, 'diagrams.json');
    writeFileSync(rawDataPath, rawDiagramsJson, 'utf-8');
  }

  // Update trend index
  const entry: TrendIndexEntry = {
    date: dateLabel,
    period: {
      start: run.period.start,
      end: run.period.end,
    },
    stats: {
      totalThreads: run.stats.totalThreads,
      compilationErrorRate: run.stats.compilationErrorRate,
      followUpRate: run.stats.followUpRate,
      avgQualityScore: run.report.averageQualityScore,
    },
    topIssue: run.report.topIssuePatterns[0]?.pattern ?? null,
    topRecommendation: run.report.topRecommendations[0] ?? null,
    executiveSummary: run.report.executiveSummary,
    reportPath: `data/d2-quality-analysis/${dateLabel}/results/report.md`,
    analysisPath: `data/d2-quality-analysis/${dateLabel}/results/analysis.json`,
  };

  const existingEntries = loadTrendIndex();
  const filteredEntries = existingEntries.filter((e) => e.date !== dateLabel);
  saveTrendIndex([...filteredEntries, entry]);

  return { analysisPath, reportPath, rawDataPath, trendIndexPath: TREND_INDEX_PATH };
}
