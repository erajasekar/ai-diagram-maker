#!/usr/bin/env python3
"""
User Conversion Analysis Script

This script analyzes exported conversation data to identify:
- Why free users aren't converting to paid
- User pain points and frustrations
- Bugs and features to prioritize

Usage:
    python scripts/analyze-user-conversion.py <csv_file>

Example:
    python scripts/analyze-user-conversion.py data/conversation_data.csv
"""

import sys
import pandas as pd
import numpy as np
from datetime import datetime
from collections import Counter
import json

def load_data(csv_path):
    """Load conversation data from CSV"""
    try:
        df = pd.read_csv(csv_path)
        print(f"✓ Loaded {len(df)} conversation records")
        print(f"✓ Unique users: {df['user_id'].nunique()}")
        return df
    except Exception as e:
        print(f"✗ Error loading CSV: {e}")
        sys.exit(1)

def analyze_credit_impact(df):
    """Analyze how credit limits affect user behavior"""
    print("\n" + "="*60)
    print("CREDIT LIMIT IMPACT ANALYSIS")
    print("="*60)
    
    free_users = df[df['user_type'] == 'FREE'].copy()
    
    if len(free_users) == 0:
        print("\nNo free users found in dataset")
        return {
            'near_limit_pct': 0,
            'exceeded_pct': 0
        }
    
    # Group by credit status
    credit_analysis = free_users.groupby('credit_status').agg({
        'user_id': 'nunique',
        'total_conversations': 'mean',
        'credits_remaining': 'mean'
    }).round(2)
    
    print("\nUser Distribution by Credit Status:")
    print(credit_analysis)
    
    # Calculate users hitting limits
    total_free_users = free_users['user_id'].nunique()
    near_limit = free_users[free_users['credit_status'] == 'NEAR_LIMIT']['user_id'].nunique()
    exceeded = free_users[free_users['credit_status'] == 'EXCEEDED']['user_id'].nunique()
    
    print(f"\n📊 Credit Pressure:")
    print(f"   - Users near limit (>90%): {near_limit} ({near_limit/total_free_users*100:.1f}%)")
    print(f"   - Users exceeded limit: {exceeded} ({exceeded/total_free_users*100:.1f}%)")
    
    if near_limit / total_free_users > 0.3:
        print("\n⚠️  WARNING: >30% of free users are hitting credit limits!")
        print("   💡 Consider: Increasing free tier credits or adding clear upgrade path")
    
    return {
        'near_limit_pct': near_limit/total_free_users*100,
        'exceeded_pct': exceeded/total_free_users*100
    }

def analyze_errors(df):
    """Analyze error patterns and their impact"""
    print("\n" + "="*60)
    print("ERROR PATTERN ANALYSIS")
    print("="*60)
    
    # Overall error rate
    total_conversations = len(df)
    error_conversations = len(df[df['conversation_outcome'] == 'ERROR'])
    error_rate = error_conversations / total_conversations * 100
    
    print(f"\n📊 Overall Error Rate: {error_rate:.2f}%")
    print(f"   - Total errors: {error_conversations}")
    print(f"   - Total conversations: {total_conversations}")
    
    # Error rate by user type
    error_by_type = df.groupby('user_type')['conversation_outcome'].apply(
        lambda x: (x == 'ERROR').sum() / len(x) * 100
    ).round(2)
    
    print("\n📊 Error Rate by User Type:")
    for user_type, rate in error_by_type.items():
        print(f"   - {user_type}: {rate:.2f}%")
    
    # Most common errors
    errors_df = df[df['conversation_outcome'] == 'ERROR'].copy()
    if len(errors_df) > 0:
        print("\n🐛 Most Common Errors:")
        error_counts = errors_df['error_message'].value_counts().head(10)
        for i, (error, count) in enumerate(error_counts.items(), 1):
            error_preview = str(error)[:80] + "..." if len(str(error)) > 80 else str(error)
            affected_users = errors_df[errors_df['error_message'] == error]['user_id'].nunique()
            print(f"   {i}. [{count}x, {affected_users} users] {error_preview}")
    
    # Users with high error rates
    user_errors = df.groupby('user_id').agg({
        'conversation_outcome': lambda x: (x == 'ERROR').sum(),
        'user_type': 'first'
    }).rename(columns={'conversation_outcome': 'error_count'})
    
    high_error_users = user_errors[user_errors['error_count'] >= 3]
    print(f"\n⚠️  Users with 3+ Errors: {len(high_error_users)}")
    
    if error_rate > 10:
        print("\n🚨 CRITICAL: Error rate exceeds 10%!")
        print("   💡 Priority: Fix top 3 most common errors immediately")
    
    return {
        'overall_error_rate': error_rate,
        'high_error_users': len(high_error_users)
    }

