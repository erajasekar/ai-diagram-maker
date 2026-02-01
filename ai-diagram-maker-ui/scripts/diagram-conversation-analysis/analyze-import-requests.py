#!/usr/bin/env python3
"""
Import Request Analysis Script

Analyzes import/upload/load-related requests - the HIGHEST volume category (869 mentions).

Usage:
    python scripts/analyze-import-requests.py <csv_file>

Example:
    python scripts/analyze-import-requests.py data/conversation_data.csv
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

def has_import_keywords(text):
    """Check if text contains import-related keywords"""
    if not text:
        return False
    text_lower = text.lower()
    keywords = ['import', 'upload', 'load']
    return any(keyword in text_lower for keyword in keywords)

def extract_import_requests(rows):
    """Extract all prompts with import keywords"""
    import_rows = []
    for row in rows:
        prompt = row.get('user_prompt', '')
        if has_import_keywords(prompt):
            import_rows.append(row)
    print(f"\n✓ Found {len(import_rows)} prompts with import/upload/load mentions")
    return import_rows

def categorize_import_requests(import_rows):
    """Categorize import requests by source format and type"""
    
    categories = {
        'Mermaid Import': ['mermaid'],
        'PlantUML Import': ['plantuml', 'plant uml'],
        'Visio Import': ['visio', '.vsd', 'vsdx'],
        'JSON Import': ['json', '.json'],
        'CSV Import': ['csv', '.csv'],
        'XML Import': ['xml', '.xml'],
        'YAML Import': ['yaml', 'yml'],
        'Excel Import': ['excel', 'xlsx', '.xls'],
        'Database Schema': ['database', 'schema', 'sql', 'ddl', 'erd'],
        'Code Import': ['code', 'source code', 'codebase', 'repository', 'github'],
        'Image to Diagram': ['image', 'screenshot', 'picture', 'photo', 'scan'],
        'PDF Import': ['pdf'],
        'Lucidchart Import': ['lucidchart'],
        'Draw.io Import': ['draw.io', 'drawio'],
        'API/Swagger': ['swagger', 'openapi', 'api spec'],
    }
    
    categorized = defaultdict(list)
    
    for row in import_rows:
        prompt = row.get('user_prompt', '')
        if not prompt:
            continue
        
        prompt_lower = prompt.lower()
        
        # Extract relevant sentences
        sentences = re.split(r'[.!?\n]+', prompt)
        relevant_sentences = []
        
        for sentence in sentences:
            if any(kw in sentence.lower() for kw in ['import', 'upload', 'load', 'convert', 'from']):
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
                if len(categorized['General Import']) < 20:
                    categorized['General Import'].append({
                        'request': sentence,
                        'user_type': row.get('user_type', 'UNKNOWN'),
                        'date': row.get('conversation_date', 'UNKNOWN')
                    })
    
    return categorized

def print_category_report(categorized):
    """Print detailed report"""
    print("\n" + "="*80)
    print("IMPORT REQUESTS BY SOURCE FORMAT")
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

def analyze_user_type(import_rows):
    """Analyze by user type"""
    print("\n" + "="*80)
    print("USER TYPE BREAKDOWN")
    print("="*80)
    
    counts = Counter(row.get('user_type', 'UNKNOWN') for row in import_rows)
    
    print("\nImport Requests by User Type:")
    for user_type, count in counts.most_common():
        pct = count / len(import_rows) * 100
        print(f"  {user_type}: {count} ({pct:.1f}%)")
    
    print("\n💡 Insights:")
    print(f"  📊 Total Import Mentions: {len(import_rows)} (HIGHEST volume category)")
    if counts.get('PAID', 0) > len(import_rows) * 0.5:
        print("  ✓ Majority from paid users")
        print("    → Users have existing diagrams/data they want to migrate")
        print("    → Import features reduce switching friction")
    if counts.get('FREE', 0) > len(import_rows) * 0.3:
        print("  ⚠️  Significant free user requests")
        print("    → Import capability may influence initial conversion")

def extract_format_mentions(import_rows):
    """Count specific format mentions"""
    print("\n" + "="*80)
    print("SOURCE FORMAT FREQUENCY")
    print("="*80)
    
    formats = {
        'Mermaid': ['mermaid'],
        'PlantUML': ['plantuml', 'plant uml'],
        'JSON': ['json'],
        'CSV': ['csv'],
        'Database/SQL': ['database', 'schema', 'sql', 'ddl'],
        'Code/Repository': ['code', 'repository', 'github', 'codebase'],
        'Visio': ['visio'],
        'Image': ['image', 'screenshot', 'picture'],
        'Excel': ['excel', 'xlsx'],
        'XML/YAML': ['xml', 'yaml'],
        'Lucidchart': ['lucidchart'],
        'Draw.io': ['draw.io', 'drawio'],
    }
    
    counts = Counter()
    for row in import_rows:
        prompt = row.get('user_prompt', '').lower()
        for format_name, keywords in formats.items():
            if any(kw in prompt for kw in keywords):
                counts[format_name] += 1
    
    print("\nMost Requested Import Sources:")
    for format_name, count in counts.most_common():
        print(f"  {format_name}: {count} mentions")

def analyze_use_cases(import_rows):
    """Analyze common import use cases"""
    print("\n" + "="*80)
    print("COMMON IMPORT USE CASES")
    print("="*80)
    
    use_cases = {
        'Migration from other tools': ['migrate', 'switch from', 'convert from', 'move from'],
        'Data visualization': ['data', 'dataset', 'database', 'table'],
        'Code analysis': ['code', 'codebase', 'repository', 'source'],
        'Existing diagrams': ['existing', 'current', 'old diagram'],
        'Documentation conversion': ['documentation', 'docs', 'markdown'],
    }
    
    case_counts = Counter()
    for row in import_rows:
        prompt = row.get('user_prompt', '').lower()
        for case_name, keywords in use_cases.items():
            if any(kw in prompt for kw in keywords):
                case_counts[case_name] += 1
    
    if case_counts:
        print("\nIdentified Use Cases:")
        for case, count in case_counts.most_common():
            print(f"  {case}: {count} mentions")

def generate_action_items(categorized):
    """Generate prioritized actions"""
    print("\n" + "="*80)
    print("RECOMMENDED ACTION ITEMS")
    print("="*80)
    
    sorted_cats = sorted(categorized.items(), key=lambda x: len(x[1]), reverse=True)
    
    print("\n🎯 Priority Import Features:")
    print("\n⚠️  CRITICAL: 869 total mentions - HIGHEST volume category!")
    print("This represents the BIGGEST gap in functionality.\n")
    
    for i, (category, requests) in enumerate(sorted_cats[:8], 1):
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
        
        if 'Mermaid' in category:
            print("   💡 Action: Build Mermaid → D2 converter")
            print("   💡 Effort: Medium-High (syntax parser + D2 generator)")
            print("   💡 Impact: Huge - Mermaid is most popular text-based format")
            print("   💡 Quick Win: Start with flowcharts, add diagram types incrementally")
        elif 'JSON' in category or 'CSV' in category:
            print("   💡 Action: Build data → diagram converter")
            print("   💡 Effort: Medium (data parser + template generator)")
            print("   💡 Impact: Enables ERD, org charts, data flow from structured data")
            print("   💡 Template: JSON/CSV → Entity Relationship Diagram")
        elif 'Database' in category or 'SQL' in category:
            print("   💡 Action: Build SQL DDL → ERD converter")
            print("   💡 Effort: Medium (SQL parser available)")
            print("   💡 Impact: Huge for developers - auto-generate DB diagrams")
        elif 'Code' in category:
            print("   💡 Action: Build code → architecture diagram (use existing code2prompt)")
            print("   💡 Effort: Low-Medium (leverage existing code2prompt feature)")
            print("   💡 Impact: High - developers want to visualize codebases")
        elif 'Image' in category:
            print("   💡 Action: Image → Diagram AI converter")
            print("   💡 Effort: High (requires vision AI + diagram generation)")
            print("   💡 Impact: Revolutionary - digitize hand-drawn diagrams")
        elif 'PlantUML' in category:
            print("   💡 Action: PlantUML → D2 converter")
            print("   💡 Effort: Medium-High")
            print("   💡 Impact: High - PlantUML widely used in enterprise")

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-import-requests.py <csv_file>")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*80)
    print("IMPORT REQUEST DETAILED ANALYSIS")
    print("="*80)
    print(f"Data source: {csv_path}")
    print("\n⚠️  NOTE: This is the HIGHEST volume category (869 mentions)!")
    
    rows = load_data(csv_path)
    import_rows = extract_import_requests(rows)
    
    if len(import_rows) == 0:
        print("\n⚠️  No import requests found")
        sys.exit(0)
    
    categorized = categorize_import_requests(import_rows)
    
    print_category_report(categorized)
    analyze_user_type(import_rows)
    extract_format_mentions(import_rows)
    analyze_use_cases(import_rows)
    generate_action_items(categorized)
    
    print("\n" + "="*80)
    print("✓ Analysis Complete!")
    print("="*80)
    print("\n🚨 KEY TAKEAWAY:")
    print("Import functionality is the MOST REQUESTED feature (869 mentions).")
    print("This represents:")
    print("  • Migration friction from other tools")
    print("  • Existing workflows users want to bring")
    print("  • Data they want to visualize")
    print("\nRecommended Priority:")
    print("  1. Mermaid → D2 converter (most common format)")
    print("  2. JSON/CSV → ERD (data visualization)")
    print("  3. SQL DDL → ERD (developer use case)")
    print("  4. Code → Architecture (leverage existing code2prompt)")
    print("")

if __name__ == '__main__':
    main()
