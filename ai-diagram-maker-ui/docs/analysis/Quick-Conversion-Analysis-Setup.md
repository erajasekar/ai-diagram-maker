# Quick Conversion Analysis Setup

## Overview

This guide helps you quickly extract and analyze user conversation data to identify conversion blockers, bugs, and feature gaps.

## Step 1: Extract Data from Database

### Connect to your database:

```bash
# Option A: Use your DATABASE_URL from .env
export DATABASE_URL="your-supabase-connection-string"

# Option B: Use Supabase CLI
supabase db connect
```

### Run the extraction query:

```bash
# Export main query results to CSV
psql $DATABASE_URL -c "COPY (
    $(cat sql-queries/user-conversion-analysis.sql | sed -n '1,/-- ===/p')
) TO STDOUT WITH CSV HEADER" > data/conversation_data.csv
```

**Alternative**: Connect via database GUI (TablePlus, DBeaver, etc.) and copy/paste the query from `sql-queries/user-conversion-analysis.sql`

## Step 2: Analyze the Data

### Quick automated analysis:

```bash
# Create data directory if needed
mkdir -p data

# Run the analysis script
python scripts/analyze-user-conversion.py data/conversation_data.csv
```

The script will output:
- ✅ Credit limit impact analysis
- ✅ Error pattern detection
- ✅ Performance metrics
- ✅ Engagement patterns
- ✅ Feature request detection
- ✅ Conversion cohort comparison
- ✅ Prioritized action items

Results saved to: `analysis_results.json`

## Step 3: Deep Dive Analysis

For more detailed analysis, see: [`docs/User-Conversion-Analysis-Guide.md`](./User-Conversion-Analysis-Guide.md)

### Run supplementary queries:

The main SQL file contains 5 queries:
1. **Main Query**: Comprehensive conversation data (already extracted)
2. **Query 2**: Free User Summary (aggregated)
3. **Query 3**: Error Pattern Analysis
4. **Query 4**: Feature Request Detection
5. **Query 5**: Conversion Cohort Comparison

To run supplementary queries, uncomment them in the SQL file and run:

```bash
# Extract Query 2: Free User Summary
psql $DATABASE_URL -c "COPY (
    [paste Query 2 here]
) TO STDOUT WITH CSV HEADER" > data/free_user_summary.csv

# Repeat for other queries as needed
```

## Step 4: Generate Action Plan

Based on the analysis, create a prioritized action plan:

### Example Output from Analysis Script:

```
PRIORITIZED ACTION ITEMS
=========================================

CRITICAL Priority:
   🔴 Increase free tier credits - 35% users hitting limits
   🔴 Fix top 3 most common errors - error rate exceeds 12%

HIGH Priority:
   🟡 Improve error handling - 24 users experienced 3+ errors
   🟡 Optimize API response time - 18% responses >10 seconds

MEDIUM Priority:
   🟢 Add export formats (PDF, PNG) - frequently requested
   🟢 Add styling/customization options - users want more control
```

## Common Issues & Solutions

### Issue: "COPY command not supported"

**Solution**: Use `\copy` instead (lowercase, works in psql client):

```bash
psql $DATABASE_URL -c "\copy (SELECT * FROM ...) TO 'output.csv' WITH CSV HEADER"
```

### Issue: "Permission denied"

**Solution**: Export to stdout and redirect:

```bash
psql $DATABASE_URL -c "SELECT * FROM ... " --csv > output.csv
```

### Issue: Python dependencies missing

**Solution**: Install pandas:

```bash
pip install pandas numpy
```

## Files Created

### SQL Queries
- `sql-queries/user-conversion-analysis.sql` - Main extraction queries
  - Main query: Comprehensive conversation data with user context
  - Query 2: Aggregated free user metrics
  - Query 3: Error pattern analysis
  - Query 4: Feature request detection
  - Query 5: Cohort comparison (free vs paid)

### Documentation
- `docs/User-Conversion-Analysis-Guide.md` - Comprehensive analysis framework
  - 8 analysis areas with specific metrics to examine
  - Python code examples for custom analysis
  - Report templates and visualization guides

### Scripts
- `scripts/analyze-user-conversion.py` - Automated analysis tool
  - Credit limit impact
  - Error patterns
  - Performance metrics
  - Engagement analysis
  - Feature requests
  - Action item prioritization

## Quick Analysis Commands

```bash
# 1. Extract data
psql $DATABASE_URL -f sql-queries/user-conversion-analysis.sql --csv > data/conversations.csv

# 2. Analyze
python scripts/analyze-user-conversion.py data/conversations.csv

# 3. Review results
cat analysis_results.json

# 4. Open in Jupyter for deeper analysis
jupyter notebook
```

## Next Steps

1. ✅ Run data extraction
2. ✅ Run automated analysis script
3. 📊 Review prioritized action items
4. 🐛 Fix critical bugs identified
5. ⭐ Implement high-impact features
6. 📈 Monitor conversion rate improvements
7. 🔁 Iterate monthly

## Example Timeline

**Week 1**:
- Extract and analyze data
- Identify top 3 critical issues
- Create detailed bug tickets

**Week 2-3**:
- Fix critical bugs
- Optimize performance issues
- Improve error messages

**Week 4**:
- Implement highest-impact feature
- A/B test with subset of users

**Week 5+**:
- Monitor metrics
- Iterate based on results
- Re-run analysis monthly

## Success Metrics to Track

After implementing changes:

| Metric | Baseline | Target | Current |
|--------|----------|--------|---------|
| Conversion Rate | ___% | ___% | ___% |
| Error Rate | ___% | ___% | ___% |
| Avg Conversations (Free) | ___ | ___ | ___ |
| Credit Exhaustion Rate | ___% | ___% | ___% |
| One-Time User Rate | ___% | ___% | ___% |

## Resources

- **Full Analysis Guide**: `docs/User-Conversion-Analysis-Guide.md`
- **SQL Queries**: `sql-queries/user-conversion-analysis.sql`
- **Python Script**: `scripts/analyze-user-conversion.py`
- **Database Schema**: `prisma/schema.prisma`

## Questions?

Common analysis questions:

1. **"Why are free users not converting?"**
   - Check credit exhaustion rate
   - Review error patterns
   - Analyze engagement drop-off points

2. **"What features should we build?"**
   - Run Query 4 (feature requests)
   - Look for repeated capability questions
   - Compare free vs paid feature usage

3. **"Are users frustrated?"**
   - Check error rates and messages
   - Review slow response rates
   - Look for repeated similar prompts (struggling)

4. **"When should we show upgrade prompts?"**
   - Find median conversations before conversion (paid users)
   - Identify "aha moment" threshold
   - Test CTA at 75% of credit limit

---

**Pro Tip**: Run this analysis monthly to track improvements and identify new issues as they emerge.
