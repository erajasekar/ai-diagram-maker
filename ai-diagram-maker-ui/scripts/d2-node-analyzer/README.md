# D2 Node Analyzer

TypeScript tool for analyzing D2 diagram code and extracting node labels, fields, and connection references.

## Quick Start

```bash
# From parent directory (ai-diagram-maker-ui)
npx tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts

# Or from this directory
cd scripts/d2-node-analyzer
npx tsx analyze-d2-nodes.ts
```

## What It Does

✅ Extracts node labels from D2 diagrams  
✅ Extracts inner fields from classes/tables  
✅ Counts unique nodes separately from connection references  
✅ Extracts diagram titles from markdown blocks  
✅ Auto-detects multiple diagrams without separators  
✅ Counts implicit nodes (sequence diagram participants)  
✅ Generates detailed per-diagram reports with summary

## Usage

```bash
# Default: reads sample-d2-input.txt, writes to d2-node-analysis-output.txt
npx tsx analyze-d2-nodes.ts

# Custom files
npx tsx analyze-d2-nodes.ts -i myfile.txt -o results.txt

# Help
npx tsx analyze-d2-nodes.ts --help
```

## Options

- `-i, --input <file>` - Input file with D2 code (default: sample-d2-input.txt)
- `-o, --output <file>` - Output file for results (default: d2-node-analysis-output.txt)
- `-s, --separator <string>` - Diagram separator (default: ---DIAGRAM_SEPARATOR---)
- `-h, --help` - Show help

## Example Output

```
================================================================================
D2 NODE ANALYSIS REPORT
Generated: 2026-02-04 12:30:45
================================================================================

================================================================================
DIAGRAM #1: User Management System
================================================================================
Total Unique Node Labels: 5
Total Connection References: 12

Node Labels - Unique Count:
----------------------------------------
  User                                     : 1
  Post                                     : 1
  Comment                                  : 1
  ...

Node Fields - Inner Structure:
----------------------------------------
  User:
    - id
    - username
    - email
  ...
```

## Project Structure

```
d2-node-analyzer/
├── analyze-d2-nodes.ts       # Main CLI entry point
├── d2_analyzer.ts            # Core analysis logic
├── d2_splitter.ts            # Diagram splitting utilities
├── sample-d2-input.txt       # Sample input
└── README.md                 # This file
```

## Dependencies

Uses parent project's dependencies (no local node_modules needed):
- `tsx` - TypeScript execution
- TypeScript runtime from `ai-diagram-maker-ui`

**Why no package.json/node_modules here?**  
This folder reuses dependencies from the parent `ai-diagram-maker-ui` project to avoid duplication. No local `package.json`, `node_modules`, or `package-lock.json` needed!

## API Usage

Import as a module in your own TypeScript code:

```typescript
import { D2NodeAnalyzer } from './scripts/d2-node-analyzer/d2_analyzer.js';
import { autoSplitDiagrams } from './scripts/d2-node-analyzer/d2_splitter.js';

const analyzer = new D2NodeAnalyzer();
const diagrams = autoSplitDiagrams(d2Content);
const results = analyzer.analyzeMultipleDiagrams(diagrams);
const report = analyzer.formatResults(results);
```

## Features

### Diagram Types Supported

- **Class Diagrams** - Extracts classes and their attributes/methods
- **ERD Diagrams** - Extracts tables and database fields with constraints
- **Flowcharts** - Extracts process nodes (Start, Process, Decision, End)
- **Sequence Diagrams** - Extracts participants (even if only in connections)
- **Architecture Diagrams** - Extracts layers and components

### Auto-Detection

The tool automatically detects separate diagrams by:
- Title blocks (title: { ... })
- Markdown fences (```d2)
- Natural diagram boundaries

No manual separators needed!

## Verified Results

Tested on 5 different diagram types:
- ✅ 27 total unique nodes detected
- ✅ All fields extracted correctly
- ✅ Connection references tracked
- ✅ Diagram titles captured

## Documentation

- **README-TYPESCRIPT.md** - Detailed TypeScript documentation
- **PROJECT_STRUCTURE.md** - Module architecture details
- **PYTHON_VS_TYPESCRIPT.md** - Comparison guide (historical reference)
