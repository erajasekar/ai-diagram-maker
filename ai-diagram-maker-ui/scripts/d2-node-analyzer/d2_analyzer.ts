/**
 * D2 Node Analyzer Core
 * Handles parsing and analysis of D2 diagram code
 */

export interface ParseResult {
  label_counts: Record<string, number>;
  reference_counts: Record<string, number>;
  node_map: Record<string, string>;
  node_fields: Record<string, string[]>;
  diagram_title: string;
}

export interface DiagramResult {
  diagram_number: number;
  diagram_title: string;
  total_unique_nodes: number;
  total_references: number;
  label_counts: Record<string, number>;
  reference_counts: Record<string, number>;
  node_map: Record<string, string>;
  node_fields: Record<string, string[]>;
}

export class D2NodeAnalyzer {
  private nodePattern: RegExp;
  private connectionPattern: RegExp;
  private excludedKeywords: Set<string>;

  // State tracking
  private nodeMap: Record<string, string>;
  private labelCounts: Map<string, number>;
  private referenceCounts: Map<string, number>;
  private diagramTitle: string | null;
  private nodeFields: Map<string, string[]>;
  private currentNode: string | null;
  private braceDepth: number;

  private normalizeLabel(label: string): string {
    return label
      .replace(/\\n/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  constructor() {
    // Patterns to match D2 structures
    this.nodePattern = /^([A-Za-z][A-Za-z0-9_]*)\s*:\s*(?:([^{]+?)\s*)?\{/;
    this.connectionPattern = /([A-Za-z][A-Za-z0-9_.]*)\s*(?:->|-->|<-|<--|<->|--)\s*([A-Za-z][A-Za-z0-9_]*)/g;

    // Keywords to exclude (not actual nodes)
    this.excludedKeywords = new Set([
      'title', 'label', 'shape', 'style', 'fill', 'near', 'md',
      'top', 'center', 'bottom', 'left', 'right', 'top-center',
      'bottom-center', 'left-center', 'right-center', 'direction',
      'stroke', 'stroke-width', 'stroke-dash', 'constraint', 'font-size'
    ]);

    // Initialize state
    this.nodeMap = {};
    this.labelCounts = new Map();
    this.referenceCounts = new Map();
    this.diagramTitle = null;
    this.nodeFields = new Map();
    this.currentNode = null;
    this.braceDepth = 0;
  }

  /**
   * Parse D2 code and extract node labels with their fields
   */
  parseD2Code(d2Code: string): ParseResult {
    // Reset for each diagram
    this.nodeMap = {};
    this.labelCounts = new Map();
    this.referenceCounts = new Map();
    this.diagramTitle = null;
    this.nodeFields = new Map();
    this.currentNode = null;
    this.braceDepth = 0;

    const lines = d2Code.split('\n');
    let inMultilineLabel = false;
    let inTitleBlock = false;

    for (let lineNum = 0; lineNum < lines.length; lineNum++) {
      const line = lines[lineNum];
      const stripped = line.trim();

      // Handle multiline labels (|md ... |)
      if (stripped.includes('|md')) {
        inMultilineLabel = true;
        const prevLines = lines.slice(Math.max(0, lineNum - 5), lineNum).join('');
        if (prevLines.includes('title')) {
          inTitleBlock = true;
        }
        continue;
      }

      if (stripped === '|' && inMultilineLabel) {
        inMultilineLabel = false;
        inTitleBlock = false;
        continue;
      }

      if (inMultilineLabel) {
        if (inTitleBlock && stripped && !stripped.startsWith('*')) {
          const titleText = stripped.replace(/^#+\s*/, '').trim();
          if (titleText && !this.diagramTitle) {
            this.diagramTitle = titleText;
          }
        }
        continue;
      }

      // Skip empty lines, comments
      if (!stripped || stripped.startsWith('#')) {
        continue;
      }

      // Skip pure style/config lines
      if (['style.', 'stroke', 'near:', 'direction:'].some(k => stripped.startsWith(k))) {
        continue;
      }

      // Check for node definitions
      if (stripped.includes('{') && !stripped.includes('}')) {
        const nodeMatch = stripped.match(this.nodePattern);
        if (nodeMatch) {
          const identifier = nodeMatch[1].trim();
          const label = this.normalizeLabel(nodeMatch[2] ? nodeMatch[2].trim() : identifier);

          if (!this.excludedKeywords.has(identifier)) {
            this.nodeMap[identifier] = label;
            this.labelCounts.set(label, (this.labelCounts.get(label) || 0) + 1);
            this.currentNode = identifier;
            this.braceDepth += 1;
          }
          continue;
        }
      }

      // Track closing braces
      if (stripped.includes('}')) {
        const closeCount = (stripped.match(/}/g) || []).length;
        this.braceDepth -= closeCount;
        if (this.braceDepth === 0) {
          this.currentNode = null;
        }
      }

      // Extract fields inside nodes
      if (this.currentNode && stripped.includes(':') &&
        !stripped.includes('->') && !stripped.includes('--') && !stripped.includes('<-')) {
        const openBraces = (stripped.match(/\{/g) || []).length;
        const closeBraces = (stripped.match(/}/g) || []).length;

        if (openBraces > closeBraces) {
          continue;
        }

        const parts = stripped.split(':', 2);
        const fieldName = parts[0].trim();

        if (fieldName &&
          !this.excludedKeywords.has(fieldName) &&
          !fieldName.startsWith('style') &&
          !fieldName.startsWith('stroke') &&
          !fieldName.startsWith('(') &&
          !fieldName.startsWith('*') &&
          fieldName !== 'near' &&
          fieldName !== 'direction') {
          const fields = this.nodeFields.get(this.currentNode) || [];
          if (!fields.includes(fieldName)) {
            fields.push(fieldName);
            this.nodeFields.set(this.currentNode, fields);
          }
        }
        continue;
      }

      // Check for connections
      const connMatches = [...stripped.matchAll(this.connectionPattern)];
      if (connMatches.length > 0) {
        for (const match of connMatches) {
          const source = match[1];
          const target = match[2];

          const sourceId = source.split('.').pop()!;
          const targetId = target.split('.').pop()!;

          // For implicit nodes (sequence diagram participants)
          if (!this.excludedKeywords.has(sourceId) && !(sourceId in this.nodeMap)) {
            const normalized = this.normalizeLabel(sourceId);
            this.nodeMap[sourceId] = normalized;
            this.labelCounts.set(normalized, (this.labelCounts.get(normalized) || 0) + 1);
          }

          if (!this.excludedKeywords.has(targetId) && !(targetId in this.nodeMap)) {
            const normalized = this.normalizeLabel(targetId);
            this.nodeMap[targetId] = normalized;
            this.labelCounts.set(normalized, (this.labelCounts.get(normalized) || 0) + 1);
          }

          const sourceLabel = this.normalizeLabel(this.nodeMap[sourceId] || sourceId);
          const targetLabel = this.normalizeLabel(this.nodeMap[targetId] || targetId);

          if (!this.excludedKeywords.has(sourceId)) {
            this.referenceCounts.set(sourceLabel, (this.referenceCounts.get(sourceLabel) || 0) + 1);
          }
          if (!this.excludedKeywords.has(targetId)) {
            this.referenceCounts.set(targetLabel, (this.referenceCounts.get(targetLabel) || 0) + 1);
          }
        }
      }
    }

    return {
      label_counts: Object.fromEntries(this.labelCounts),
      reference_counts: Object.fromEntries(this.referenceCounts),
      node_map: this.nodeMap,
      node_fields: Object.fromEntries(this.nodeFields),
      diagram_title: this.diagramTitle || "Untitled Diagram"
    };
  }

  /**
   * Analyze multiple D2 diagrams
   */
  analyzeMultipleDiagrams(d2Codes: string[]): DiagramResult[] {
    const results: DiagramResult[] = [];

    for (let idx = 0; idx < d2Codes.length; idx++) {
      const d2Code = d2Codes[idx];
      const parseResult = this.parseD2Code(d2Code);

      results.push({
        diagram_number: idx + 1,
        diagram_title: parseResult.diagram_title,
        total_unique_nodes: Object.keys(parseResult.label_counts).length,
        total_references: Object.values(parseResult.reference_counts).reduce((a, b) => a + b, 0),
        label_counts: parseResult.label_counts,
        reference_counts: parseResult.reference_counts,
        node_map: parseResult.node_map,
        node_fields: parseResult.node_fields
      });
    }

    return results;
  }

  /**
   * Format analysis results as a readable string
   */
  formatResults(results: DiagramResult[]): string {
    const output: string[] = [];
    const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

    output.push("=".repeat(80));
    output.push("D2 NODE ANALYSIS REPORT");
    output.push(`Generated: ${now}`);
    output.push("=".repeat(80));
    output.push("");

    for (const result of results) {
      output.push(`\n${"=".repeat(80)}`);
      output.push(`DIAGRAM #${result.diagram_number}: ${result.diagram_title}`);
      output.push("=".repeat(80));
      output.push(`Total Unique Node Labels: ${result.total_unique_nodes}`);
      output.push(`Total Connection References: ${result.total_references}`);
      output.push("");

      // Node Labels
      output.push("Node Labels - Unique Count:");
      output.push("-".repeat(40));
      const sortedLabels = Object.keys(result.label_counts).sort();
      for (const label of sortedLabels) {
        output.push(`  ${label.padEnd(40)} : ${result.label_counts[label]}`);
      }
      output.push("");

      // Node Fields
      if (Object.keys(result.node_fields).length > 0) {
        const hasFields = Object.values(result.node_fields).some(fields => fields.length > 0);
        if (hasFields) {
          output.push("Node Fields - Inner Structure:");
          output.push("-".repeat(40));
          const sortedNodeIds = Object.keys(result.node_fields).sort();
          for (const nodeId of sortedNodeIds) {
            const fields = result.node_fields[nodeId];
            if (fields.length > 0) {
              const nodeLabel = result.node_map[nodeId] || nodeId;
              output.push(`  ${nodeLabel}:`);
              for (const field of fields) {
                output.push(`    - ${field}`);
              }
              output.push("");
            }
          }
        }
      }

      // Reference Counts
      if (Object.keys(result.reference_counts).length > 0) {
        output.push("Connection References - Usage Count:");
        output.push("-".repeat(40));
        const sortedRefs = Object.entries(result.reference_counts)
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
        for (const [label, count] of sortedRefs) {
          output.push(`  ${label.padEnd(40)} : ${count}`);
        }
        output.push("");
      }
    }

    // Summary
    output.push(`\n${"=".repeat(80)}`);
    output.push("SUMMARY");
    output.push("=".repeat(80));
    output.push(`Total Diagrams Analyzed: ${results.length}`);

    const allLabels = new Map<string, number>();
    const allReferences = new Map<string, number>();
    for (const result of results) {
      for (const [label, count] of Object.entries(result.label_counts)) {
        allLabels.set(label, (allLabels.get(label) || 0) + count);
      }
      for (const [label, count] of Object.entries(result.reference_counts)) {
        allReferences.set(label, (allReferences.get(label) || 0) + count);
      }
    }

    output.push(`Total Unique Node Labels Across All Diagrams: ${allLabels.size}`);
    output.push("");
    output.push("All Node Labels:");
    output.push("-".repeat(40));

    const sortedAllLabels = [...allLabels.keys()].sort();
    for (const label of sortedAllLabels) {
      output.push(`  ${label.padEnd(40)} : ${allLabels.get(label)}`);
    }

    if (allReferences.size > 0) {
      output.push("");
      output.push("Most Referenced in Connections:");
      output.push("-".repeat(40));
      const top10 = [...allReferences.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
      for (const [label, count] of top10) {
        output.push(`  ${label.padEnd(40)} : ${count}`);
      }
    }

    output.push("");
    output.push("=".repeat(80));

    return output.join("\n");
  }
}