def analyze_performance(df):
    """Analyze response time and performance issues"""
    print("\n" + "="*60)
    print("PERFORMANCE ANALYSIS")
    print("="*60)
    
    # Processing time stats
    avg_time = df['processing_time_ms'].mean()
    median_time = df['processing_time_ms'].median()
    p95_time = df['processing_time_ms'].quantile(0.95)
    
    print(f"\n⏱️  Response Time Statistics:")
    print(f"   - Average: {avg_time:.0f}ms")
    print(f"   - Median: {median_time:.0f}ms")
    print(f"   - 95th percentile: {p95_time:.0f}ms")
    
    # Slow response analysis
    slow_responses = len(df[df['conversation_outcome'] == 'SLOW'])
    slow_pct = slow_responses / len(df) * 100
    
    print(f"\n🐌 Slow Responses (>10s): {slow_responses} ({slow_pct:.1f}%)")
    
    # Performance by user type
    perf_by_type = df.groupby('user_type')['processing_time_ms'].agg(['mean', 'median']).round(0)
    print("\n📊 Performance by User Type:")
    print(perf_by_type)
    
    if p95_time > 10000:
        print("\n⚠️  WARNING: 95th percentile exceeds 10 seconds")
        print("   💡 Consider: API optimization, caching, or async processing")
    
    return {
        'avg_time_ms': avg_time,
        'slow_response_pct': slow_pct
    }

def analyze_engagement(df):
    """Analyze user engagement patterns"""
    print("\n" + "="*60)
    print("ENGAGEMENT PATTERN ANALYSIS")
    print("="*60)
    
    # Calculate per-user metrics
    user_metrics = df.groupby(['user_id', 'user_type']).agg({
        'conversation_id': 'count',
        'days_since_signup': 'max'
    }).rename(columns={
        'conversation_id': 'total_conversations',
        'days_since_signup': 'days_active'
    }).reset_index()
    
    # Engagement by user type
    engagement_stats = user_metrics.groupby('user_type').agg({
        'total_conversations': ['mean', 'median'],
        'days_active': ['mean', 'median']
    }).round(2)
    
    print("\n📊 Engagement Metrics by User Type:")
    print(engagement_stats)
    
    # Engagement levels
    def categorize_engagement(count):
        if count == 1:
            return 'ONE_TIME'
        elif count <= 5:
            return 'LOW'
        elif count <= 20:
            return 'MEDIUM'
        else:
            return 'HIGH'
    
    user_metrics['engagement_level'] = user_metrics['total_conversations'].apply(categorize_engagement)
    
    engagement_dist = user_metrics.groupby(['user_type', 'engagement_level']).size().unstack(fill_value=0)
    print("\n📊 Engagement Distribution:")
    print(engagement_dist)
    
    # One-time users analysis
    free_users = user_metrics[user_metrics['user_type'] == 'FREE']
    if len(free_users) > 0:
        one_time_users = len(free_users[free_users['total_conversations'] == 1])
        one_time_pct = one_time_users / len(free_users) * 100
        
        print(f"\n🚪 One-Time Free Users: {one_time_users} ({one_time_pct:.1f}%)")
        
        if one_time_pct > 40:
            print("\n⚠️  WARNING: High one-time user rate!")
            print("   💡 Consider: Improve onboarding, reduce time-to-value, add examples")
    else:
        print(f"\n🚪 One-Time Free Users: N/A (no free users in dataset)")
        one_time_pct = 0
    
    return {
        'one_time_user_pct': one_time_pct,
        'avg_conversations_free': user_metrics[user_metrics['user_type'] == 'FREE']['total_conversations'].mean()
    }

