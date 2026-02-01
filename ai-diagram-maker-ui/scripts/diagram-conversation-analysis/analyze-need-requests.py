#!/usr/bin/env python3
"""
Need/Want Request Analysis Script

Extracts and analyzes user need/want statements from conversation data
to understand explicit feature requests and user desires.

Usage:
    python scripts/analyze-need-requests.py <csv_file>

Example:
    python scripts/analyze-need-requests.py data/conversation_data.csv
"""

import sys
import csv
import re
from collections import Counter, defaultdict

def load_data(csv_path):
    """Load conversation data from CSV"""
    try:
        csv.field_size_limit(10000000)  # 10MB limit
        
        with open(csv_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            rows = list(reader)
        print(f"✓ Loaded {len(rows)} conversation records")
        return rows
    except Exception as e:
        print(f"✗ Error loading CSV: {e}")
        sys.exit(1)

def has_need_pattern(text):
    """Check if text contains need/want related keywords"""
    if not text:
        return False
    
    text_lower = text.lower()
    patterns = [
        'i want',
        'i need',
        'i wish',
        'i would like',
        'i\'d like',
        'we want',
        'we need',
        'would be nice',
        'would be great',
        'it would be helpful'
    ]
    
    return any(pattern in text_lower for pattern in patterns)

def extract_need_requests(rows):
    """Extract all prompts with need/want keywords"""
    
    need_rows = []
    for row in rows:
        prompt = row.get('user_prompt', '')
        if has_need_pattern(prompt):
            need_rows.append(row)
    
    print(f"\n✓ Found {len(need_rows)} prompts with need/want statements")
    return need_rows

def extract_need_sentences(text):
    """Extract sentences containing need/want statements from a prompt"""
    if not text:
        return []
    
    need_patterns = [
        'i want',
        'i need',
        'i wish',
        'i would like',
        'i\'d like',
        'we want',
        'we need',
        'would be nice',
        'would be great',
        'it would be helpful'
    ]
    
    # Split into sentences (rough split)
    sentences = re.split(r'[.!?\n]+', text)
    
    need_sentences = []
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
        
        # Check if sentence contains any need pattern
        for pattern in need_patterns:
            if pattern in sentence.lower():
                # Clean up the sentence
                sentence = sentence[:300]  # Limit length
                need_sentences.append(sentence)
                break
    
    return need_sentences

def categorize_need_requests(need_rows):
    """Categorize need/want requests by topic"""
    
    categories = {
        'Visual Customization': [
            'color', 'style', 'theme', 'font', 'appearance', 'look',
            'design', 'customize', 'background', 'border'
        ],
        'Layout Control': [
            'layout', 'arrange', 'position', 'align', 'spacing',
            'horizontal', 'vertical', 'compact', 'fit', 'size'
        ],
        'Export Options': [
            'export', 'download', 'save', 'pdf', 'png', 'image',
            'high resolution', 'print', 'quality'
        ],
        'Import Features': [
            'import', 'upload', 'load', 'convert from', 'read from',
            'mermaid', 'plantuml', 'csv', 'json', 'xml'
        ],
        'Collaboration': [
            'share', 'collaborate', 'team', 'permission', 'access',
            'invite', 'public', 'link', 'comment'
        ],
        'Interactive Features': [
            'click', 'interactive', 'drag', 'zoom', 'pan',
            'edit', 'select', 'move', 'resize'
        ],
        'Diagram Types': [
            'flowchart', 'sequence', 'erd', 'class diagram', 'architecture',
            'uml', 'state', 'gantt', 'mindmap', 'network'
        ],
        'Automation': [
            'automate', 'generate', 'batch', 'api', 'script',
            'cli', 'programmatic', 'webhook'
        ],
        'Documentation': [
            'document', 'explain', 'guide', 'tutorial', 'example',
            'help', 'instructions', 'reference'
        ],
        'Performance': [
            'faster', 'speed', 'performance', 'load time', 'optimize',
            'quick', 'instant', 'real-time'
        ]
    }
    
    categorized = defaultdict(list)
    
    for row in need_rows:
        prompt = row.get('user_prompt', '')
        if not prompt:
            continue
            
        prompt_lower = prompt.lower()
        requests = extract_need_sentences(prompt)
        
        if not requests:
            continue
        
        # Try to categorize
        categorized_flag = False
        for category, keywords in categories.items():
            for keyword in keywords:
                if keyword in prompt_lower:
                    for r in requests:
                        if len(categorized[category]) < 20:  # Limit per category
                            categorized[category].append({
                                'request': r,
                                'user_type': row.get('user_type', 'UNKNOWN'),
                                'date': row.get('conversation_date', 'UNKNOWN')
                            })
                    categorized_flag = True
                    break
            if categorized_flag:
                break
        
        if not categorized_flag:
            for r in requests:
                if len(categorized['Other']) < 20:
                    categorized['Other'].append({
                        'request': r,
                        'user_type': row.get('user_type', 'UNKNOWN'),
                        'date': row.get('conversation_date', 'UNKNOWN')
                    })
    
    return categorized

def print_category_report(categorized):
    """Print detailed report of categorized need/want requests"""
    
    print("\n" + "="*80)
    print("NEED/WANT REQUESTS BY CATEGORY")
    print("="*80)
    
    # Sort categories by number of requests
    sorted_categories = sorted(
        categorized.items(), 
        key=lambda x: len(x[1]), 
        reverse=True
    )
    
    for category, requests in sorted_categories:
        if not requests:
            continue
        
        print(f"\n{'─'*80}")
        print(f"📋 {category.upper()} ({len(requests)} requests)")
        print(f"{'─'*80}")
        
        # Show unique requests (deduplicate similar ones)
        seen_requests = set()
        unique_requests = []
        
        for item in requests:
            r = item['request']
            r_lower = r.lower().strip()
            
            # Simple deduplication
            if r_lower not in seen_requests:
                seen_requests.add(r_lower)
                unique_requests.append(item)
        
        # Print up to 15 unique requests per category
        for i, item in enumerate(unique_requests[:15], 1):
            r = item['request']
            user_type = item['user_type']
            
            # Format request (truncate if too long)
            if len(r) > 200:
                r = r[:200] + "..."
            
            user_label = "💰" if user_type == "PAID" else "🆓"
            print(f"\n{i}. {user_label} {r}")
        
        if len(unique_requests) > 15:
            print(f"\n   ... and {len(unique_requests) - 15} more requests")

def analyze_user_type_breakdown(need_rows):
    """Analyze need/want requests by user type"""
    
    print("\n" + "="*80)
    print("USER TYPE BREAKDOWN")
    print("="*80)
    
    user_type_counts = Counter()
    for row in need_rows:
        user_type = row.get('user_type', 'UNKNOWN')
        user_type_counts[user_type] += 1
    
    print("\nNeed/Want Requests by User Type:")
    for user_type, count in user_type_counts.most_common():
        pct = count / len(need_rows) * 100
        print(f"  {user_type}: {count} ({pct:.1f}%)")
    
    # Analyze patterns
    print("\n💡 Insights:")
    if 'PAID' in user_type_counts and user_type_counts.get('PAID', 0) > len(need_rows) * 0.5:
        print("  ✓ Paid users actively requesting features")
        print("    → These are high-value feature requests")
        print("    → Addressing these could increase retention & expansion")
    
    if 'FREE' in user_type_counts and user_type_counts.get('FREE', 0) > len(need_rows) * 0.6:
        print("  ⚠️  Most requests from free users")
        print("    → May indicate features blocking conversion")
        print("    → Consider: Add to paid tier or improve free tier UX")

def extract_top_keywords(need_rows):
    """Extract most common keywords from need/want requests"""
    
    print("\n" + "="*80)
    print("TOP KEYWORDS IN NEED/WANT REQUESTS")
    print("="*80)
    
    # Extract all words from prompts
    all_words = []
    for row in need_rows:
        prompt = row.get('user_prompt', '')
        if not prompt:
            continue
        
        # Extract words (lowercase, filter out common words)
        words = re.findall(r'\b[a-z]{4,}\b', prompt.lower())
        all_words.extend(words)
    
    # Filter out very common words
    stop_words = {
        'this', 'that', 'with', 'from', 'have', 'need', 'want', 'make',
        'like', 'would', 'could', 'should', 'will', 'also', 'just',
        'know', 'think', 'create', 'show', 'display', 'using', 'possible',
        'able', 'does', 'support', 'there', 'diagram', 'diagrams', 'wish'
    }
    
    filtered_words = [w for w in all_words if w not in stop_words]
    
    # Count frequencies
    word_counts = Counter(filtered_words)
    
    print("\nMost Frequent Keywords:")
    for word, count in word_counts.most_common(30):
        print(f"  {word}: {count}")

def generate_action_items(categorized):
    """Generate prioritized action items based on need/want requests"""
    
    print("\n" + "="*80)
    print("RECOMMENDED ACTION ITEMS")
    print("="*80)
    
    # Sort categories by volume
    sorted_categories = sorted(
        categorized.items(), 
        key=lambda x: len(x[1]), 
        reverse=True
    )
    
    print("\n🎯 Priority Feature Requests:")
    
    for i, (category, requests) in enumerate(sorted_categories[:5], 1):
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
        print(f"   Volume: {count} explicit requests")
        
        # Suggest specific action
        if category == "Visual Customization":
            print("   💡 Action: Add theme picker and color customization panel")
            print("   💡 Impact: Reduces AI iterations for styling requests")
        elif category == "Export Options":
            print("   💡 Action: Add PDF, PNG, and high-res export options")
            print("   💡 Impact: Critical for professional use cases")
        elif category == "Layout Control":
            print("   💡 Action: Add layout presets and orientation controls")
            print("   💡 Impact: Fits diagrams to presentations/documents")
        elif category == "Collaboration":
            print("   💡 Action: Add shareable links and team workspaces")
            print("   💡 Impact: Enables team adoption, increases seats")
        elif category == "Interactive Features":
            print("   💡 Action: Add visual editing mode with drag-and-drop")
            print("   💡 Impact: Reduces reliance on AI for simple edits")

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-need-requests.py <csv_file>")
        print("\nExample:")
        print("  python analyze-need-requests.py data/conversation_data.csv")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*80)
    print("NEED/WANT REQUEST DETAILED ANALYSIS")
    print("="*80)
    print(f"Data source: {csv_path}")
    
    # Load data
    rows = load_data(csv_path)
    
    # Extract need/want requests
    need_rows = extract_need_requests(rows)
    
    if len(need_rows) == 0:
        print("\n⚠️  No need/want requests found in dataset")
        sys.exit(0)
    
    # Categorize requests
    categorized = categorize_need_requests(need_rows)
    
    # Print reports
    print_category_report(categorized)
    analyze_user_type_breakdown(need_rows)
    extract_top_keywords(need_rows)
    generate_action_items(categorized)
    
    print("\n" + "="*80)
    print("✓ Analysis Complete!")
    print("="*80)
    print("\nNext Steps:")
    print("  1. Review the explicit feature requests in each category")
    print("  2. Prioritize based on: volume × user type × implementation effort")
    print("  3. Create product tickets for top 3 requests")
    print("  4. Consider adding feature voting to validate demand")
    print("")

if __name__ == '__main__':
    main()
