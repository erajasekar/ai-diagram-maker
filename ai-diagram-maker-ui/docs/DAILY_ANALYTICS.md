# Daily Analytics System

Automated daily reporting pipeline for understanding user behavior, conversion, and product health.

## What It Does

Runs every day via GitHub Actions and produces a single HTML report combining:
- **Pure SQL metrics**: DAU, new vs returning users, credits used, upgrade candidates, conversion rate
- **LLM analysis**: Sentiment, bugs, feature requests, conversion barriers, action items (from free-user conversations)

## npm Scripts

```bash
# Run individually (all default to yesterday)
npm run analyze:daily-metrics                        # pure SQL, ~1s
npm run analyze:conversion                           # LLM analysis, ~2-3 min
npm run generate:daily-report                        # combines both → HTML + Supabase

# With options
npm run analyze:daily-metrics -- --date 2026-03-28
npm run analyze:daily-metrics -- --window 14         # 14-day conversion window (default: 7)
npm run analyze:conversion -- --date 2026-03-28
npm run analyze:conversion -- --dry-run              # stats only, skip LLM
npm run generate:daily-report -- --date 2026-03-28
npm run generate:daily-report -- --dry-run           # HTML only, skip Supabase

# View the latest report
open data/reports/$(date -u -v-1d +%Y-%m-%d)-daily.html
```

## Viewing Reports

**Local HTML** (generated under `reports/`):
```bash
open reports/2026-03-29-daily.html
```

**GitHub Actions artifact** (downloadable from Actions UI):
1. Go to your repo → Actions → Daily Analytics → latest run
2. Scroll to Artifacts → download `daily-analytics-<run-id>`
3. Unzip and open the HTML file in a browser

**Supabase** (for trend queries):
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

The workflow runs daily at 6am UTC. Before it can run, add these two secrets:

1. Go to your repo → Settings → Secrets and variables → Actions → New repository secret
2. Add:
   - `DATABASE_URL` — copy from `.env.local`
   - `ANTHROPIC_API_KEY` — copy from `.env.local`

**Manual trigger** (useful for backfilling):
1. Go to Actions → Daily Analytics → Run workflow
2. Optionally set a specific date, conversion window, or dry-run mode

## Output Files

| Path | Description |
|------|-------------|
| `data/reports/YYYY-MM-DD-daily.html` | Combined HTML report (open in browser, gitignored) |
| `data/daily-metrics/YYYY-MM-DD.json` | Raw daily metrics JSON |
| `data/conversion-analysis/YYYY-MM-DD/results/analysis.json` | LLM analysis JSON |
| `data/conversion-analysis/YYYY-MM-DD/results/report.md` | Conversion analysis markdown |
| `data/conversion-analysis/index.json` | Trend index across all runs |

Note: `data/` is gitignored (may contain user prompts/PII). `reports/` is also gitignored.

## Key Metrics Explained

| Metric | Where | What to watch for |
|--------|-------|-------------------|
| Conversion rate | Conversion section | Goal: 10%. Window configurable (default 7d). |
| At credit limit | Credits section | These users can't create diagrams — highest upgrade intent |
| Churn candidates | Conversion section | Free users active 7-14d ago, silent since — re-engage or study |
| Avg revisions/diagram | Diagram Health | >3 = user struggling to get the diagram they want |
| Compile error rate | Diagram Health | High % = AI generating broken D2 code |
| One-time user rate | Analysis section | High % = users not finding value on first visit |
| Engagement ratio | Analysis section | Paid ÷ free avg conversations — shows value gap |

## Schema Additions

Two new tables were added (`prisma/migrations/20260330020409_add_user_event_daily_analytics`):

**`UserEvent`** — for future conversion funnel tracking (Phase 2):
- `eventType`: `plan_view` | `credit_limit_hit` | `upgrade_click`
- Not yet populated — requires adding tracking calls in the Next.js app

**`DailyAnalyticsReport`** — stores each day's report in Supabase:
- `reportDate` + `reportType` unique constraint (safe to re-run)
- `metricsJson` + `analysisJson` + `htmlReport` — full data for trend queries

## Running a Migration on a New Environment

```bash
set -a && source .env.local && set +a && npx prisma migrate deploy
```

## Cost Estimate

With 10-30 DAU using `claude-sonnet-4-5` for LLM analysis:
- ~10 conversations/day × 2 passes (batch + synthesis) ≈ **$0.05–0.15/day**
- Pure SQL metrics step: **free**
- GitHub Actions: **free** (public repo or within free tier minutes)