def analyze_feature_requests(df):
    """Detect feature requests and capability questions"""
    print("\n" + "="*60)
    print("FEATURE REQUEST DETECTION")
    print("="*60)
    
    # Define patterns
    patterns = {
        'CAPABILITY': ['can you', 'can i', 'is it possible', 'does it support'],
        'HOW_TO': ['how do i', 'how to', 'how can'],
        'NEED': ['i want', 'i need', 'i wish'],
        'EXPORT': ['export', 'download', 'save as'],
        'IMPORT': ['import', 'upload', 'load'],
        'SHARE': ['share', 'collaborate', 'team'],
        'STYLE': ['style', 'color', 'theme', 'customize'],
    }
    
    # Count pattern matches
    pattern_counts = {}
    for category, keywords in patterns.items():
        count = 0
        for keyword in keywords:
            count += df['user_prompt'].str.lower().str.contains(keyword, na=False).sum()
        pattern_counts[category] = count
    
    print("\n🔍 Feature Request Patterns:")
    for category, count in sorted(pattern_counts.items(), key=lambda x: x[1], reverse=True):
        if count > 0:
            print(f"   - {category}: {count} mentions")
    
    # Most requested features
    if pattern_counts['EXPORT'] > pattern_counts['IMPORT']:
        print("\n💡 Top Request: Export/Download capabilities")
        print("   Consider: Add PDF, PNG, or other export formats")
    
    if pattern_counts['STYLE'] > 10:
        print("\n💡 High Interest: Styling/Customization")
        print("   Consider: Add theme picker or color customization")
    
    if pattern_counts['SHARE'] > 5:
        print("\n💡 Interest: Collaboration Features")
        print("   Consider: Add sharing links or team workspaces")
    
    return pattern_counts

def analyze_conversion_cohorts(df):
    """Compare behavior of free vs paid users"""
    print("\n" + "="*60)
    print("CONVERSION COHORT COMPARISON")
    print("="*60)
    
    # Calculate user-level metrics
    user_metrics = df.groupby(['user_id', 'user_type']).agg({
        'conversation_id': 'count',
        'conversation_outcome': lambda x: (x == 'ERROR').sum(),
        'processing_time_ms': 'mean',
        'credits_used': 'sum',
        'days_since_signup': 'max'
    }).rename(columns={
        'conversation_id': 'total_conversations',
        'conversation_outcome': 'error_count'
    })
    
    # Compare cohorts
    comparison = user_metrics.groupby('user_type').agg({
        'total_conversations': ['mean', 'median'],
        'error_count': ['mean', 'median'],
        'processing_time_ms': 'mean',
        'credits_used': 'mean',
        'days_since_signup': 'mean'
    }).round(2)
    
    print("\n📊 Free vs Paid User Behavior:")
    print(comparison)
    
    # Statistical insights
    free_convs = user_metrics[user_metrics.index.get_level_values('user_type') == 'FREE']['total_conversations']
    paid_convs = user_metrics[user_metrics.index.get_level_values('user_type') == 'PAID']['total_conversations']
    
    if len(paid_convs) > 0:
        print(f"\n💡 Insights:")
        conv_diff = paid_convs.mean() - free_convs.mean()
        print(f"   - Paid users have {conv_diff:.1f} more conversations on average")
        
        if paid_convs.median() > free_convs.median() * 2:
            print(f"   - Paid users are {paid_convs.median()/free_convs.median():.1f}x more engaged")
            print(f"   💡 Target: Get free users to {paid_convs.median():.0f} conversations for conversion")
    
    return comparison

def analyze_onboarding(df):
    """Analyze onboarding completion and conversion"""
    print("\n" + "="*60)
    print("ONBOARDING ANALYSIS")
    print("="*60)
    
    # Check if onboarding data exists
    if 'onboarding_complete' not in df.columns or df['onboarding_complete'].isna().all():
        print("\n⚠️  No onboarding data available")
        return {}
    
    # Onboarding completion rate
    user_onboarding = df.groupby('user_id').agg({
        'onboarding_complete': 'first',
        'user_type': 'first'
    })
    
    completion_rate = user_onboarding['onboarding_complete'].mean() * 100
    print(f"\n📊 Onboarding Completion Rate: {completion_rate:.1f}%")
    
    # Conversion by completion status
    conversion_by_completion = user_onboarding.groupby('onboarding_complete')['user_type'].apply(
        lambda x: (x == 'PAID').sum() / len(x) * 100
    ).round(2)
    
    print("\n📊 Conversion Rate by Onboarding Status:")
    for status, rate in conversion_by_completion.items():
        status_label = "Completed" if status else "Incomplete"
        print(f"   - {status_label}: {rate:.2f}%")
    
    # Role analysis
    if 'user_role' in df.columns:
        role_conversion = df.groupby('user_role').agg({
            'user_id': 'nunique',
            'user_type': lambda x: (x == 'PAID').sum()
        })
        role_conversion['conversion_rate'] = (role_conversion['user_type'] / role_conversion['user_id'] * 100).round(2)
        
        print("\n📊 Conversion Rate by User Role:")
        print(role_conversion[['user_id', 'conversion_rate']].head(10))
    
    return {
        'completion_rate': completion_rate
    }

