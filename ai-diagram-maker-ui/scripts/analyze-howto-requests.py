#!/usr/bin/env python3
"""
How-To Request Analysis Script

Extracts and analyzes user "how to" questions from conversation data
to understand what users are struggling with or trying to learn.

Usage:
    python scripts/analyze-howto-requests.py <csv_file>

Example:
    python scripts/analyze-howto-requests.py data/conversation_data.csv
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

def has_howto_pattern(text):
    """Check if text contains how-to related keywords"""
    if not text:
        return False
    
    text_lower = text.lower()
    patterns = [
        'how do i',
        'how to',
        'how can',
        'how should',
        'how would',
        'what is the best way',
        'what\'s the best way'
    ]
    
    return any(pattern in text_lower for pattern in patterns)

def extract_howto_questions(rows):
    """Extract all prompts with how-to keywords"""
    
    howto_rows = []
    for row in rows:
        prompt = row.get('user_prompt', '')
        if has_howto_pattern(prompt):
            howto_rows.append(row)
    
    print(f"\n✓ Found {len(howto_rows)} prompts with how-to questions")
    return howto_rows

def extract_question_sentences(text):
    """Extract sentences containing how-to questions from a prompt"""
    if not text:
        return []
    
    howto_patterns = [
        'how do i',
        'how to',
        'how can',
        'how should',
        'how would',
        'what is the best way',
        'what\'s the best way'
    ]
    
    # Split into sentences (rough split)
    sentences = re.split(r'[.!?\n]+', text)
    
    howto_sentences = []
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
        
        # Check if sentence contains any how-to pattern
        for pattern in howto_patterns:
            if pattern in sentence.lower():
                # Clean up the sentence
                sentence = sentence[:300]  # Limit length
                howto_sentences.append(sentence)
                break
    
    return howto_sentences

def categorize_howto_questions(howto_rows):
    """Categorize how-to questions by topic"""
    
    categories = {
        'Layout & Formatting': [
            'layout', 'format', 'arrange', 'position', 'align', 'spacing',
            'horizontal', 'vertical', 'size', 'fit', 'page', 'organize'
        ],
        'Styling & Colors': [
            'style', 'color', 'theme', 'font', 'appearance', 'look',
            'design', 'customize', 'change color', 'make it'
        ],
        'Connections & Arrows': [
            'arrow', 'line', 'connect', 'link', 'relationship', 'flow',
            'edge', 'path', 'direction'
        ],
        'Shapes & Elements': [
            'shape', 'box', 'circle', 'rectangle', 'node', 'element',
            'container', 'icon', 'symbol'
        ],
        'Export & Save': [
            'export', 'save', 'download', 'pdf', 'png', 'image',
            'file', 'output'
        ],
        'Import & Load': [
            'import', 'load', 'upload', 'read', 'convert from',
            'mermaid', 'plantuml', 'csv', 'json'
        ],
        'Diagram Types': [
            'flowchart', 'sequence', 'class diagram', 'erd', 'architecture',
            'uml', 'state', 'activity', 'network', 'tree'
        ],
        'Text & Labels': [
            'text', 'label', 'title', 'caption', 'annotation', 'note',
            'description', 'name', 'heading'
        ],
        'Editing & Modification': [
            'edit', 'modify', 'update', 'change', 'delete', 'remove',
            'add', 'insert', 'replace'
        ],
        'Advanced Features': [
            'code', 'syntax', 'variable', 'loop', 'condition',
            'class', 'function', 'api'
        ]
    }
    
    categorized = defaultdict(list)
    
    for row in howto_rows:
        prompt = row.get('user_prompt', '')
        if not prompt:
            continue
            
        prompt_lower = prompt.lower()
        questions = extract_question_sentences(prompt)
        
        if not questions:
            continue
        
        # Try to categorize
        categorized_flag = False
        for category, keywords in categories.items():
            for keyword in keywords:
                if keyword in prompt_lower:
                    for q in questions:
                        if len(categorized[category]) < 20:  # Limit per category
                            categorized[category].append({
                                'question': q,
                                'user_type': row.get('user_type', 'UNKNOWN'),
                                'date': row.get('conversation_date', 'UNKNOWN')
                            })
                    categorized_flag = True
                    break
            if categorized_flag:
                break
        
        if not categorized_flag:
            for q in questions:
                if len(categorized['Other']) < 20:
                    categorized['Other'].append({
                        'question': q,
                        'user_type': row.get('user_type', 'UNKNOWN'),
                        'date': row.get('conversation_date', 'UNKNOWN')
                    })
    
    return categorized

def print_category_report(categorized):
    """Print detailed report of categorized how-to questions"""
    
    print("\n" + "="*80)
    print("HOW-TO QUESTIONS BY CATEGORY")
    print("="*80)
    
    # Sort categories by number of questions
    sorted_categories = sorted(
        categorized.items(), 
        key=lambda x: len(x[1]), 
        reverse=True
    )
    
    for category, questions in sorted_categories:
        if not questions:
            continue
        
        print(f"\n{'─'*80}")
        print(f"📋 {category.upper()} ({len(questions)} questions)")
        print(f"{'─'*80}")
        
        # Show unique questions (deduplicate similar ones)
        seen_questions = set()
        unique_questions = []
        
        for item in questions:
            q = item['question']
            q_lower = q.lower().strip()
            
            # Simple deduplication
            if q_lower not in seen_questions:
                seen_questions.add(q_lower)
                unique_questions.append(item)
        
        # Print up to 15 unique questions per category
        for i, item in enumerate(unique_questions[:15], 1):
            q = item['question']
            user_type = item['user_type']
            
            # Format question (truncate if too long)
            if len(q) > 200:
                q = q[:200] + "..."
            
            user_label = "💰" if user_type == "PAID" else "🆓"
            print(f"\n{i}. {user_label} {q}")
        
        if len(unique_questions) > 15:
            print(f"\n   ... and {len(unique_questions) - 15} more questions")

def analyze_user_type_breakdown(howto_rows):
    """Analyze how-to questions by user type"""
    
    print("\n" + "="*80)
    print("USER TYPE BREAKDOWN")
    print("="*80)
    
    user_type_counts = Counter()
    for row in howto_rows:
        user_type = row.get('user_type', 'UNKNOWN')
        user_type_counts[user_type] += 1
    
    print("\nHow-To Questions by User Type:")
    for user_type, count in user_type_counts.most_common():
        pct = count / len(howto_rows) * 100
        print(f"  {user_type}: {count} ({pct:.1f}%)")
    
    # Analyze patterns
    print("\n💡 Insights:")
    if 'FREE' in user_type_counts and user_type_counts.get('FREE', 0) > len(howto_rows) * 0.6:
        print("  ⚠️  Most how-to questions from free users")
        print("    → Indicates onboarding/learning curve issues")
        print("    → Consider: Better tutorials, examples, or guided walkthrough")
    
    if 'PAID' in user_type_counts and user_type_counts.get('PAID', 0) > len(howto_rows) * 0.5:
        print("  ✓ Paid users asking advanced how-to questions")
        print("    → Users exploring advanced features")
        print("    → Consider: Advanced documentation, video tutorials")

def extract_top_keywords(howto_rows):
    """Extract most common keywords from how-to questions"""
    
    print("\n" + "="*80)
    print("TOP KEYWORDS IN HOW-TO QUESTIONS")
    print("="*80)
    
    # Extract all words from prompts
    all_words = []
    for row in howto_rows:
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
        'able', 'does', 'support', 'there', 'diagram', 'diagrams'
    }
    
    filtered_words = [w for w in all_words if w not in stop_words]
    
    # Count frequencies
    word_counts = Counter(filtered_words)
    
    print("\nMost Frequent Keywords:")
    for word, count in word_counts.most_common(30):
        print(f"  {word}: {count}")

def generate_action_items(categorized):
    """Generate prioritized action items based on how-to questions"""
    
    print("\n" + "="*80)
    print("RECOMMENDED ACTION ITEMS")
    print("="*80)
    
    # Sort categories by volume
    sorted_categories = sorted(
        categorized.items(), 
        key=lambda x: len(x[1]), 
        reverse=True
    )
    
    print("\n🎯 Documentation & Tutorial Needs:")
    
    for i, (category, questions) in enumerate(sorted_categories[:5], 1):
        if not questions:
            continue
        
        count = len(questions)
        
        if count >= 10:
            priority = "🔴 HIGH"
        elif count >= 5:
            priority = "🟡 MEDIUM"
        else:
            priority = "🟢 LOW"
        
        print(f"\n{i}. {priority} - {category}")
        print(f"   Volume: {count} how-to questions")
        
        # Suggest specific action
        if category == "Layout & Formatting":
            print("   💡 Action: Create tutorial on layout controls and page fitting")
        elif category == "Styling & Colors":
            print("   💡 Action: Add interactive theme picker with visual preview")
        elif category == "Export & Save":
            print("   💡 Action: Add export format guide with use-case examples")
        elif category == "Connections & Arrows":
            print("   💡 Action: Create guide on arrow syntax and connection types")
        elif category == "Diagram Types":
            print("   💡 Action: Add diagram type templates with examples")
        elif category == "Import & Load":
            print("   💡 Action: Create import format documentation and converters")

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-howto-requests.py <csv_file>")
        print("\nExample:")
        print("  python analyze-howto-requests.py data/conversation_data.csv")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*80)
    print("HOW-TO REQUEST DETAILED ANALYSIS")
    print("="*80)
    print(f"Data source: {csv_path}")
    
    # Load data
    rows = load_data(csv_path)
    
    # Extract how-to questions
    howto_rows = extract_howto_questions(rows)
    
    if len(howto_rows) == 0:
        print("\n⚠️  No how-to questions found in dataset")
        sys.exit(0)
    
    # Categorize questions
    categorized = categorize_howto_questions(howto_rows)
    
    # Print reports
    print_category_report(categorized)
    analyze_user_type_breakdown(howto_rows)
    extract_top_keywords(howto_rows)
    generate_action_items(categorized)
    
    print("\n" + "="*80)
    print("✓ Analysis Complete!")
    print("="*80)
    print("\nNext Steps:")
    print("  1. Review the how-to questions in each category")
    print("  2. Create documentation or tutorials for high-volume topics")
    print("  3. Consider adding in-app help or tooltips")
    print("  4. Add examples and templates for common use cases")
    print("")

if __name__ == '__main__':
    main()
