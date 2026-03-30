# Analytics Gaps — Implementation Plan

Gaps identified after initial daily analytics system was built. Implement in a new session by reading this file alongside `docs/DAILY_ANALYTICS.md`.

## Context

The existing system covers: DAU, new/returning users, credits per user, diagrams created, conversion rate, conversion barriers, bugs, feature requests, sentiment. The gaps below are what's still missing from the original requirements.

## Gaps & Priority

| Gap | Effort | Impact | Runtime Cost | Priority |
|-----|--------|--------|--------------|----------|
| Gap 3 — Diagram quality scoring | Low | High — directly answers "wow moment" | ~$0.02/day (Haiku, 30 samples) | 1 |
| Gap 2 — First-session churn analysis | Medium | High — explains the 57% one-time user rate | ~$0.01/day (Haiku, incremental) | 2 |
| Gap 4 — Trend chart in HTML report | Low | Medium — closes "track over time" visually | $0 (SQL only) | 3 |
| Gap 1 — Per-conversation satisfaction score | Medium | Medium — more granular signal | ~$0.005/day (added to existing Sonnet batch) | 4 |

---

## Gap 3 — Diagram Quality Scoring (Priority 1)

**Requirement**: "provide a wow moment that the tool generated diagram exactly like what they want — I need a best way to know where is the gap"

**What exists**: Revision count proxy (>3 retries = struggling). Not reliable — users may iterate because they're exploring, not because the first result was bad.

**What to build**: New script `scripts/diagram-quality/` that:
1. Fetches a sample of (userPrompt, finalD2Code) pairs for the day — use the LAST revision of each diagram as the "final" output
2. Runs Haiku on each pair with prompt: "Score 1-5: how well does this D2 diagram match the user's description? What's the biggest gap?"
3. Stores per-diagram quality scores + gap descriptions
4. Aggregates into: avgQualityScore, lowQualityDiagrams (score ≤2), topGaps (recurring themes)
5. Adds a "Diagram Quality" section to the combined HTML report

**Key design decisions**:
- Use `claude-haiku-4-5` (not Sonnet) — quality scoring doesn't need synthesis, just pattern matching
- Sample max 30 diagrams/day (covers 10-30 DAU well)
- Only score diagrams with ≥1 revision (skip empty/broken ones)
- Store scores in a new `DiagramQualityScore` table OR append to `DailyAnalyticsReport.analysisJson`
- Re-use existing `DiagramConversation` + `DiagramRevision` Prisma queries

**Files to create/modify**:
- `scripts/diagram-quality/types.ts` — QualityScore, QualityAnalysis types
- `scripts/diagram-quality/fetch-data.ts` — fetch (prompt, finalD2Code) pairs
- `scripts/diagram-quality/ai-scorer.ts` — Haiku scoring logic
- `scripts/diagram-quality/run.ts` — CLI entry point, saves JSON to `data/diagram-quality/YYYY-MM-DD.json`
- `scripts/combined-report/html.ts` — add Diagram Quality section
- `scripts/combined-report/run.ts` — load diagram quality JSON alongside metrics + analysis
- `package.json` — add `analyze:diagram-quality` script
- `.github/workflows/daily-analytics.yml` — add as Step 2.5 (after conversion analysis)

**Schema addition** (optional — can store in `DailyAnalyticsReport.analysisJson` instead to avoid migration):
```prisma
// Only add if you want to query quality scores independently
model DiagramQualityReport {
  id           String   @id @default(cuid())
  reportDate   DateTime @db.Date @unique
  avgScore     Decimal  @db.Decimal(3, 2)
  sampledCount Int
  scoresJson   Json     // array of { diagramId, score, gap, prompt snippet }
  summaryJson  Json     // { avgScore, lowQualityPct, topGaps[] }
  createdAt    DateTime @default(now()) @db.Timestamptz(6)
}
```

**Haiku prompt template**:
```
You are evaluating an AI diagram generator.

User's request: "{prompt}"

Generated D2 diagram code:
{d2Code}

Score how well the diagram matches the user's request:
- 5: Perfect match, diagram captures exactly what was asked
- 4: Good match, minor details missing
- 3: Partial match, core structure correct but significant gaps
- 2: Poor match, major elements missing or wrong
- 1: No match, diagram is unrelated or broken

Return: score (1-5), gap (one sentence: what's the biggest mismatch), isWowMoment (bool: score >= 4)
```

**Cost breakdown**:
- 30 pairs/day × ~600 tokens input + ~80 tokens output = ~20,400 input tokens, ~2,400 output tokens
- Haiku: $0.80/MTok input + $4/MTok output = $0.016 + $0.0096 ≈ **$0.026/day (~$9.50/year)**

---

## Gap 2 — First-Session Churn Analysis (Priority 2)

**Requirement**: "why they are not creating more diagrams" — understand why 57% of users never return after first session.

**What exists**: `oneTimeUserRate` (57%) and `churnCandidates` count (74). The scale is known but not the cause.

**What to build**: An additional LLM analysis pass focused specifically on **first-session conversations of users who only ever had one session**. This is different from the existing conversion analysis which looks at all free-user conversations broadly.

**Key insight**: One-time users are already included in `analyze:conversion`, but they're diluted by returning users. A dedicated pass with a targeted prompt ("did this first diagram succeed?") will surface specific failure patterns.