def generate_action_items(metrics):
    """Generate prioritized action items based on analysis"""
    print("\n" + "="*60)
    print("PRIORITIZED ACTION ITEMS")
    print("="*60)
    
    action_items = {
        'critical': [],
        'high': [],
        'medium': []
    }
    
    # Credit issues
    if metrics.get('near_limit_pct', 0) > 30:
        action_items['critical'].append(
            "🔴 Increase free tier credits - 30%+ users hitting limits"
        )
    
    # Error rate
    if metrics.get('overall_error_rate', 0) > 10:
        action_items['critical'].append(
            "🔴 Fix top 3 most common errors - error rate exceeds 10%"
        )
    
    if metrics.get('high_error_users', 0) > 10:
        action_items['high'].append(
            f"🟡 Improve error handling - {metrics.get('high_error_users')} users experienced 3+ errors"
        )
    
    # Performance
    if metrics.get('slow_response_pct', 0) > 15:
        action_items['high'].append(
            "🟡 Optimize API response time - 15%+ responses >10 seconds"
        )
    
    # Engagement
    if metrics.get('one_time_user_pct', 0) > 40:
        action_items['high'].append(
            "🟡 Improve onboarding flow - high one-time user rate"
        )
    
    # Feature requests
    feature_requests = metrics.get('feature_requests', {})
    if feature_requests.get('EXPORT', 0) > 10:
        action_items['medium'].append(
            "🟢 Add export formats (PDF, PNG) - frequently requested"
        )
    
    if feature_requests.get('STYLE', 0) > 10:
        action_items['medium'].append(
            "🟢 Add styling/customization options - users want more control"
        )
    
    # Print action items
    for priority, items in action_items.items():
        if items:
            print(f"\n{priority.upper()} Priority:")
            for item in items:
                print(f"   {item}")
    
    if not any(action_items.values()):
        print("\n✓ No critical issues detected - system is performing well!")
    
    return action_items

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-user-conversion.py <csv_file>")
        print("\nExample:")
        print("  python analyze-user-conversion.py data/conversation_data.csv")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*60)
    print("USER CONVERSION ANALYSIS")
    print("="*60)
    print(f"Data source: {csv_path}")
    print(f"Analysis time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # Load data
    df = load_data(csv_path)
    
    # Run analyses
    metrics = {}
    
    try:
        metrics.update(analyze_credit_impact(df))
    except Exception as e:
        print(f"\n⚠️  Credit analysis error: {e}")
    
    try:
        metrics.update(analyze_errors(df))
    except Exception as e:
        print(f"\n⚠️  Error analysis error: {e}")
    
    try:
        metrics.update(analyze_performance(df))
    except Exception as e:
        print(f"\n⚠️  Performance analysis error: {e}")
    
    try:
        metrics.update(analyze_engagement(df))
    except Exception as e:
        print(f"\n⚠️  Engagement analysis error: {e}")
    
    try:
        feature_requests = analyze_feature_requests(df)
        metrics['feature_requests'] = feature_requests
    except Exception as e:
        print(f"\n⚠️  Feature request analysis error: {e}")
    
    try:
        analyze_conversion_cohorts(df)
    except Exception as e:
        print(f"\n⚠️  Cohort analysis error: {e}")
    
    try:
        metrics.update(analyze_onboarding(df))
    except Exception as e:
        print(f"\n⚠️  Onboarding analysis error: {e}")
    
    # Generate action items
    generate_action_items(metrics)
    
    # Save metrics - convert numpy types to native Python types
    def convert_to_native(obj):
        """Convert numpy types to native Python types for JSON serialization"""
        if isinstance(obj, (np.integer, np.int64, np.int32)):
            return int(obj)
        elif isinstance(obj, (np.floating, np.float64, np.float32)):
            return float(obj)
        elif isinstance(obj, dict):
            return {k: convert_to_native(v) for k, v in obj.items()}
        elif isinstance(obj, (list, tuple)):
            return [convert_to_native(item) for item in obj]
        else:
            return obj
    
    metrics_output = {
        'analysis_date': datetime.now().isoformat(),
        'data_source': csv_path,
        'metrics': convert_to_native(metrics)
    }
    
    output_path = 'analysis_results.json'
    with open(output_path, 'w') as f:
        json.dump(metrics_output, f, indent=2)
    
    print(f"\n\n✓ Analysis complete! Results saved to: {output_path}")
    print("\nNext steps:")
    print("  1. Review the prioritized action items above")
    print("  2. Check analysis_results.json for detailed metrics")
    print("  3. See docs/User-Conversion-Analysis-Guide.md for deeper analysis")

if __name__ == '__main__':
    main()
