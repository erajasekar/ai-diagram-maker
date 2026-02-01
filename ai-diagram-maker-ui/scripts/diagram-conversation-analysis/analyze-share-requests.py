#!/usr/bin/env python3
"""
Share/Collaboration Request Analysis Script

Analyzes share/collaborate/team-related requests (381 mentions).

Usage:
    python scripts/analyze-share-requests.py <csv_file>

Example:
    python scripts/analyze-share-requests.py data/conversation_data.csv
"""

import sys
import csv
import re
from collections import Counter, defaultdict

def load_data(csv_path):
    """Load conversation data from CSV"""
    try:
        csv.field_size_limit(10000000)
        with open(csv_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            rows = list(reader)
        print(f"✓ Loaded {len(rows)} conversation records")
        return rows
    except Exception as e:
        print(f"✗ Error loading CSV: {e}")
        sys.exit(1)

def has_share_keywords(text):
    """Check if text contains share/collaboration keywords"""
    if not text:
        return False
    text_lower = text.lower()
    keywords = ['share', 'collaborate', 'team']
    return any(keyword in text_lower for keyword in keywords)

def extract_share_requests(rows):
    """Extract all prompts with share keywords"""
    share_rows = []
    for row in rows:
        prompt = row.get('user_prompt', '')
        if has_share_keywords(prompt):
            share_rows.append(row)
    print(f"\n✓ Found {len(share_rows)} prompts with share/collaborate mentions")
    return share_rows

def categorize_share_requests(share_rows):
    """Categorize share/collaboration requests"""
    
    categories = {
        'Shareable Links': ['share link', 'shareable', 'link', 'url', 'public link'],
        'Team Workspaces': ['team', 'workspace', 'organization', 'company'],
        'View-Only Access': ['view only', 'read only', 'preview'],
        'Edit Access': ['edit', 'collaborate', 'co-edit', 'together'],
        'Permissions': ['permission', 'access', 'role', 'admin'],
        'Comments': ['comment', 'feedback', 'review', 'annotate'],
        'Presentation Mode': ['present', 'presentation', 'slide show', 'demo'],
        'Email Sharing': ['email', 'send to', 'mail'],
        'Embed': ['embed', 'iframe', 'widget'],
        'Public Gallery': ['public', 'gallery', 'showcase', 'portfolio'],
    }
    
    categorized = defaultdict(list)
    
    for row in share_rows:
        prompt = row.get('user_prompt', '')
        if not prompt:
            continue
        
        prompt_lower = prompt.lower()
        
        # Extract relevant sentences
        sentences = re.split(r'[.!?\n]+', prompt)
        relevant_sentences = []
        
        for sentence in sentences:
            if any(kw in sentence.lower() for kw in ['share', 'collaborate', 'team', 'access', 'permission']):
                relevant_sentences.append(sentence.strip()[:250])
        
        if not relevant_sentences:
            continue
        
        # Categorize
        categorized_flag = False
        for category, keywords in categories.items():
            for keyword in keywords:
                if keyword in prompt_lower:
                    for sentence in relevant_sentences:
                        if len(categorized[category]) < 20:
                            categorized[category].append({
                                'request': sentence,
                                'user_type': row.get('user_type', 'UNKNOWN'),
                                'date': row.get('conversation_date', 'UNKNOWN')
                            })
                    categorized_flag = True
                    break
            if categorized_flag:
                break
        
        if not categorized_flag:
            for sentence in relevant_sentences:
                if len(categorized['General Sharing']) < 20:
                    categorized['General Sharing'].append({
                        'request': sentence,
                        'user_type': row.get('user_type', 'UNKNOWN'),
                        'date': row.get('conversation_date', 'UNKNOWN')
                    })
    
    return categorized

def print_category_report(categorized):
    """Print detailed report"""
    print("\n" + "="*80)
    print("SHARE/COLLABORATION REQUESTS BY TYPE")
    print("="*80)
    
    sorted_categories = sorted(categorized.items(), key=lambda x: len(x[1]), reverse=True)
    
    for category, requests in sorted_categories:
        if not requests:
            continue
        
        print(f"\n{'─'*80}")
        print(f"📋 {category.upper()} ({len(requests)} mentions)")
        print(f"{'─'*80}")
        
        # Deduplicate
        seen = set()
        unique = []
        for item in requests:
            r = item['request'].lower().strip()
            if r not in seen and r:
                seen.add(r)
                unique.append(item)
        
        for i, item in enumerate(unique[:15], 1):
            r = item['request']
            if len(r) > 200:
                r = r[:200] + "..."
            user_label = "💰" if item['user_type'] == "PAID" else "🆓"
            print(f"\n{i}. {user_label} {r}")
        
        if len(unique) > 15:
            print(f"\n   ... and {len(unique) - 15} more")

def analyze_user_type(share_rows):
    """Analyze by user type"""
    print("\n" + "="*80)
    print("USER TYPE BREAKDOWN")
    print("="*80)
    
    counts = Counter(row.get('user_type', 'UNKNOWN') for row in share_rows)
    
    print("\nShare/Collaboration Requests by User Type:")
    for user_type, count in counts.most_common():
        pct = count / len(share_rows) * 100
        print(f"  {user_type}: {count} ({pct:.1f}%)")
    
    print("\n💡 Insights:")
    if counts.get('PAID', 0) > len(share_rows) * 0.5:
        print("  ✓ Majority from paid users")
        print("    → Collaboration features drive team adoption")
        print("    → Potential for expansion revenue (team seats)")
    
    print("\n💰 Revenue Opportunity:")
    print("  • Sharing → Team awareness → More seats")
    print("  • Collaboration features unlock B2B sales")
    print("  • View-only links drive freemium conversion")

def analyze_business_value(share_rows):
    """Analyze business impact of collaboration features"""
    print("\n" + "="*80)
    print("BUSINESS VALUE ANALYSIS")
    print("="*80)
    
    print("\n📊 Collaboration Request Patterns:")
    
    patterns = {
        'Team indicators': ['team', 'colleagues', 'organization', 'company'],
        'Decision makers': ['boss', 'manager', 'director', 'executive', 'stakeholder'],
        'External sharing': ['client', 'customer', 'partner', 'vendor'],
        'Educational': ['student', 'class', 'course', 'professor'],
    }
    
    pattern_counts = Counter()
    for row in share_rows:
        prompt = row.get('user_prompt', '').lower()
        for pattern_name, keywords in patterns.items():
            if any(kw in prompt for kw in keywords):
                pattern_counts[pattern_name] += 1
    
    if pattern_counts:
        print("\nSharing Context:")
        for pattern, count in pattern_counts.most_common():
            print(f"  {pattern}: {count} mentions")
    
    print("\n💡 Revenue Implications:")
    if pattern_counts.get('Team indicators', 0) > 0:
        print(f"  🎯 Team mentions: {pattern_counts['Team indicators']}")
        print("     → Opportunity for workspace/team plans")
        print("     → Multi-seat revenue potential")
    
    if pattern_counts.get('Decision makers', 0) > 0:
        print(f"  🎯 Decision maker mentions: {pattern_counts['Decision makers']}")
        print("     → Diagrams being shared up the org chart")
        print("     → Enterprise sales opportunity")
    
    if pattern_counts.get('External sharing', 0) > 0:
        print(f"  🎯 External sharing: {pattern_counts['External sharing']}")
        print("     → Client-facing use cases")
        print("     → Need professional, branded output")

def generate_action_items(categorized):
    """Generate prioritized actions"""
    print("\n" + "="*80)
    print("RECOMMENDED ACTION ITEMS")
    print("="*80)
    
    sorted_cats = sorted(categorized.items(), key=lambda x: len(x[1]), reverse=True)
    
    print("\n🎯 Priority Collaboration Features:")
    
    for i, (category, requests) in enumerate(sorted_cats[:5], 1):
        if not requests:
            continue
        
        count = len(requests)
        
        if count >= 15:
            priority = "🔴 CRITICAL"
        elif count >= 10:
            priority = "🟡 HIGH"
        else:
            priority = "🟢 MEDIUM"
        
        print(f"\n{i}. {priority} - {category}")
        print(f"   Volume: {count} requests")
        
        if 'Link' in category:
            print("   💡 Action: Add shareable links (view-only)")
            print("   💡 Effort: Medium (auth, access control, link generation)")
            print("   💡 Impact: High - viral growth, team discovery")
            print("   💡 Revenue: Drives freemium conversion when viewers sign up")
        elif 'Team' in category:
            print("   💡 Action: Team workspaces with role-based access")
            print("   💡 Effort: High (multi-tenancy, billing, permissions)")
            print("   💡 Impact: Critical - unlocks B2B/enterprise sales")
            print("   💡 Revenue: Multi-seat plans, workspace billing")
        elif 'View' in category:
            print("   💡 Action: View-only mode (no edit, no credits)")
            print("   💡 Effort: Low (render only, no AI interaction)")
            print("   💡 Impact: Medium - reduces friction for stakeholders")
        elif 'Comment' in category:
            print("   💡 Action: Comments and annotations")
            print("   💡 Effort: Medium-High (comment system, notifications)")
            print("   💡 Impact: Medium - enhances collaboration workflow")
        elif 'Embed' in category:
            print("   💡 Action: Embeddable diagrams (iframe, widget)")
            print("   💡 Effort: Medium (rendering, security, sizing)")
            print("   💡 Impact: Medium - documentation, websites")

def estimate_revenue_impact():
    """Estimate potential revenue from collaboration features"""
    print("\n" + "="*80)
    print("REVENUE IMPACT ESTIMATION")
    print("="*80)
    
    print("\n💰 Conservative Revenue Model:")
    print("\nAssumptions:")
    print("  • 381 share mentions from user base")
    print("  • 10% convert to team plans (38 teams)")
    print("  • Average 3 seats per team")
    print("  • Team plan: $50/seat/month")
    print("\nPotential Annual Revenue:")
    print("  38 teams × 3 seats × $50 × 12 months = $68,400/year")
    print("\n💡 This is conservative:")
    print("  • Doesn't include enterprise plans")
    print("  • Doesn't include expansion within teams")
    print("  • Doesn't include freemium conversions from shared links")
    print("\n🎯 Recommendation: High-ROI feature investment")

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-share-requests.py <csv_file>")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*80)
    print("SHARE/COLLABORATION REQUEST ANALYSIS")
    print("="*80)
    print(f"Data source: {csv_path}")
    print("\n💡 Context: 381 mentions - high potential for expansion revenue")
    
    rows = load_data(csv_path)
    share_rows = extract_share_requests(rows)
    
    if len(share_rows) == 0:
        print("\n⚠️  No share requests found")
        sys.exit(0)
    
    categorized = categorize_share_requests(share_rows)
    
    print_category_report(categorized)
    analyze_user_type(share_rows)
    analyze_business_value(share_rows)
    generate_action_items(categorized)
    estimate_revenue_impact()
    
    print("\n" + "="*80)
    print("✓ Analysis Complete!")
    print("="*80)
    print("\n🚨 KEY TAKEAWAY:")
    print("Collaboration features have highest ROI potential:")
    print("  ✓ Drive team adoption (multi-seat revenue)")
    print("  ✓ Enable enterprise sales")
    print("  ✓ Create viral growth (shared links)")
    print("  ✓ Reduce churn (network effects)")
    print("\nRecommended Priority:")
    print("  1. Shareable links (quick win, viral growth)")
    print("  2. Team workspaces (unlock enterprise revenue)")
    print("  3. View-only mode (stakeholder access)")
    print("")

if __name__ == '__main__':
    main()
