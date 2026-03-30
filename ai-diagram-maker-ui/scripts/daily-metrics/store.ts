import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { DailyMetrics } from './types';

const PROJECT_ROOT = join(__dirname, '..', '..');
const DATA_BASE = join(PROJECT_ROOT, 'data', 'daily-metrics');

function ensureDir(dir: string): void {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

export interface SaveResult {
  jsonPath: string;
}

export function saveDailyMetrics(metrics: DailyMetrics): SaveResult {
  ensureDir(DATA_BASE);
  const jsonPath = join(DATA_BASE, `${metrics.reportDate}.json`);
  writeFileSync(jsonPath, JSON.stringify(metrics, null, 2), 'utf-8');
  return { jsonPath };
}

export function loadDailyMetrics(reportDate: string): DailyMetrics | null {
  const jsonPath = join(DATA_BASE, `${reportDate}.json`);
  if (!existsSync(jsonPath)) return null;
  try {
    return JSON.parse(readFileSync(jsonPath, 'utf-8')) as DailyMetrics;
  } catch {
    return null;
  }
}
