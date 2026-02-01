#!/usr/bin/env python3
"""
Export Request Analysis Script

Extracts and analyzes export/download/save-related requests from conversation data.

Usage:
    python scripts/analyze-export-requests.py <csv_file>

Example:
    python scripts/analyze-export-requests.py data/conversation_data.csv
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

def has_export_keywords(text):
    """Check if text contains export-related keywords"""
    if not text:
        return False
    text_lower = text.lower()
    keywords = ['export', 'download', 'save as', 'convert to']
    return any(keyword in text_lower for keyword in keywords)

def extract_export_requests(rows):
    """Extract all prompts with export keywords"""
    export_rows = []
    for row in rows:
        prompt = row.get('user_prompt', '')
        if has_export_keywords(prompt):
            export_rows.append(row)
    print(f"\n✓ Found {len(export_rows)} prompts with export/download mentions")
    return export_rows

def categorize_export_requests(export_rows):
    """Categorize export requests by format and use case"""
    
    categories = {
        'PDF Export': ['pdf', 'portable document'],
        'Image Export (PNG/JPG)': ['png', 'jpg', 'jpeg', 'image', 'picture'],
        'SVG Export': ['svg', 'vector', 'scalable'],
        'High Resolution': ['high res', 'high resolution', '300dpi', '4k', 'hd', 'quality'],
        'Presentation Use': ['powerpoint', 'ppt', 'pptx', 'slide', 'presentation', 'keynote'],
        'Document Use': ['word', 'doc', 'docx', 'report', 'paper', 'document'],
        'Print Quality': ['print', 'printing', 'publication', 'poster'],
        'Web Use': ['web', 'website', 'online', 'embed'],
        'File Size': ['compress', 'smaller', 'size', 'reduce', 'optimize'],
        'Multiple Formats': ['multiple format', 'different format', 'various format'],
    }
    
    categorized = defaultdict(list)
    
    for row in export_rows:
        prompt = row.get('user_prompt', '')
        if not prompt:
            continue
        
        prompt_lower = prompt.lower()
        
        # Extract relevant sentences
        sentences = re.split(r'[.!?\n]+', prompt)
        relevant_sentences = []
        
        for sentence in sentences:
            if any(kw in sentence.lower() for kw in ['export', 'download', 'save', 'convert', 'pdf', 'png', 'image']):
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
                if len(categorized['General Export']) < 20:
                    categorized['General Export'].append({
                        'request': sentence,
                        'user_type': row.get('user_type', 'UNKNOWN'),
                        'date': row.get('conversation_date', 'UNKNOWN')
                    })
    
    return categorized

def print_category_report(categorized):
    """Print detailed report"""
    print("\n" + "="*80)
    print("EXPORT REQUESTS BY CATEGORY")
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

def analyze_user_type(export_rows):
    """Analyze by user type"""
    print("\n" + "="*80)
    print("USER TYPE BREAKDOWN")
    print("="*80)
    
    counts = Counter(row.get('user_type', 'UNKNOWN') for row in export_rows)
    
    print("\nExport Requests by User Type:")
    for user_type, count in counts.most_common():
        pct = count / len(export_rows) * 100
        print(f"  {user_type}: {count} ({pct:.1f}%)")
    
    print("\n💡 Insights:")
    if counts.get('PAID', 0) > len(export_rows) * 0.5:
        print("  ✓ Majority from paid users - critical for professional use")
        print("    → Export features directly impact retention")
    if counts.get('FREE', 0) > len(export_rows) * 0.3:
        print("  ⚠️  Significant free user requests")
        print("    → Export quality may influence conversion")

def extract_format_mentions(export_rows):
    """Count specific format mentions"""
    print("\n" + "="*80)
    print("FORMAT MENTION FREQUENCY")
    print("="*80)
    
    formats = {
        'PDF': ['pdf'],
        'PNG': ['png'],
        'JPG/JPEG': ['jpg', 'jpeg'],
        'SVG': ['svg'],
        'PowerPoint': ['ppt', 'pptx', 'powerpoint'],
        'Word': ['doc', 'docx', 'word'],
        'Image (generic)': ['image', 'picture', 'photo'],
        'Print': ['print'],
        'High-res': ['high res', 'high resolution', 'quality'],
    }
    
    counts = Counter()
    for row in export_rows:
        prompt = row.get('user_prompt', '').lower()
        for format_name, keywords in formats.items():
            if any(kw in prompt for kw in keywords):
                counts[format_name] += 1
    
    print("\nMost Requested Formats:")
    for format_name, count in counts.most_common():
        print(f"  {format_name}: {count} mentions")

def generate_action_items(categorized):
    """Generate prioritized actions"""
    print("\n" + "="*80)
    print("RECOMMENDED ACTION ITEMS")
    print("="*80)
    
    sorted_cats = sorted(categorized.items(), key=lambda x: len(x[1]), reverse=True)
    
    print("\n🎯 Priority Export Features:")
    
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
        
        if 'PDF' in category:
            print("   💡 Action: Add PDF export with vector quality")
            print("   💡 Effort: Medium (use browser print API or PDF library)")
            print("   💡 Impact: Enables document embedding, professional output")
        elif 'PNG' in category or 'JPG' in category:
            print("   💡 Action: Add raster image export with DPI options")
            print("   💡 Effort: Medium (SVG → Canvas → PNG conversion)")
            print("   💡 Impact: Enables presentations, web use, print")
        elif 'Presentation' in category:
            print("   💡 Action: Add 'Optimize for Slides' preset (16:9, large fonts)")
            print("   💡 Effort: Low (adjust layout parameters)")
            print("   💡 Impact: Primary use case for many users")
        elif 'High Resolution' in category:
            print("   💡 Action: Add resolution selector (72dpi web, 150dpi screen, 300dpi print)")
            print("   💡 Effort: Medium")
            print("   💡 Impact: Professional publication quality")
        elif 'File Size' in category:
            print("   💡 Action: Add compression options and file size preview")
            print("   💡 Effort: Low-Medium")
            print("   💡 Impact: Better for email, web embedding")

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-export-requests.py <csv_file>")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*80)
    print("EXPORT REQUEST DETAILED ANALYSIS")
    print("="*80)
    print(f"Data source: {csv_path}")
    
    rows = load_data(csv_path)
    export_rows = extract_export_requests(rows)
    
    if len(export_rows) == 0:
        print("\n⚠️  No export requests found")
        sys.exit(0)
    
    categorized = categorize_export_requests(export_rows)
    
    print_category_report(categorized)
    analyze_user_type(export_rows)
    extract_format_mentions(export_rows)
    generate_action_items(categorized)
    
    print("\n" + "="*80)
    print("✓ Analysis Complete!")
    print("="*80)
    print("\nNext Steps:")
    print("  1. Prioritize PDF and PNG export (highest demand)")
    print("  2. Add presentation optimization preset")
    print("  3. Implement DPI/quality selector")
    print("  4. Add file size preview before export")
    print("")

if __name__ == '__main__':
    main()
