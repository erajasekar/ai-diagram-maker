# D2 Quality Analysis Script — How It Works

This document describes the flow of the **analyze D2 quality** script (`npm run analyze:d2-quality`), which fetches diagram threads from the database and uses an AI judge to rate D2 code quality and produce reports.

## Visual Overview

The diagram below summarizes the pipeline. See the generated image in this folder or the Mermaid source for details.

```mermaid
flowchart TB
    Start([Start: run.ts]) --> Parse[Parse CLI options]
    Parse --> Trend{"--trend?"}
    Trend -->|Yes| LoadIndex[Load trend index]
    LoadIndex --> PrintTrend[Print trend table]
    PrintTrend --> End1([End])
    Trend -->|No| Resolve[Resolve date range]
    Resolve --> Fetch[Step 1: Fetch diagram threads]
    Fetch --> DB[(Database)]
    DB --> Filter[Filter test users, group by diagramId]
    Filter --> Zero{"Zero threads?"}
    Zero -->|Yes| NoData[Print no-data message]
    NoData --> End2([End])
    Zero -->|No| Stats[Step 2: Compute statistics]
    Stats --> Dry{"--dry-run?"}
    Dry -->|Yes| StatsOnly[Print stats summary]
    StatsOnly --> End3([End])
    Dry -->|No| Sample[Sample threads]
    Sample --> Pass1[Pass 1: Claude evaluates each thread]
    Pass1 --> Pass2[Pass 2: Synthesize aggregate report]
    Pass2 --> Save[Step 4: Save results]
    Save --> Files[analysis.json, report.md, diagrams.json]
    Save --> Index[Update trend index]
    Files --> Summary[Print console summary]
    Index --> Summary
    Summary --> End4([End])

    style Start fill:#d4edda
    style End1 fill:#d4edda
    style End2 fill:#d4edda
    style End3 fill:#d4edda
    style End4 fill:#d4edda
    style DB fill:#cce5ff
    style Pass1 fill:#e2d5f1
    style Pass2 fill:#e2d5f1
    style Files fill:#ffe5cc
    style Index fill:#ffe5cc
```

## Steps in Detail

| Step | Module | What happens |
|------|--------|----------------|
| **CLI** | `run.ts` | Parses `--date`, `--from`, `--to`, `--days`, `--sample`, `--concurrency`, `--dry-run`, `--trend`. Loads `.env`. |
| **Trend shortcut** | `run.ts` + `store.ts` + `report.ts` | If `--trend`: load `data/d2-quality-analysis/index.json`, print trend history table, exit. |
| **Date range** | `run.ts` | Resolves a single day (default: yesterday) or a range from CLI options. |
| **1. Fetch** | `fetch-data.ts` | Queries `DiagramConversation` (with `diagramId`) in date range via Prisma; filters out internal test users; fetches `DiagramRevision` for those diagrams; groups by `diagramId` into `DiagramThread[]`. Returns `FetchResult`. |
| **2. Statistics** | `fetch-data.ts` | `computeStatistics(FetchResult)` → compilation error rate, follow-up rate, auto-fix rate, multi-turn rate, etc. |
| **3. AI Judge** | `ai-judge.ts` | **Dry-run:** skip. **Otherwise:** `sampleThreads()` (prioritizes threads with errors/follow-ups); **Pass 1:** for each thread, format full D2 + conversations, call Claude (`claude-sonnet-4-5`) with `QualityEvaluationSchema` → per-thread scores and issues; **Pass 2:** send all evaluations + stats to Claude → `AggregateReport` (executive summary, top issues, recommendations, action items). |
| **4. Save** | `store.ts` + `report.ts` | Build `AnalysisRun`; load trend index and `computeTrendComparison()`; `generateMarkdownReport()`; `saveAnalysisRun()` writes `results/analysis.json`, `results/report.md`, `diagrams.json`, and updates `index.json`; `printConsoleSummary()`. |

## Key Files

- **`scripts/d2-quality-analysis/run.ts`** — Entry point, CLI, orchestration.
- **`scripts/d2-quality-analysis/fetch-data.ts`** — DB fetch, statistics, sampling.
- **`scripts/d2-quality-analysis/ai-judge.ts`** — Per-thread evaluation (Pass 1) and synthesis (Pass 2) using Anthropic.
- **`scripts/d2-quality-analysis/store.ts`** — Trend index, trend comparison, saving analysis runs.
- **`scripts/d2-quality-analysis/report.ts`** — Markdown report generation and console output.
- **`scripts/d2-quality-analysis/types.ts`** — Shared types and Zod schemas.

## Output Layout

```
data/d2-quality-analysis/
  index.json                    # Trend index (all runs)
  YYYY-MM-DD/                   # Or YYYY-MM-DD_to_YYYY-MM-DD
    diagrams.json               # Raw threads (gitignored)
    results/
      analysis.json             # Full run (stats, evaluations, report)
      report.md                 # Human-readable report
```

## Usage Examples

```bash
npm run analyze:d2-quality                        # Yesterday (default)
npm run analyze:d2-quality -- --date 2026-03-01  # Specific date
npm run analyze:d2-quality -- --days 7             # Last 7 days
npm run analyze:d2-quality -- --from 2026-02-01 --to 2026-02-28
npm run analyze:d2-quality -- --sample 50 --concurrency 5
npm run analyze:d2-quality -- --dry-run           # Stats only, no LLM
npm run analyze:d2-quality:trend                   # Print trend history
```
