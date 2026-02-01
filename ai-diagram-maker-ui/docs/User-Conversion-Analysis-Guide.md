# User Conversion Analysis Guide

## Overview

This guide explains how to analyze user conversation data to identify why free users aren't converting to paid plans. The goal is to extract actionable insights about bugs, feature gaps, and user frustrations that impact conversion rates.

## Data Extraction

### Main Query

Use the primary query in `sql-queries/user-conversion-analysis.sql` to extract comprehensive conversation data:

```bash
# Connect to your database and run the main query
# Export results to CSV for analysis
```

The main query provides:
- **User segmentation** (free vs paid)
- **Credit pressure indicators** (near limit, exceeded)
- **Conversation outcomes** (success, error, slow)
- **Engagement metrics** (total conversations, sequence)
- **Attribution data** (acquisition channel)

### Supplementary Queries

Uncomment and run the additional queries for focused analysis:

1. **Query 2**: Free User Summary (aggregated metrics per user)
2. **Query 3**: Error Pattern Analysis (most common errors)
3. **Query 4**: Feature Request Detection (capability questions)
4. **Query 5**: Conversion Cohort Comparison (free vs paid behavior)

## Analysis Framework

### 1. Credit System Analysis

**Objective**: Determine if credit limits are blocking conversions

**Key Metrics to Examine**:
- % of free users who hit 90%+ of credit limit
- Average conversations before hitting limit
- Correlation between "near limit" status and churn
- Credits used at time of last activity

**Questions to Answer**:
- Do users stop using the product right when they hit credit limits?
- What's the typical conversation count before credit exhaustion?
- Are credit limits too restrictive for demonstrating value?

**Action Items**:
- [ ] If >50% of users hit limits: Consider increasing free tier credits
- [ ] If users stop at 90% limit: Add prominent upgrade CTA when credits low
- [ ] If high-engagement users hit limits: Create targeted upgrade offers

---

### 2. Error & Reliability Analysis

**Objective**: Identify technical issues causing frustration

**Key Metrics to Examine**:
- Error rate (errors / total conversations)
- Most common error messages (Query 3)
- Average errors per user type (free vs paid)
- Correlation between errors and user churn

**Pattern Analysis**:

```sql
-- Look for users with high error rates who churned
SELECT * FROM [main_query_results]
WHERE user_type = 'FREE'
  AND total_errors > 2
  AND user_status = 'CHURNED'
ORDER BY total_errors DESC;
```

**Questions to Answer**:
- What's the error tolerance before users give up?
- Are certain error types causing immediate churn?
- Do errors disproportionately affect free users?

**Action Items**:
- [ ] Fix top 5 most common errors (Query 3)
- [ ] Improve error messages with actionable guidance
- [ ] Add retry mechanisms for transient errors
- [ ] Implement error recovery UI patterns

---

### 3. Performance Analysis

**Objective**: Identify if slow response times hurt engagement

**Key Metrics to Examine**:
- Average processing time by user type
- % of "slow" responses (>10 seconds)
- Correlation between slow responses and drop-off
- Processing time trends over user journey

**Pattern Analysis**:

```python
# Analyze processing time impact on engagement
import pandas as pd

df = pd.read_csv('conversation_data.csv')

# Group by processing time buckets
df['speed_bucket'] = pd.cut(df['processing_time_ms'], 
                             bins=[0, 3000, 7000, 10000, float('inf')],
                             labels=['fast', 'medium', 'slow', 'very_slow'])

# Compare engagement by speed
engagement_by_speed = df.groupby('speed_bucket').agg({
    'user_id': 'nunique',
    'conversation_sequence_num': 'max'
}).rename(columns={'user_id': 'users', 'conversation_sequence_num': 'max_conversations'})
```

**Questions to Answer**:
- Do users with slow responses have lower engagement?
- What's the acceptable latency threshold?
- Are slow responses concentrated in specific user segments?

