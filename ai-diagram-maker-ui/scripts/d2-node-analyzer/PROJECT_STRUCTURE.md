# D2 Node Analyzer - Project Structure

## Overview
The D2 Node Analyzer has been refactored into modular files for better maintainability and separation of concerns.

## File Structure

```
d2-node-analyzer/
├── analyze-d2-nodes.py    # Main entry point (~80 lines)
├── d2_analyzer.py         # Core analysis logic (~240 lines)
├── d2_splitter.py         # Diagram splitting utilities (~90 lines)
├── sample-d2-input.txt    # Sample input data
├── d2-node-analysis-output.txt  # Generated output
└── README.md              # Usage documentation
```

## Module Descriptions

### analyze-d2-nodes.py (Main Entry Point)
- **Purpose**: Command-line interface and orchestration
- **Key Functions**:
  - `main()`: Argument parsing, file I/O, and workflow coordination
- **Dependencies**: `d2_analyzer`, `d2_splitter`
- **Usage**: `python analyze-d2-nodes.py -i input.txt -o output.txt`

### d2_analyzer.py (Core Analysis)
- **Purpose**: D2 diagram parsing and node extraction
- **Key Class**: `D2NodeAnalyzer`
  - `parse_d2_code()`: Parses D2 syntax and extracts nodes, fields, titles
  - `analyze_multiple_diagrams()`: Batch analysis of multiple diagrams
  - `format_results()`: Generates formatted report output
- **Features**:
  - Node label extraction
  - Field extraction for classes/tables
  - Connection reference counting
  - Implicit node detection (sequence diagrams)
  - Diagram title extraction

### d2_splitter.py (Diagram Splitting)
- **Purpose**: Automatic detection and separation of multiple diagrams
- **Key Functions**:
  - `auto_split_diagrams()`: Splits content by title blocks
  - `filter_empty_diagrams()`: Removes diagrams with insufficient content
- **Features**:
  - Title block detection
  - Markdown fence detection
  - Configurable minimum line thresholds

## Benefits of Refactoring

1. **Modularity**: Each module has a single, clear responsibility
2. **Reusability**: `D2NodeAnalyzer` can be imported and used in other projects
3. **Testability**: Individual components can be tested in isolation
4. **Maintainability**: Easier to locate and modify specific functionality
5. **Readability**: Smaller files are easier to understand and navigate

## Importing as a Module

```python
from d2_analyzer import D2NodeAnalyzer
from d2_splitter import auto_split_diagrams

# Use in your own code
analyzer = D2NodeAnalyzer()
diagrams = auto_split_diagrams(d2_content)
results = analyzer.analyze_multiple_diagrams(diagrams)
```

## No Breaking Changes

All original functionality remains intact:
- ✅ Same command-line interface
- ✅ Same output format
- ✅ Same analysis logic
- ✅ Same results (verified: 5 diagrams, 27 nodes)
