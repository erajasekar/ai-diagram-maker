import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import type { AnalysisRun, TrendIndexEntry } from './types';

// ---------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------

// Project root is two levels up from scripts/conversion-analysis/
const PROJECT_ROOT = join(__dirname, '..', '..');

// Everything lives under data/ (gitignored — may contain PII in raw prompts)
// Layout per run:
//   data/conversion-analysis/
//     index.json                       ← trend index across all runs
//     YYYY-MM-DD/
//       conversations.json             ← raw user prompts (gitignored)
//       results/
//         analysis.json                ← structured LLM output
//         report.md                    ← human-readable markdown
const DATA_BASE = join(PROJECT_ROOT, 'data', 'conversion-analysis');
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
  // Sort descending by date so newest is first
  const sorted = entries.sort((a, b) => b.date.localeCompare(a.date));
  writeFileSync(TREND_INDEX_PATH, JSON.stringify(sorted, null, 2), 'utf-8');
}

/**
 * Derives a numeric sentiment score in the range [-1, +1].
 * +1 = all positive, -1 = all negative, 0 = balanced or no data.
 */
function deriveSentimentScore(run: AnalysisRun): number {
  const { positivePct, negativePct } = run.analysis.overallSentiment;
  const total = positivePct + negativePct + run.analysis.overallSentiment.neutralPct;
  if (total === 0) return 0;
  return (positivePct - negativePct) / 100;
}

// ---------------------------------------------------------------------------
// Save full run
// ---------------------------------------------------------------------------

export interface SaveOptions {
  /** Date label used as the folder name, e.g. "2026-02-28" */
  dateLabel: string;
  run: AnalysisRun;
  reportMarkdown: string;
  /** Optionally save raw conversation JSON for offline re-analysis */
  rawConversationsJson?: string;
}

export interface SaveResult {
  analysisPath: string;
  reportPath: string;
  rawDataPath: string | null;
  trendIndexPath: string;
}

export function saveAnalysisRun(options: SaveOptions): SaveResult {
  const { dateLabel, run, reportMarkdown, rawConversationsJson } = options;

  const dateDir = join(DATA_BASE, dateLabel);
  const resultsDir = join(dateDir, 'results');

  ensureDir(resultsDir);

  // --- data/conversion-analysis/YYYY-MM-DD/results/ ---
  const analysisPath = join(resultsDir, 'analysis.json');
  writeFileSync(analysisPath, JSON.stringify(run, null, 2), 'utf-8');

  const reportPath = join(resultsDir, 'report.md');
  writeFileSync(reportPath, reportMarkdown, 'utf-8');

  // --- data/conversion-analysis/YYYY-MM-DD/conversations.json ---
  let rawDataPath: string | null = null;
  if (rawConversationsJson) {
    rawDataPath = join(dateDir, 'conversations.json');
    writeFileSync(rawDataPath, rawConversationsJson, 'utf-8');
  }

  // --- Update trend index at data/conversion-analysis/index.json ---
  const topBug = run.analysis.topBugs[0]?.title ?? null;
  const topFeature = run.analysis.topFeatureRequests[0]?.title ?? null;

  const entry: TrendIndexEntry = {
    date: dateLabel,
    period: {
      start: run.period.start,
      end: run.period.end,
    },
    stats: {
      freeUsers: run.stats.totalFreeUsers,
      totalConversations: run.stats.totalConversations,
      errorRate: run.stats.errorRate,
      creditPressurePct: run.stats.creditPressurePct,
      sentimentScore: deriveSentimentScore(run),
      avgFreeUserConversations: run.stats.avgConversationsPerFreeUser,
    },
    topBug,
    topFeature,
    executiveSummary: run.analysis.executiveSummary,
    reportPath: `data/conversion-analysis/${dateLabel}/results/report.md`,
    analysisPath: `data/conversion-analysis/${dateLabel}/results/analysis.json`,
  };

  const existingEntries = loadTrendIndex();
  const filteredEntries = existingEntries.filter((e) => e.date !== dateLabel);
  saveTrendIndex([...filteredEntries, entry]);

  return { analysisPath, reportPath, rawDataPath, trendIndexPath: TREND_INDEX_PATH };
}

// ---------------------------------------------------------------------------
// Trend helpers for display
// ---------------------------------------------------------------------------

export interface TrendComparison {
  previous: TrendIndexEntry | null;
  errorRateDelta: number | null;   // positive = worse, negative = improved
  sentimentDelta: number | null;   // positive = improved, negative = worse
  convDelta: number | null;        // change in avg conversations per free user
}

/**
 * Compares the current run against the previous entry in the trend index.
 */
export function computeTrendComparison(
  currentEntry: TrendIndexEntry,
  allEntries: TrendIndexEntry[]
): TrendComparison {
  // Find the most recent entry that is strictly before the current date
  const older = allEntries
    .filter((e) => e.date < currentEntry.date)
    .sort((a, b) => b.date.localeCompare(a.date));

  const previous = older[0] ?? null;

  if (!previous) {
    return { previous: null, errorRateDelta: null, sentimentDelta: null, convDelta: null };
  }

  return {
    previous,
    errorRateDelta:
      Math.round((currentEntry.stats.errorRate - previous.stats.errorRate) * 10) / 10,
    sentimentDelta:
      Math.round((currentEntry.stats.sentimentScore - previous.stats.sentimentScore) * 100) / 100,
    convDelta:
      Math.round(
        (currentEntry.stats.avgFreeUserConversations - previous.stats.avgFreeUserConversations) * 10
      ) / 10,
  };
}