**Action Items**:
- [ ] Optimize response time for >10s conversations
- [ ] Add streaming indicators to manage expectations
- [ ] Consider response time SLAs for paid vs free
- [ ] Cache frequently requested diagram patterns

---

### 4. Feature Gap Analysis

**Objective**: Identify missing features that users are requesting

**Key Metrics to Examine**:
- Feature request patterns (Query 4)
- Frequency of capability questions
- Prompts that resulted in errors (likely unsupported features)
- Comparison of requests between free vs paid users

**Pattern Analysis**:

```sql
-- Find most requested features by category
SELECT 
    request_type,
    COUNT(*) AS request_count,
    COUNT(DISTINCT user_id) AS unique_users,
    COUNT(CASE WHEN user_type = 'FREE' THEN 1 END) AS free_user_requests
FROM [feature_request_query]
GROUP BY request_type
ORDER BY request_count DESC;
```

**Common Request Categories**:
- **EXPORT_REQUEST**: Users want different export formats (PNG, PDF, etc.)
- **STYLING_REQUEST**: Users want more control over diagram appearance
- **COLLABORATION_REQUEST**: Users want to share diagrams with team
- **IMPORT_REQUEST**: Users want to import from other tools
- **CAPABILITY_QUESTION**: Users unsure what the tool can do

**Action Items**:
- [ ] Prioritize top 3 most-requested features
- [ ] Create documentation for misunderstood existing features
- [ ] Add feature discovery onboarding
- [ ] Implement missing export formats

---

### 5. Engagement Pattern Analysis

**Objective**: Understand drop-off points and engagement thresholds

**Key Metrics to Examine**:
- Average conversations before churn (by user type)
- "Aha moment" threshold (conversations at which users convert)
- Time between conversations (engagement velocity)
- Drop-off points in user journey

**Pattern Analysis**:

```python
# Identify conversion threshold
import pandas as pd

df = pd.read_csv('conversation_data.csv')

# Find the conversation count where users typically convert
paid_users = df[df['user_type'] == 'PAID']
conversion_threshold = paid_users.groupby('user_id')['conversation_sequence_num'].max().median()

print(f"Median conversations before conversion: {conversion_threshold}")

# Compare to free users who churned
churned_free = df[(df['user_type'] == 'FREE') & (df['user_status'] == 'CHURNED')]
churn_threshold = churned_free.groupby('user_id')['conversation_sequence_num'].max().median()

print(f"Median conversations before churn (free): {churn_threshold}")
```

**Questions to Answer**:
- How many conversations does it take for users to see value?
- At what point do free users typically give up?
- Is there an optimal time to show upgrade prompts?

**Action Items**:
- [ ] Accelerate time-to-value (reduce conversations to "aha moment")
- [ ] Add upgrade CTAs at optimal engagement point
- [ ] Create re-engagement campaigns for dormant users
- [ ] Gamify early user journey to increase engagement

---

### 6. Onboarding & User Intent Analysis

**Objective**: Understand if user expectations match product capabilities

**Key Metrics to Examine**:
- Conversion rate by user role (developer, designer, PM, etc.)
- Conversion rate by user goal
- Onboarding completion rate
- First conversation topics by role

**Pattern Analysis**:

```sql
-- Conversion rate by user role
SELECT 
    user_role,
    COUNT(*) AS total_users,
    COUNT(CASE WHEN user_type = 'PAID' THEN 1 END) AS paid_users,
    ROUND(COUNT(CASE WHEN user_type = 'PAID' THEN 1 END)::numeric / COUNT(*) * 100, 2) AS conversion_rate
FROM [main_query_results]
GROUP BY user_role
ORDER BY conversion_rate DESC;
```

**Questions to Answer**:
- Which user segments convert best?
- Are certain use cases underserved?
- Does onboarding set correct expectations?

**Action Items**:
- [ ] Tailor onboarding by user role
- [ ] Create role-specific templates
- [ ] Add use case examples during signup
- [ ] Improve messaging for low-converting segments

---

### 7. Sentiment Analysis (Manual)

**Objective**: Identify user frustration in prompts

