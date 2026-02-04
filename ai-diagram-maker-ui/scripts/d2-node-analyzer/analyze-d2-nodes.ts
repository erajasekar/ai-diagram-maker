#!/usr/bin/env node
/**
 * D2 Node Analyzer
 * Parses D2 diagram code and counts unique node labels with nested field extraction
 * 
 * This script reads D2 code from an input file, extracts all node labels and their inner fields,
 * and outputs counts including both unique labels and connection references.
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { D2NodeAnalyzer } from './d2_analyzer.js';
import { autoSplitDiagrams, filterEmptyDiagrams } from './d2_splitter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface Options {
  input: string;
  output: string;
  separator: string;
}

function parseArgs(): Options {
  const args = process.argv.slice(2);
  const options: Options = {
    input: 'sample-d2-input.txt',
    output: 'd2-node-analysis-output.txt',
    separator: '---DIAGRAM_SEPARATOR---'
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if ((arg === '-i' || arg === '--input') && args[i + 1]) {
      options.input = args[++i];
    } else if ((arg === '-o' || arg === '--output') && args[i + 1]) {
      options.output = args[++i];
    } else if ((arg === '-s' || arg === '--separator') && args[i + 1]) {
      options.separator = args[++i];
    } else if (arg === '-h' || arg === '--help') {
      console.log(`
D2 Node Analyzer - Analyze D2 diagram code and count node labels with fields

Usage:
  tsx analyze-d2-nodes.ts [options]

Options:
  -i, --input <file>       Input file containing D2 code (default: sample-d2-input.txt)
  -o, --output <file>      Output file for results (default: d2-node-analysis-output.txt)
  -s, --separator <string> Separator between diagrams (default: ---DIAGRAM_SEPARATOR---)
  -h, --help               Show this help message

Examples:
  tsx analyze-d2-nodes.ts
  tsx analyze-d2-nodes.ts -i custom-input.txt
  tsx analyze-d2-nodes.ts -i input.txt -o output.txt
      `);
      process.exit(0);
    }
  }

  return options;
}

function main(): number {
  const options = parseArgs();
  
  // Resolve paths relative to the script directory
  const inputPath = resolve(__dirname, options.input);
  const outputPath = resolve(__dirname, options.output);
  
  // Check if input file exists
  if (!existsSync(inputPath)) {
    console.error(`Error: Input file not found: ${inputPath}`);
    console.error(`Please create the file or specify a different input file with -i`);
    return 1;
  }
  
  // Read input file
  console.log(`Reading D2 code from: ${inputPath}`);
  const content = readFileSync(inputPath, 'utf-8');
  
  // Try to split by separator first
  let diagrams: string[];
  if (content.includes(options.separator)) {
    diagrams = content.split(options.separator).map(d => d.trim()).filter(d => d);
  } else {
    // Auto-detect diagram boundaries by finding title blocks
    diagrams = autoSplitDiagrams(content);
  }
  
  // Filter out empty or nearly empty diagrams
  diagrams = filterEmptyDiagrams(diagrams, 3);
  
  console.log(`Found ${diagrams.length} diagram(s) to analyze`);
  
  // Analyze diagrams
  const analyzer = new D2NodeAnalyzer();
  const results = analyzer.analyzeMultipleDiagrams(diagrams);
  
  // Format and save results
  const outputText = analyzer.formatResults(results);
  
  writeFileSync(outputPath, outputText, 'utf-8');
  
  console.log(`\nAnalysis complete!`);
  console.log(`Results saved to: ${outputPath}`);
  console.log(`\nQuick Summary:`);
  console.log(`  - Diagrams analyzed: ${diagrams.length}`);
  
  const allLabels = new Set<string>();
  for (const r of results) {
    for (const label of Object.keys(r.label_counts)) {
      allLabels.add(label);
    }
  }
  console.log(`  - Total unique node labels: ${allLabels.size}`);
  
  // Also print to console
  console.log('\n' + outputText);
  
  return 0;
}

// Run the main function
process.exit(main());
