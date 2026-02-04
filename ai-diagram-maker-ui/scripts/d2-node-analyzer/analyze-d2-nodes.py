#!/usr/bin/env python3
"""
D2 Node Analyzer
Parses D2 diagram code and counts unique node labels with nested field extraction

This script reads D2 code from an input file, extracts all node labels and their inner fields,
and outputs counts including both unique labels and connection references.
"""

import argparse
from pathlib import Path

from d2_analyzer import D2NodeAnalyzer
from d2_splitter import auto_split_diagrams, filter_empty_diagrams


def main():
    """Main execution function"""
    parser = argparse.ArgumentParser(
        description='Analyze D2 diagram code and count node labels with fields',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python analyze-d2-nodes.py
  python analyze-d2-nodes.py -i custom-input.txt
  python analyze-d2-nodes.py -i input.txt -o custom-output.txt
        """
    )
    
    parser.add_argument(
        '-i', '--input',
        default='sample-d2-input.txt',
        help='Input file containing D2 code (default: sample-d2-input.txt)'
    )
    
    parser.add_argument(
        '-o', '--output',
        default='d2-node-analysis-output.txt',
        help='Output file for results (default: d2-node-analysis-output.txt)'
    )
    
    parser.add_argument(
        '-s', '--separator',
        default='---DIAGRAM_SEPARATOR---',
        help='Separator between diagrams (default: ---DIAGRAM_SEPARATOR---)'
    )
    
    args = parser.parse_args()
    
    # Get script directory
    script_dir = Path(__file__).parent
    input_path = script_dir / args.input
    output_path = script_dir / args.output
    
    # Check if input file exists
    if not input_path.exists():
        print(f"Error: Input file not found: {input_path}")
        print(f"Please create the file or specify a different input file with -i")
        return 1
    
    # Read input file
    print(f"Reading D2 code from: {input_path}")
    with open(input_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Try to split by separator first
    if args.separator in content:
        diagrams = [d.strip() for d in content.split(args.separator) if d.strip()]
    else:
        # Auto-detect diagram boundaries by finding title blocks
        diagrams = auto_split_diagrams(content)
    
    # Filter out empty or nearly empty diagrams
    diagrams = filter_empty_diagrams(diagrams, min_lines=3)
    
    print(f"Found {len(diagrams)} diagram(s) to analyze")
    
    # Analyze diagrams
    analyzer = D2NodeAnalyzer()
    results = analyzer.analyze_multiple_diagrams(diagrams)
    
    # Format and save results
    output_text = analyzer.format_results(results)
    
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(output_text)
    
    print(f"\nAnalysis complete!")
    print(f"Results saved to: {output_path}")
    print(f"\nQuick Summary:")
    print(f"  - Diagrams analyzed: {len(diagrams)}")
    
    all_labels = set()
    for r in results:
        all_labels.update(r['label_counts'].keys())
    print(f"  - Total unique node labels: {len(all_labels)}")
    
    # Also print to console
    print("\n" + output_text)
    
    return 0


if __name__ == '__main__':
    exit(main())