**Manual Review Process**:

1. **Export prompts with high error rates**:
```sql
SELECT user_prompt, llm_response, error_message
FROM [main_query_results]
WHERE conversation_outcome = 'ERROR'
ORDER BY conversation_date DESC
LIMIT 100;
```

2. **Look for frustration indicators**:
   - Repeated similar prompts (user struggling)
   - Questions about limitations ("can I", "does it support")
   - Apologies or confusion in prompts
   - Short, terse prompts (giving up)

3. **Categorize frustration themes**:
   - Technical limitations
   - Unclear error messages
   - Missing features
   - Performance issues
   - Confusing UX

**Action Items**:
- [ ] Create FAQ for common frustrations
- [ ] Improve in-app guidance
- [ ] Add contextual help tooltips
- [ ] Implement proactive error prevention

---

### 8. Conversion Cohort Comparison

**Objective**: Identify behavioral differences between converters and non-converters

**Key Metrics to Examine** (Query 5):
- Average conversations (paid vs free)
- Error tolerance (avg errors per type)
- Engagement velocity (days active)
- Feature usage patterns

**Pattern Analysis**:

```python
# Statistical comparison
from scipy import stats

free_users = df[df['user_type'] == 'FREE']['total_conversations']
paid_users = df[df['user_type'] == 'PAID']['total_conversations']

t_stat, p_value = stats.ttest_ind(free_users, paid_users)
print(f"Conversation difference significance: p={p_value}")
```

**Questions to Answer**:
- Do paid users have lower error rates?
- Do converters use the product differently?
- What early signals predict conversion?

**Action Items**:
- [ ] Identify "power user" behaviors to encourage
- [ ] Create conversion prediction model
- [ ] Personalize upgrade offers based on behavior
- [ ] A/B test interventions on high-potential users

---

## Data Analysis Workflow

### Step 1: Export Data

```bash
# Run main query and export to CSV
psql $DATABASE_URL -c "COPY ([your query]) TO STDOUT WITH CSV HEADER" > conversation_data.csv
```

### Step 2: Load into Analysis Tool

**Option A: Python (Pandas)**:
```python
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

df = pd.read_csv('conversation_data.csv')
```

**Option B: Google Sheets / Excel**:
- Import CSV
- Create pivot tables
- Use built-in analysis tools

**Option C: Jupyter Notebook**:
- Load data with pandas
- Perform statistical analysis
- Create visualizations

### Step 3: Run Analysis Scripts

Create focused analysis scripts for each area:

```python
# Example: Credit limit impact analysis
def analyze_credit_impact(df):
    """Analyze correlation between credit status and churn"""
    
    # Filter free users only
    free_users = df[df['user_type'] == 'FREE']
    
    # Group by credit status
    credit_analysis = free_users.groupby('credit_status').agg({
        'user_id': 'nunique',
        'total_conversations': 'mean',
        'days_since_last_activity': 'mean'
    })
    
    print("Credit Status Impact on Engagement:")
    print(credit_analysis)
    
    # Visualize
    plt.figure(figsize=(10, 6))
    credit_analysis['total_conversations'].plot(kind='bar')
    plt.title('Average Conversations by Credit Status')
    plt.ylabel('Avg Conversations')
    plt.xlabel('Credit Status')
    plt.tight_layout()
    plt.show()
    
analyze_credit_impact(df)
```

### Step 4: Generate Insights Report

Create a structured report with:

1. **Executive Summary**: Top 3-5 findings
2. **Quantitative Analysis**: Key metrics and trends
3. **Qualitative Analysis**: User sentiment themes
4. **Prioritized Action Items**: Bugs and features ranked by impact

---

## Output: Prioritized Action Plan

### Bug Fixes (Immediate Impact)

**Priority 1: Critical Blockers**
- [ ] Fix error: [most common error from Query 3]
- [ ] Optimize slow API calls (>10s response time)
- [ ] Fix credit calculation issues causing premature limit hits

