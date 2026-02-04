# D2 Node Analyzer - TypeScript Version

TypeScript implementation of the D2 Node Analyzer for parsing D2 diagram code and extracting node information.

## Installation

No installation needed! This script uses the parent project's dependencies (`tsx` from `ai-diagram-maker-ui`).

## Usage

Run from the parent directory using `tsx`:

```bash
# From ai-diagram-maker-ui root
cd d:\ai-diagram-maker\ai-diagram-maker-ui

# Run with default files
npx tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts

# With custom input/output
npx tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i custom.txt -o results.txt

# Or navigate to the script folder
cd scripts/d2-node-analyzer
npx tsx analyze-d2-nodes.ts
```

## Command-Line Options

```bash
Options:
  -i, --input <file>       Input file containing D2 code (default: "sample-d2-input.txt")
  -o, --output <file>      Output file for results (default: "d2-node-analysis-output.txt")
  -s, --separator <string> Separator between diagrams (default: "---DIAGRAM_SEPARATOR---")
  -h, --help               Show help message
```

## Examples

```bash
# Default usage (from parent directory)
cd d:\ai-diagram-maker\ai-diagram-maker-ui
npx tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts

# Custom input file
npx tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i my-diagrams.txt

# Custom input and output
npx tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i input.txt -o results.txt

# Show help
npx tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts --help
```

## Module Structure

- **analyze-d2-nodes.ts** - Main entry point with CLI
- **d2_analyzer.ts** - Core analysis logic (D2NodeAnalyzer class)
- **d2_splitter.ts** - Diagram splitting utilities
- **sample-d2-input.txt** - Sample input file
- **README-TYPESCRIPT.md** - This file

## Features (Same as Python Version)

✅ Extract node labels from D2 diagrams
✅ Extract inner fields from classes/tables
✅ Count unique nodes separately from connection references
✅ Extract diagram titles from markdown blocks
✅ Auto-detect multiple diagrams without separators
✅ Count implicit nodes (sequence diagram participants)
✅ Generate detailed per-diagram reports with summary

## Dependencies

This script uses dependencies from the parent project:
- **tsx** - TypeScript execution (from parent `ai-diagram-maker-ui`)
- **typescript** - TypeScript compiler (from parent)
- **@types/node** - Node.js type definitions (from parent)

No local `node_modules` or `package.json` needed!

## Key Features

1. **Type Safety**: Full TypeScript types and interfaces
2. **Module System**: ES Modules with clean imports
3. **CLI Parsing**: Simple argument parsing (no external dependencies)
4. **File I/O**: Node.js fs module
5. **Syntax**: Modern TypeScript/JavaScript
6. **No Build Step**: Run directly with tsx

## API Usage (Importing as Module)

```typescript
import { D2NodeAnalyzer } from './d2_analyzer.js';
import { autoSplitDiagrams } from './d2_splitter.js';

// Use in your own code
const analyzer = new D2NodeAnalyzer();
const diagrams = autoSplitDiagrams(d2Content);
const results = analyzer.analyzeMultipleDiagrams(diagrams);
const report = analyzer.formatResults(results);
```

## Verified Output

The TypeScript version produces identical results to the Python version:
- ✅ 5 diagrams detected
- ✅ 27 total unique nodes
- ✅ Same node counts per diagram
- ✅ Same field extraction
- ✅ Same output format