**Approach**:
- Extend `scripts/conversion-analysis/fetch-data.ts` to add a `fetchFirstSessionConversations()` function that returns conversations from users whose TOTAL conversation count = 1 (or whose last conversation was >7 days ago)
- Add a new LLM analysis function in `ai-analysis.ts` for churn-focused prompts
- Add results to the existing `FinalAnalysis` schema as a `churnAnalysis` field
- OR build as a separate `scripts/churn-analysis/` script that runs independently

**Recommended approach**: Separate script to avoid complicating the existing conversion analysis.

**Files to create/modify**:
- `scripts/churn-analysis/fetch-data.ts` — fetch first-session conversations of one-time users (last 7 days)
- `scripts/churn-analysis/ai-analysis.ts` — targeted LLM prompt: "Did this user's first diagram succeed? What went wrong?"
- `scripts/churn-analysis/run.ts` — CLI entry, saves to `data/churn-analysis/YYYY-MM-DD.json`
- `scripts/combined-report/html.ts` — add Churn Analysis section
- `scripts/combined-report/run.ts` — load churn analysis JSON
- `package.json` — add `analyze:churn` script
- `.github/workflows/daily-analytics.yml` — add as Step 2.6

**LLM prompt focus**:
```
These are conversations from users who created exactly ONE diagram and never returned.
For each conversation, determine:
1. Did the AI generate a working diagram that matched their request? (yes/no)
2. What was the likely reason they didn't return? (got what they needed / disappointed / confused / hit error / just exploring)
3. Was this a "wow moment" potential that was missed?

Aggregate into: top reasons users don't return, % who got a working diagram, recommended fixes.
```

**Cost breakdown**:
- ~5-17 one-time users/day × avg 2 conversations × ~400 tokens = ~8,000 input tokens
- Haiku synthesis: ~1,000 output tokens
- **~$0.01/day (~$3.65/year)**

---

## Gap 4 — Conversion Rate Trend Chart in HTML Report (Priority 3)

**Requirement**: "track conversion rate over time" — see the trend, not just today's snapshot.

**What exists**: Conversion rate is stored daily in `DailyAnalyticsReport.metricsJson`. Shows as a single number in today's report.

**What to build**: In `scripts/combined-report/run.ts`, query the last 30 days of `DailyAnalyticsReport` and pass to the HTML generator as trend data. Render as a simple CSS bar chart (no JS required, no external dependencies).

**Metrics to trend** (all already stored in `metricsJson`):
- Conversion rate % (primary — goal is 10%)
- DAU
- Churn candidates
- At-credit-limit count

**Files to modify**:
- `scripts/combined-report/run.ts` — add `loadTrendData()` function querying last 30 days from Supabase
- `scripts/combined-report/html.ts` — add `trendSection(trendData)` that renders CSS bar charts
- No schema changes needed

**CSS bar chart approach** (self-contained, no JS):
```html
<!-- Each bar is a div with width set to the % value -->
<div class="bar" style="height: calc(${pct}% * 0.8)" title="${date}: ${pct}%"></div>
```

**Cost**: $0 — pure SQL query on existing data.

---

## Gap 1 — Per-Conversation Satisfaction Score (Priority 4)

**Requirement**: "based on user prompt and LLM response, how satisfied is user"

**What exists**: Aggregate sentiment (% positive/neutral/negative). Today showed 100% neutral — you can't tell which specific users were satisfied.

**What to build**: Add `satisfactionScore` (1-5) to the existing `BatchAnalysisSchema` in `scripts/conversion-analysis/types.ts`. Each conversation gets scored on how likely the user got what they wanted, inferred from the LLM response quality and any follow-up signals.

**Files to modify**:
- `scripts/conversion-analysis/types.ts` — add `satisfactionScore` to `BatchAnalysisSchema` per conversation
- `scripts/conversion-analysis/ai-analysis.ts` — update batch prompt to also score satisfaction per conversation
- `scripts/conversion-analysis/report.ts` — show satisfaction distribution in markdown report
- `scripts/combined-report/html.ts` — show satisfaction distribution alongside sentiment

**Note**: This adds ~50-100 tokens per conversation to the existing Sonnet batch. Since Sonnet is already running, marginal cost is minimal.

**Cost**: ~$0.005/day additional on top of existing `analyze:conversion` cost.

---

## Implementation Notes for New Session

1. Read `docs/DAILY_ANALYTICS.md` first to understand existing scripts and file layout
2. Existing scripts to reuse:
   - `scripts/conversion-analysis/fetch-data.ts` — `fetchConversations()`, `computeStatistics()`
   - `scripts/conversion-analysis/ai-analysis.ts` — `runAnalysis()` pattern (batch + synthesis)
   - `scripts/conversion-analysis/types.ts` — Zod schema patterns with `jsonCoerce`
   - `scripts/analysis-user-exclusions.ts` — `EXCLUDED_ANALYSIS_USER_IDS`, raja filter
3. All new scripts follow the same pattern: `types.ts` → `fetch-data.ts` → `ai-analysis.ts` → `store.ts` → `run.ts`
4. All data saved under `data/` (gitignored)
5. HTML report is generated by `scripts/combined-report/html.ts` — add new sections there
6. Combined report entry point is `scripts/combined-report/run.ts` — load new JSON files there
7. GitHub Actions workflow is at `../.github/workflows/daily-analytics.yml` (repo root, not UI dir)
8. Use `claude-haiku-4-5` for high-volume scoring (quality, churn), keep Sonnet for synthesis only
