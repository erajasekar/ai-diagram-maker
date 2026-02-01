#!/usr/bin/env python3
"""
Capability Request Analysis Script (Simple Version - No Pandas Required)

Extracts and analyzes user capability questions from conversation data
to understand what features and functionality users are inquiring about.

Usage:
    python scripts/analyze-capability-requests-simple.py <csv_file>

Example:
    python scripts/analyze-capability-requests-simple.py data/conversation_data.csv
"""

import sys
import csv
import re
from collections import Counter, defaultdict

def load_data(csv_path):
    """Load conversation data from CSV"""
    try:
        # Increase field size limit for large prompts/responses
        csv.field_size_limit(10000000)  # 10MB limit
        
        with open(csv_path, 'r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            rows = list(reader)
        print(f"✓ Loaded {len(rows)} conversation records")
        return rows
    except Exception as e:
        print(f"✗ Error loading CSV: {e}")
        sys.exit(1)

def has_capability_pattern(text):
    """Check if text contains capability-related keywords"""
    if not text:
        return False
    
    text_lower = text.lower()
    patterns = [
        'can you',
        'can i',
        'is it possible',
        'does it support',
        'can this',
        'is there a way',
        'able to',
        'capable of'
    ]
    
    return any(pattern in text_lower for pattern in patterns)

def extract_capability_questions(rows):
    """Extract all prompts with capability-related keywords"""
    
    capability_rows = []
    for row in rows:
        prompt = row.get('user_prompt', '')
        if has_capability_pattern(prompt):
            capability_rows.append(row)
    
    print(f"\n✓ Found {len(capability_rows)} prompts with capability questions")
    return capability_rows

def extract_question_sentences(text):
    """Extract sentences containing capability questions from a prompt"""
    if not text:
        return []
    
    capability_patterns = [
        'can you',
        'can i',
        'is it possible',
        'does it support',
        'can this',
        'is there a way',
        'able to',
        'capable of'
    ]
    
    # Split into sentences (rough split)
    sentences = re.split(r'[.!?\n]+', text)
    
    capability_sentences = []
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
        
        # Check if sentence contains any capability pattern
        for pattern in capability_patterns:
            if pattern in sentence.lower():
                # Clean up the sentence
                sentence = sentence[:300]  # Limit length
                capability_sentences.append(sentence)
                break
    
    return capability_sentences

def categorize_capability_questions(capability_rows):
    """Categorize capability questions by topic"""
    
    categories = {
        'Import/Upload': [
            'import', 'upload', 'load', 'read from', 'convert from', 
            'csv', 'json', 'xml', 'excel', 'yaml', 'mermaid', 'plantuml'
        ],
        'Export/Download': [
            'export', 'download', 'save as', 'convert to', 
            'pdf', 'png', 'jpg', 'svg', 'jpeg', 'image'
        ],
        'Editing/Modification': [
            'edit', 'modify', 'change', 'update', 'delete', 'rename', 
            'move', 'rearrange', 'reorder', 'customize'
        ],
        'Styling/Appearance': [
            'style', 'color', 'theme', 'font', 'size', 'layout', 
            'appearance', 'formatting', 'design', 'look'
        ],
        'Collaboration/Sharing': [
            'share', 'collaborate', 'team', 'permission', 'access', 
            'public', 'link', 'invite'
        ],
        'Integration': [
            'integrate', 'api', 'webhook', 'plugin', 'extension', 
            'connect', 'sync', 'github', 'jira', 'confluence'
        ],
        'Automation': [
            'automate', 'generate', 'create automatically', 'batch', 
            'script', 'cli', 'command line'
        ],
        'Version Control': [
            'version', 'history', 'rollback', 'undo', 'restore', 
            'previous', 'git', 'commit'
        ],
        'Database/Data': [
            'database', 'sql', 'query', 'data model', 'schema', 
            'erd', 'entity', 'relationship'
        ],
        'Diagram Types': [
            'flowchart', 'sequence', 'class diagram', 'architecture', 
            'uml', 'network', 'mindmap', 'org chart', 'gantt'
        ]
    }
    
    categorized = defaultdict(list)
    
    for row in capability_rows:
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
    """Print detailed report of categorized capability questions"""
    
    print("\n" + "="*80)
    print("CAPABILITY QUESTIONS BY CATEGORY")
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

def analyze_user_type_breakdown(capability_rows):
    """Analyze capability questions by user type"""
    
    print("\n" + "="*80)
    print("USER TYPE BREAKDOWN")
    print("="*80)
    
    user_type_counts = Counter()
    for row in capability_rows:
        user_type = row.get('user_type', 'UNKNOWN')
        user_type_counts[user_type] += 1
    
    print("\nCapability Questions by User Type:")
    for user_type, count in user_type_counts.most_common():
        pct = count / len(capability_rows) * 100
        print(f"  {user_type}: {count} ({pct:.1f}%)")
    
    # Analyze conversion correlation
    print("\n💡 Insights:")
    if 'PAID' in user_type_counts and 'FREE' in user_type_counts:
        paid_ratio = user_type_counts['PAID'] / (user_type_counts['FREE'] + user_type_counts['PAID'])
        if paid_ratio > 0.3:
            print("  ✓ Paid users are actively asking about capabilities")
            print("    → These questions represent real needs, not just curiosity")
        else:
            print("  ⚠️  Most capability questions from free users")
            print("    → May indicate missing features blocking conversion")

def extract_top_keywords(capability_rows):
    """Extract most common keywords from capability questions"""
    
    print("\n" + "="*80)
    print("TOP KEYWORDS IN CAPABILITY QUESTIONS")
    print("="*80)
    
    # Extract all words from prompts
    all_words = []
    for row in capability_rows:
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
        'able', 'does', 'support', 'there', 'diagram', 'diagrams', 'diagramtype'
    }
    
    filtered_words = [w for w in all_words if w not in stop_words]
    
    # Count frequencies
    word_counts = Counter(filtered_words)
    
    print("\nMost Frequent Keywords:")
    for word, count in word_counts.most_common(30):
        print(f"  {word}: {count}")

