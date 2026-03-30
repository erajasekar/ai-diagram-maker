# Daily Analytics System

Automated daily reporting pipeline for understanding user behavior, conversion, and product health.

## What It Does

Runs every day via GitHub Actions and produces a single HTML report combining:
- **Pure SQL metrics**: DAU, new vs returning users, credits used, upgrade candidates, conversion rate
- **LLM analysis**: Sentiment, bugs, feature requests, conversion barriers, action items (from free-user conversations)

## npm Scripts

```bash
# Step 1 — pure SQL metrics (~1s)
npm run analyze:daily-metrics
npm run analyze:daily-metrics -- --date 2026-03-28        # specific date
npm run analyze:daily-metrics -- --days 2                 # cover last 2 days (match cron frequency)
npm run analyze:daily-metrics -- --days 2 --date 2026-03-28  # 2 days ending on specific date
npm run analyze:daily-metrics -- --window 14              # 14-day conversion window (default: 7)
npm run analyze:daily-metrics -- --dry-run                # print results, skip saving

# Step 2 — LLM conversation analysis (~2-3 min)
npm run analyze:conversion
npm run analyze:conversion -- --date 2026-03-28
npm run analyze:conversion -- --days 2                    # cover last 2 days
npm run analyze:conversion -- --dry-run                   # stats only, skip LLM

# Step 3 — combine into HTML + save to Supabase
npm run generate:daily-report
npm run generate:daily-report -- --date 2026-03-28
npm run generate:daily-report -- --dry-run                # HTML only, skip Supabase

# Download all reports from Supabase to local
npm run download:reports                                   # download all
npm run download:reports -- --limit 10                    # last 10 only
npm run download:reports -- --open                        # download + open index in browser
```

## Viewing Reports

**Download and browse locally** (recommended):
```bash
npm run download:reports -- --open
```
Opens `data/reports/index.html` — a table listing all reports with key metrics. Click any date to open the full HTML report.

**Open a specific report directly:**
```bash
open data/reports/2026-03-29-daily.html

# Latest report (Mac)
open data/reports/$(date -u -v-1d +%Y-%m-%d)-daily.html
```

**GitHub Actions artifact** (if not downloaded yet):
1. Go to your repo → Actions → Daily Analytics → latest run
2. Scroll to Artifacts → download `daily-analytics-<run-id>`
3. Unzip, then run `npm run download:reports -- --open` to sync from Supabase

**Query Supabase directly:**
```sql
-- Latest reports
SELECT report_date, metrics_json, created_at
FROM "DailyAnalyticsReport"
ORDER BY report_date DESC
LIMIT 10;

-- Conversion rate over time
SELECT
  report_date,
  (metrics_json->'conversion'->>'conversionRate')::decimal AS conversion_rate,
  (metrics_json->'conversion'->>'churnCandidates')::int    AS churn_candidates,
  (metrics_json->'userActivity'->>'dau')::int              AS dau
FROM "DailyAnalyticsReport"
ORDER BY report_date DESC;

-- Users at credit limit trend
SELECT
  report_date,
  jsonb_array_length(metrics_json->'creditMetrics'->'usersAtCreditLimit') AS at_limit_count
FROM "DailyAnalyticsReport"
ORDER BY report_date DESC;
```

## GitHub Actions Setup

The workflow (`.github/workflows/daily-analytics.yml`) runs daily at 6am UTC.

**Required secrets** — add at repo → Settings → Secrets and variables → Actions:
- `DATABASE_URL` — Prisma Accelerate URL from `.env.local`
- `ANTHROPIC_API_KEY` — from `.env.local`

**Note:** The scheduled trigger only fires on the default branch (`main`). The manual trigger works from any branch.

**Manual trigger** (useful for backfilling or testing):
1. Go to Actions → Daily Analytics → Run workflow
2. Optional inputs:
   - `date` — specific date to analyze (YYYY-MM-DD), defaults to yesterday
   - `conversion_window` — conversion rate window in days, defaults to 7
   - `dry_run` — set to `true` to skip Supabase save

## Changing Run Frequency

To run every 2 days instead of daily:

1. Update the cron in `.github/workflows/daily-analytics.yml`:
```yaml
- cron: '0 6 */2 * *'   # every other day (days 1, 3, 5... of the month)
```

2. Pass `--days 2` to both metric scripts in the workflow so queries cover the full 2-day period:
```yaml
npm run analyze:daily-metrics -- --days 2
npm run analyze:conversion -- --days 2
```

**Important:** GitHub Actions cron is a fixed clock schedule, not an interval from the last run. If a run fails it does not catch up — it waits for the next scheduled time.

## Output Files (all under `data/`, gitignored)

| Path | Description |
|------|-------------|
| `data/reports/index.html` | Browsable index of all downloaded reports |
| `data/reports/YYYY-MM-DD-daily.html` | Full combined HTML report |
| `data/daily-metrics/YYYY-MM-DD.json` | Raw daily metrics JSON |
| `data/conversion-analysis/YYYY-MM-DD/results/analysis.json` | LLM analysis JSON |
| `data/conversion-analysis/YYYY-MM-DD/results/report.md` | Conversion analysis markdown |
| `data/conversion-analysis/index.json` | Trend index across all runs |

## Key Metrics Explained

| Metric | Where | What to watch for |
|--------|-------|-------------------|
| Conversion rate | Conversion section | Goal: 10%. Window configurable via `--window` (default 7d). |
| At credit limit | Credits section | Users at ≥90% usage — can't create more diagrams, highest upgrade intent |
| Churn candidates | Conversion section | Free users active 7-14d ago, silent since — re-engage or study why |
| Avg revisions/diagram | Diagram Health | >3 = user struggling to get the diagram they want |
| Compile error rate | Diagram Health | High % = AI generating broken D2 code |
| One-time user rate | Analysis section | High % = users not finding value on first visit |
| Engagement ratio | Analysis section | Paid ÷ free avg conversations — shows value of paid plan |

## Schema Additions

Two new Prisma models (`prisma/migrations/20260330020409_add_user_event_daily_analytics`):

**`UserEvent`** — conversion funnel event tracking (not yet populated, Phase 2):
- `eventType`: `plan_view` | `credit_limit_hit` | `upgrade_click`

**`DailyAnalyticsReport`** — stores each report in Supabase:
- Unique per `(reportDate, reportType)` — safe to re-run, upserts in place
- `metricsJson` + `analysisJson` + `htmlReport` (full HTML as text)

## Running Migrations on a New Environment

```bash
set -a && source .env.local && set +a && npx prisma migrate deploy
```

## Cost Estimate

With 10-30 DAU using `claude-sonnet-4-5` for LLM analysis:
- ~10-30 conversations/day × 2 LLM passes ≈ **$0.05–0.15/day**
- Pure SQL metrics step: **free**
- GitHub Actions: **free** (within free tier minutes)
- Supabase storage: ~50KB/report × 365 days ≈ **~18MB/year** (well within 500MB free tier)
