#!/usr/bin/env python3
"""
Style/Customization Request Analysis Script

Analyzes style/color/theme requests - SECOND HIGHEST volume (843 mentions).

Usage:
    python scripts/analyze-style-requests.py <csv_file>

Example:
    python scripts/analyze-style-requests.py data/conversation_data.csv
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

def has_style_keywords(text):
    """Check if text contains style-related keywords"""
    if not text:
        return False
    text_lower = text.lower()
    keywords = ['style', 'color', 'theme', 'customize']
    return any(keyword in text_lower for keyword in keywords)

def extract_style_requests(rows):
    """Extract all prompts with style keywords"""
    style_rows = []
    for row in rows:
        prompt = row.get('user_prompt', '')
        if has_style_keywords(prompt):
            style_rows.append(row)
    print(f"\n✓ Found {len(style_rows)} prompts with style/color/theme mentions")
    return style_rows

def categorize_style_requests(style_rows):
    """Categorize style requests by type"""
    
    categories = {
        'Colors/Color Scheme': ['color', 'colour', 'hex', 'rgb', 'palette'],
        'Theme Selection': ['theme', 'dark mode', 'light mode'],
        'Font/Typography': ['font', 'text size', 'typography', 'font size'],
        'Shapes & Borders': ['shape', 'border', 'rounded', 'rectangle', 'circle'],
        'Arrows & Lines': ['arrow', 'line', 'connector', 'edge', 'dashed', 'dotted'],
        'Backgrounds': ['background', 'fill', 'backdrop'],
        'Brand Customization': ['brand', 'branding', 'company colors', 'logo'],
        'Professional Styling': ['professional', 'corporate', 'clean', 'minimal'],
        'Academic Styling': ['academic', 'formal', 'publication'],
        'Readability': ['readable', 'contrast', 'visibility', 'clarity'],
        'Consistency': ['consistent', 'uniform', 'standardize'],
        'Custom CSS/Styles': ['css', 'custom style', 'override'],
    }
    
    categorized = defaultdict(list)
    
    for row in style_rows:
        prompt = row.get('user_prompt', '')
        if not prompt:
            continue
        
        prompt_lower = prompt.lower()
        
        # Extract relevant sentences
        sentences = re.split(r'[.!?\n]+', prompt)
        relevant_sentences = []
        
        for sentence in sentences:
            if any(kw in sentence.lower() for kw in ['style', 'color', 'theme', 'font', 'look', 'appearance']):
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
                if len(categorized['General Styling']) < 20:
                    categorized['General Styling'].append({
                        'request': sentence,
                        'user_type': row.get('user_type', 'UNKNOWN'),
                        'date': row.get('conversation_date', 'UNKNOWN')
                    })
    
    return categorized

def print_category_report(categorized):
    """Print detailed report"""
    print("\n" + "="*80)
    print("STYLE REQUESTS BY CATEGORY")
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

def analyze_user_type(style_rows):
    """Analyze by user type"""
    print("\n" + "="*80)
    print("USER TYPE BREAKDOWN")
    print("="*80)
    
    counts = Counter(row.get('user_type', 'UNKNOWN') for row in style_rows)
    
    print("\nStyle/Customization Requests by User Type:")
    for user_type, count in counts.most_common():
        pct = count / len(style_rows) * 100
        print(f"  {user_type}: {count} ({pct:.1f}%)")
    
    print("\n💡 Insights:")
    print(f"  📊 Total Style Mentions: {len(style_rows)} (SECOND HIGHEST volume - 843 total)")
    if counts.get('PAID', 0) > len(style_rows) * 0.5:
        print("  ✓ Majority from paid users")
        print("    → Professional output requirements")
        print("    → Brand compliance needs")
        print("    → Reduced AI iteration = credit savings")

def analyze_pain_points(style_rows):
    """Identify common styling pain points"""
    print("\n" + "="*80)
    print("STYLING PAIN POINTS")
    print("="*80)
    
    pain_points = {
        'Too many iterations': ['again', 'retry', 'one more', 'still not', 'change again'],
        'Brand mismatch': ['brand', 'company color', 'our colors', 'match'],
        'Unreadable output': ['too small', 'cant see', 'unreadable', 'hard to read'],
        'Inconsistent styling': ['inconsistent', 'different style', 'not matching'],
        'Credit waste': ['credit', 'wasting', 'expensive', 'costly'],
    }
    
    pain_counts = Counter()
    for row in style_rows:
        prompt = row.get('user_prompt', '').lower()
        for pain, keywords in pain_points.items():
            if any(kw in prompt for kw in keywords):
                pain_counts[pain] += 1
    
    if pain_counts:
        print("\nIdentified Pain Points:")
        for pain, count in pain_counts.most_common():
            print(f"  {pain}: {count} mentions")
        
        print("\n💡 Root Cause:")
        print("  • Styling via AI prompts is inefficient")
        print("  • No visual preview before generation")
        print("  • No saved style templates/presets")
        print("  • Each style change costs credits")

def extract_color_mentions(style_rows):
    """Analyze specific color/theme requests"""
    print("\n" + "="*80)
    print("COLOR & THEME PREFERENCES")
    print("="*80)
    
    themes = {
        'Dark mode': ['dark', 'dark mode', 'dark theme'],
        'Light mode': ['light', 'light mode', 'light theme'],
        'Colorful': ['colorful', 'bright', 'vibrant'],
        'Minimal/Clean': ['minimal', 'clean', 'simple', 'minimalist'],
        'Corporate': ['corporate', 'professional', 'business'],
        'High contrast': ['high contrast', 'contrast', 'accessibility'],
    }
    
    counts = Counter()
    for row in style_rows:
        prompt = row.get('user_prompt', '').lower()
        for theme_name, keywords in themes.items():
            if any(kw in prompt for kw in keywords):
                counts[theme_name] += 1
    
    if counts:
        print("\nTheme Preferences:")
        for theme, count in counts.most_common():
            print(f"  {theme}: {count} mentions")

def calculate_credit_waste(style_rows):
    """Estimate credits wasted on styling iterations"""
    print("\n" + "="*80)
    print("CREDIT WASTE ESTIMATION")
    print("="*80)
    
    # Count iterative requests
    iteration_keywords = ['change color', 'make it', 'different color', 'try', 'again']
    iteration_count = sum(
        1 for row in style_rows
        if any(kw in row.get('user_prompt', '').lower() for kw in iteration_keywords)
    )
    
    print(f"\n📊 Analysis:")
    print(f"  • Total style-related conversations: {len(style_rows)}")
    print(f"  • Estimated iterative style changes: {iteration_count}")
    print(f"  • Avg credits per AI call: ~3-10 credits")
    print(f"\n💸 Estimated Credit Waste:")
    print(f"  • Low estimate: {iteration_count} × 3 = {iteration_count * 3} credits wasted")
    print(f"  • High estimate: {iteration_count} × 10 = {iteration_count * 10} credits wasted")
    print(f"\n💡 Solution Impact:")
    print("  Visual style editor would eliminate most of these iterations")
    print("  → Users save credits")
    print("  → Platform reduces AI API costs")
    print("  → Faster workflow = better UX")

def generate_action_items(categorized):
    """Generate prioritized actions"""
    print("\n" + "="*80)
    print("RECOMMENDED ACTION ITEMS")
    print("="*80)
    
    sorted_cats = sorted(categorized.items(), key=lambda x: len(x[1]), reverse=True)
    
    print("\n🎯 Priority Styling Features:")
    print("\n⚠️  CRITICAL: 843 total mentions - SECOND HIGHEST volume!")
    print("Styling via AI is inefficient and wastes credits.\n")
    
    for i, (category, requests) in enumerate(sorted_cats[:6], 1):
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
        
        if 'Color' in category:
            print("   💡 Action: Visual color picker with palette presets")
            print("   💡 Effort: Medium (color picker UI + D2 style injection)")
            print("   💡 Impact: HIGH - eliminates most color iterations")
            print("   💡 Credit Savings: 30-50% reduction in style-related calls")
        elif 'Theme' in category:
            print("   💡 Action: Theme gallery (5-10 presets)")
            print("   💡 Effort: Low-Medium (preset D2 themes)")
            print("   💡 Impact: HIGH - instant professional styling")
            print("   💡 Options: Minimal, Corporate, Colorful, Dark, Academic")
        elif 'Font' in category:
            print("   💡 Action: Font size slider + family selector")
            print("   💡 Effort: Low (D2 supports font customization)")
            print("   💡 Impact: MEDIUM - handles presentation/document sizing")
        elif 'Arrow' in category:
            print("   💡 Action: Arrow style picker (solid, dashed, dotted, thickness)")
            print("   💡 Effort: Low (D2 syntax options)")
            print("   💡 Impact: MEDIUM - common customization need")
        elif 'Brand' in category:
            print("   💡 Action: Brand color palette importer (paste hex codes)")
            print("   💡 Effort: Medium (palette management + auto-apply)")
            print("   💡 Impact: HIGH - critical for enterprise/professional use")

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-style-requests.py <csv_file>")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*80)
    print("STYLE/CUSTOMIZATION REQUEST ANALYSIS")
    print("="*80)
    print(f"Data source: {csv_path}")
    print("\n⚠️  NOTE: SECOND HIGHEST volume category (843 mentions)!")
    
    rows = load_data(csv_path)
    style_rows = extract_style_requests(rows)
    
    if len(style_rows) == 0:
        print("\n⚠️  No style requests found")
        sys.exit(0)
    
    categorized = categorize_style_requests(style_rows)
    
    print_category_report(categorized)
    analyze_user_type(style_rows)
    analyze_pain_points(style_rows)
    extract_color_mentions(style_rows)
    calculate_credit_waste(style_rows)
    generate_action_items(categorized)
    
    print("\n" + "="*80)
    print("✓ Analysis Complete!")
    print("="*80)
    print("\n🚨 KEY TAKEAWAY:")
    print("Styling via AI prompts is the SECOND BIGGEST pain point (843 mentions).")
    print("This represents:")
    print("  • Wasted credits on iterative style changes")
    print("  • Frustration with trial-and-error approach")
    print("  • Inability to match brand guidelines efficiently")
    print("  • Slow workflow for simple visual tweaks")
    print("\n💡 HIGH ROI Opportunity:")
    print("Visual style controls would:")
    print("  ✓ Save users credits (less AI iteration)")
    print("  ✓ Reduce platform AI costs")
    print("  ✓ Improve UX dramatically")
    print("  ✓ Enable brand compliance")
    print("\nRecommended Priority:")
    print("  1. Theme picker (5-10 presets) - QUICK WIN")
    print("  2. Color palette picker - HIGH IMPACT")
    print("  3. Font size controls - COMMON NEED")
    print("  4. Brand palette importer - ENTERPRISE VALUE")
    print("")

if __name__ == '__main__':
    main()
