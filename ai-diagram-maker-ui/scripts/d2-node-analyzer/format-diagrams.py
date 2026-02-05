#!/usr/bin/env python3
"""
Format Diagrams CSV to Text with Separators
Reads CSV from stdin, outputs formatted text with separators to stdout

Usage: format-diagrams.py SEPARATOR [CSV_DELIMITER]
  SEPARATOR: Text to use as diagram separator (e.g., "---DIAGRAM_SEPARATOR---")
  CSV_DELIMITER: CSV field delimiter (default: ',')
"""

import csv
import sys

def main():
    if len(sys.argv) < 2:
        print("Usage: format-diagrams.py SEPARATOR [CSV_DELIMITER]", file=sys.stderr)
        print("  SEPARATOR: Text to use as diagram separator", file=sys.stderr)
        print("  CSV_DELIMITER: CSV field delimiter (default: ',')", file=sys.stderr)
        sys.exit(1)
    
    separator = sys.argv[1]
    csv_delimiter = sys.argv[2] if len(sys.argv) > 2 else ','
    
    # Use doublequote=True to handle escaped quotes (standard CSV behavior)
    reader = csv.reader(sys.stdin, delimiter=csv_delimiter, quotechar='"', doublequote=True)
    
    first = True
    diagram_count = 0
    
    for row in reader:
        if not row or not row[0].strip():
            continue
        
        diagram_count += 1
        
        if first:
            first = False
        else:
            print()
            print(separator)
            print()
        
        print(row[0])
    
    # Log to stderr for debugging
    print(f"Processed {diagram_count} diagrams", file=sys.stderr)

if __name__ == "__main__":
    main()
