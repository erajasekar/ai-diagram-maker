import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import type { ChurnAnalysisRun } from './types';

const PROJECT_ROOT = join(__dirname, '..', '..');
const CHURN_DIR = join(PROJECT_ROOT, 'data', 'churn-analysis');

function ensureDir(dir: string): void {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

export function saveChurnRun(date: string, run: ChurnAnalysisRun): string {
  ensureDir(CHURN_DIR);
  const path = join(CHURN_DIR, `${date}.json`);
  writeFileSync(path, JSON.stringify(run, null, 2), 'utf-8');
  return path;
}

export function loadChurnRun(date: string): ChurnAnalysisRun | null {
  const path = join(CHURN_DIR, `${date}.json`);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as ChurnAnalysisRun;
  } catch {
    return null;
  }
}