def generate_action_items(categorized):
    """Generate prioritized action items based on capability questions"""
    
    print("\n" + "="*80)
    print("RECOMMENDED ACTION ITEMS")
    print("="*80)
    
    # Sort categories by volume
    sorted_categories = sorted(
        categorized.items(), 
        key=lambda x: len(x[1]), 
        reverse=True
    )
    
    print("\n🎯 Priority Features to Build:")
    
    for i, (category, questions) in enumerate(sorted_categories[:5], 1):
        if not questions:
            continue
        
        count = len(questions)
        
        if count >= 15:
            priority = "🔴 HIGH"
        elif count >= 8:
            priority = "🟡 MEDIUM"
        else:
            priority = "🟢 LOW"
        
        print(f"\n{i}. {priority} - {category}")
        print(f"   Volume: {count} capability questions")
        
        # Suggest specific action
        if category == "Import/Upload":
            print("   💡 Action: Add support for Mermaid, PlantUML, or other diagram format imports")
        elif category == "Export/Download":
            print("   💡 Action: Add PDF and PNG export options")
        elif category == "Styling/Appearance":
            print("   💡 Action: Add theme picker or custom color controls")
        elif category == "Collaboration/Sharing":
            print("   💡 Action: Add shareable links or team workspace features")
        elif category == "Editing/Modification":
            print("   💡 Action: Add interactive editing tools for visual manipulation")

def main():
    if len(sys.argv) < 2:
        print("Usage: python analyze-capability-requests-simple.py <csv_file>")
        print("\nExample:")
        print("  python analyze-capability-requests-simple.py data/conversation_data.csv")
        sys.exit(1)
    
    csv_path = sys.argv[1]
    
    print("\n" + "="*80)
    print("CAPABILITY REQUEST DETAILED ANALYSIS")
    print("="*80)
    print(f"Data source: {csv_path}")
    
    # Load data
    rows = load_data(csv_path)
    
    # Extract capability questions
    capability_rows = extract_capability_questions(rows)
    
    if len(capability_rows) == 0:
        print("\n⚠️  No capability questions found in dataset")
        sys.exit(0)
    
    # Categorize questions
    categorized = categorize_capability_questions(capability_rows)
    
    # Print reports
    print_category_report(categorized)
    analyze_user_type_breakdown(capability_rows)
    extract_top_keywords(capability_rows)
    generate_action_items(categorized)
    
    print("\n" + "="*80)
    print("✓ Analysis Complete!")
    print("="*80)
    print("\nNext Steps:")
    print("  1. Review the capability questions in each category")
    print("  2. Prioritize features based on volume and user type")
    print("  3. Create tickets for high-priority capability gaps")
    print("  4. Consider adding an FAQ or help docs for common questions")
    print("")

if __name__ == '__main__':
    main()