**Priority 2: User Experience Issues**
- [ ] Improve error message clarity
- [ ] Add retry mechanisms for transient failures
- [ ] Fix mobile responsiveness issues (if in prompts)

**Priority 3: Quality of Life**
- [ ] Reduce latency for common operations
- [ ] Add loading states and progress indicators
- [ ] Improve auto-save reliability

### Feature Additions (Conversion Drivers)

**High Impact (Build First)**
- [ ] [Most requested export format]
- [ ] [Most requested styling capability]
- [ ] [Most requested collaboration feature]

**Medium Impact (Build Next)**
- [ ] Enhanced templates for common use cases
- [ ] Diagram sharing and embedding
- [ ] Better onboarding for [low-converting user role]

**Low Impact (Consider)**
- [ ] Advanced customization options
- [ ] Integration with specific tools
- [ ] Premium themes and layouts

### Product/Marketing Improvements

**Conversion Optimization**
- [ ] Add upgrade CTA at conversation #[conversion threshold]
- [ ] Show credit usage prominently before limit
- [ ] Create re-engagement email for dormant users
- [ ] A/B test credit limit increase

**User Education**
- [ ] Create video tutorials for common use cases
- [ ] Add in-app contextual help
- [ ] Improve feature discovery
- [ ] Add example gallery

**Messaging & Positioning**
- [ ] Clarify value prop for [low-converting role]
- [ ] Highlight differentiators vs competitors
- [ ] Add social proof (testimonials, case studies)
- [ ] Create role-specific landing pages

---

## Success Metrics

After implementing changes, track:

- **Conversion Rate**: % free users → paid (target: +X%)
- **Time to Conversion**: Days from signup to upgrade (target: -X%)
- **Engagement Rate**: Avg conversations per user (target: +X%)
- **Error Rate**: Errors per conversation (target: -X%)
- **Churn Rate**: % users inactive >30 days (target: -X%)
- **Credit Exhaustion Rate**: % users hitting limits (target: maintain value perception)

---

## Next Steps

1. **Run the main SQL query** and export results
2. **Load data** into your preferred analysis tool
3. **Follow analysis framework** sections 1-8
4. **Document findings** in a structured report
5. **Prioritize action items** based on impact/effort
6. **Implement top priority fixes** (bugs first)
7. **A/B test feature additions** before full rollout
8. **Monitor success metrics** weekly
9. **Iterate** based on results

---

## Tools & Resources

**Data Analysis**:
- Python: pandas, matplotlib, seaborn
- Jupyter Notebook: Interactive analysis
- Google Sheets: Quick pivot tables

**Sentiment Analysis**:
- Manual review (most accurate for small datasets)
- TextBlob / VADER: Automated sentiment scoring
- Claude/GPT: Batch prompt analysis for themes

**Visualization**:
- Tableau / Power BI: Interactive dashboards
- matplotlib / seaborn: Python visualizations
- Google Data Studio: Shareable reports

**Statistical Testing**:
- scipy.stats: t-tests, chi-square
- statsmodels: Regression analysis
- A/B testing calculators: Sample size, significance

---

## Example Analysis Report Template

```markdown
# User Conversion Analysis Report
Date: [Date]
Analyzed Period: [Start Date] - [End Date]
Total Users Analyzed: [N]

## Executive Summary
1. [Key Finding 1]
2. [Key Finding 2]
3. [Key Finding 3]

## Key Metrics
- Free Users: [N] | Paid Users: [N]
- Overall Conversion Rate: [X%]
- Average Conversations (Free): [N] | (Paid): [N]
- Error Rate (Free): [X%] | (Paid): [X%]

## Critical Issues Identified
### Issue 1: [Title]
- **Impact**: [High/Medium/Low]
- **Frequency**: [N occurrences]
- **Affected Users**: [N users]
- **Evidence**: [Data/quotes]
- **Recommended Action**: [Action item]

[Repeat for each issue]

## Prioritized Action Plan
[See format above]

## Appendix: Data Tables
[Include supporting data]
```
