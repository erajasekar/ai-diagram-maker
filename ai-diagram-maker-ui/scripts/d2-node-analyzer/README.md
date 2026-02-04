# D2 Node Analyzer

A Python script to parse D2 diagram code and count unique nodes/entities.

## Overview

This tool analyzes D2 diagram code to extract and count all nodes (entities) used in the diagrams. It's useful for understanding the complexity and structure of D2 diagrams stored in the DiagramRevision table.

## Features

- Parses D2 syntax to identify nodes
- Counts occurrences of each unique node
- Handles multiple diagrams in a single file
- Excludes D2 keywords and styling properties
- Generates detailed analysis reports

## Files

- `analyze-d2-nodes.py` - Main Python script
- `sample-d2-input.txt` - Sample D2 code for testing
- `d2-node-analysis-output.txt` - Generated output file (created after running)

## Installation

No additional dependencies required - uses only Python standard library.

```bash
# Ensure you have Python 3.7+ installed
python --version
```

## Usage

### Basic Usage

Run with default input/output files:

```bash
cd scripts/d2-node-analyzer
python analyze-d2-nodes.py
```

### Custom Input File

```bash
python analyze-d2-nodes.py -i your-d2-code.txt
```

### Custom Output File

```bash
python analyze-d2-nodes.py -i input.txt -o results.txt
```

### Custom Separator

If your diagrams use a different separator:

```bash
python analyze-d2-nodes.py -s "===NEXT_DIAGRAM==="
```

### Help

```bash
python analyze-d2-nodes.py --help
```

## Input Format

The input file should contain D2 code with diagrams separated by `---DIAGRAM_SEPARATOR---` (default).

Example:

```
title: {
  label: |md
    # Diagram 1
  |
}

Start: {
  shape: oval
}

End: {
  shape: oval
}

Start -> End: "Flow"

---DIAGRAM_SEPARATOR---

Alice -> Bob: "Hello"
Bob -> Charlie: "Forward"
```

## Output Format

The script generates a detailed report with:

1. **Per-Diagram Analysis**
   - Diagram number
   - Total unique nodes
   - Total node references
   - Node counts (sorted by frequency)

2. **Summary**
   - Total diagrams analyzed
   - Overall unique nodes
   - Most common nodes across all diagrams

Example output:

```
================================================================================
D2 NODE ANALYSIS REPORT
Generated: 2026-02-04 10:30:00
================================================================================

================================================================================
DIAGRAM #1
================================================================================
Total Unique Nodes: 4
Total Node References: 8

Node Counts:
----------------------------------------
  Start                          : 1
  Process                        : 2
  Decision                       : 1
  End                            : 1
```

## Node Detection

The script identifies nodes from:

1. **Node Definitions**: `NodeName: { ... }`
2. **Connections**: `NodeA -> NodeB`, `NodeA --> NodeB`

It automatically excludes D2 keywords like:
- `title`, `label`, `shape`, `style`, `fill`
- Position keywords: `near`, `top`, `center`, etc.

## Examples

### Example 1: Basic Flowchart

Input:
```
Start -> Process -> End
```

Output:
```
Start  : 1
Process: 1
End    : 1
```

### Example 2: Sequence Diagram

Input:
```
Alice -> Bob: "Message 1"
Bob -> Alice: "Reply"
Alice -> Bob: "Message 2"
```

Output:
```
Alice  : 2
Bob    : 2
```

## Extending the Script

### Adding Database Integration

To read from DiagramRevision table:

```python
import psycopg2

def fetch_d2_from_database():
    conn = psycopg2.connect(DATABASE_URL)
    cursor = conn.cursor()
    cursor.execute("SELECT content FROM DiagramRevision WHERE ...")
    results = cursor.fetchall()
    return [row[0] for row in results]
```

### Custom Node Filtering

Modify the `excluded_keywords` set in the `D2NodeAnalyzer` class:

```python
self.excluded_keywords = {
    'title', 'label', 'shape', 'style',
    # Add your custom exclusions
    'custom_keyword'
}
```

## Troubleshooting

### No nodes detected

- Check if your D2 code uses standard syntax
- Verify the separator matches between diagrams
- Review excluded keywords list

### Incorrect counts

- Ensure node names are consistent (case-sensitive)
- Check for typos in node names
- Verify connections use standard arrows (`, `-->`, `<-`, `<--`)

## License

Part of the AI Diagram Maker project.
