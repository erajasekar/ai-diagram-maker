/**
 * Scans D2 source lines to locate node and edge declarations by ID.
 * Returns line ranges that can be used by D2Selector for property operations.
 */

import type { LineRange } from './types';
import { EDGE_ARROW_PARTS_REGEX, QUOTED_LABEL_VALUE_REGEX } from './regex';

/**
 * Find the complete block range starting from a declaration line.
 * Tracks opening/closing braces to find where the block ends.
 * If no block (no braces), returns a single-line range.
 */
export function findBlockRange(lines: string[], startIndex: number): LineRange {
  const startLine = startIndex;
  let endLine = startIndex;

  const currentLine = lines[startIndex];
  if (!currentLine.includes('{')) {
    return { startLine, endLine };
  }

  let braceCount = 0;
  let foundOpen = false;

  for (let i = startIndex; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === '{') {
        braceCount++;
        foundOpen = true;
      } else if (ch === '}') {
        braceCount--;
      }
    }
    endLine = i;
    if (foundOpen && braceCount === 0) break;
  }

  return { startLine, endLine };
}

/**
 * Escape special regex characters in a string for safe use in RegExp.
 */
function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Find a node declaration by its ID and return the line range.
 * Supports simple IDs ("myNode") and dotted paths ("aws_cloud.vpc.ec2").
 *
 * For dotted paths, walks the hierarchy: finds the first segment's block,
 * then searches within it for the next segment, and so on.
 */
export function findNodeRange(lines: string[], nodeId: string): LineRange | null {
  if (nodeId.includes('.')) {
    return findDottedNodeRange(lines, nodeId);
  }
  return findSimpleNodeRange(lines, nodeId, 0, lines.length - 1);
}

/**
 * Find a simple (non-dotted) node declaration within a line range.
 */
function findSimpleNodeRange(lines: string[], nodeId: string, searchStart: number, searchEnd: number): LineRange | null {
  const escaped = escapeRegex(nodeId);
  const pattern = new RegExp(`^\\s*${escaped}\\s*:`);

  for (let i = searchStart; i <= searchEnd && i < lines.length; i++) {
    if (pattern.test(lines[i])) {
      return findBlockRange(lines, i);
    }
  }
  return null;
}

/**
 * Find a node by its dotted path (e.g., "aws_cloud.vpc.ec2").
 * Walks each segment of the path, narrowing the search range at each level.
 */
function findDottedNodeRange(lines: string[], dottedId: string): LineRange | null {
  const segments = dottedId.split('.');

  let searchStart = 0;
  let searchEnd = lines.length - 1;

  for (let s = 0; s < segments.length; s++) {
    const segment = segments[s];
    const range = findSimpleNodeRange(lines, segment, searchStart, searchEnd);
    if (!range) return null;

    if (s === segments.length - 1) {
      return range;
    }

    // Narrow search to inside this block (skip the declaration line)
    searchStart = range.startLine + 1;
    searchEnd = range.endLine;
  }

  return null;
}

/**
 * Find an edge declaration by its pattern string (e.g., "a -> b").
 * Parses source and target from the pattern, then scans lines for a matching edge.
 * Supports occurrence indexing (e.g., finding the 2nd "a -> b" in the file).
 */
export function findEdgeRange(lines: string[], edgeId: string, occurrence: number = 1): LineRange | null {
  const arrowMatch = edgeId.match(EDGE_ARROW_PARTS_REGEX);
  if (!arrowMatch) return null;

  const source = arrowMatch[1].trim();
  const target = arrowMatch[3].trim();

  let found = 0;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!containsArrow(trimmed)) continue;

    // Extract just the edge part (before any colon that starts a label)
    const edgePart = extractEdgePart(trimmed);
    const lineArrow = edgePart.match(EDGE_ARROW_PARTS_REGEX);
    if (!lineArrow) continue;

    const lineSource = lineArrow[1].trim();
    const lineTarget = lineArrow[2].trim();

    if (matchesNodeId(lineSource, source) && matchesNodeId(lineTarget, target)) {
      found++;
      if (found === occurrence) {
        return findBlockRange(lines, i);
      }
    }
  }

  return null;
}

/**
 * Check if a line contains any D2 arrow operators.
 */
export function containsArrow(line: string): boolean {
  return line.includes('->') || line.includes('<-') || line.includes('--');
}

/**
 * Extract the edge declaration part from a line, stripping labels and blocks.
 * "a -> b: 'label' { ... }" => "a -> b"
 */
export function extractEdgePart(trimmed: string): string {
  // Split at the first colon that's NOT part of an arrow
  // Be careful: "a -> b: label" -- the colon after b is the label separator
  const colonIdx = findLabelColon(trimmed);
  const base = colonIdx !== -1 ? trimmed.slice(0, colonIdx) : trimmed;
  // Also strip any trailing brace
  return base.replace(/\s*\{.*$/, '').trim();
}

/**
 * Extract the edge label from a trimmed edge declaration line, if present.
 * "a -> b: \"Evaluate\" { ... }" => "Evaluate"
 * "a -> b: Yes" => "Yes"
 * "a -> b" => null
 */
export function extractEdgeLabel(trimmed: string): string | null {
  const colonIdx = findLabelColon(trimmed);
  if (colonIdx === -1) return null;
  const afterColon = trimmed.slice(colonIdx + 1).trim();
  if (!afterColon) return null;
  // Strip optional block { ... }
  const beforeBrace = afterColon.split('{')[0].trim();
  if (!beforeBrace) return null;
  const m = beforeBrace.match(QUOTED_LABEL_VALUE_REGEX);
  return m ? m[1].replace(/\\"/g, '"') : beforeBrace;
}

/**
 * Find the position of the label colon in an edge declaration.
 * Returns -1 if no label colon found.
 * Needs to skip colons that are part of the edge syntax itself.
 */
function findLabelColon(line: string): number {
  // After all arrow characters are consumed, the next colon is the label colon
  let pastArrow = false;
  for (let i = 0; i < line.length; i++) {
    if (!pastArrow) {
      if (line[i] === '-' || line[i] === '<' || line[i] === '>') {
        pastArrow = true;
      }
      continue;
    }
    // We're past the first arrow character; skip remaining arrow chars
    if (line[i] === '-' || line[i] === '<' || line[i] === '>') continue;
    // Skip whitespace after arrow
    if (line[i] === ' ' || line[i] === '\t') continue;
    // Now we're in the target node; find colon after target
    // The target ends at a colon, space-then-brace, or end of line
    for (let j = i; j < line.length; j++) {
      if (line[j] === ':') return j;
      if (line[j] === '{') return -1;
    }
    return -1;
  }
  return -1;
}

/**
 * Check if two node ID references match, accounting for dotted paths.
 * "ec2" matches "ec2", "vpc.ec2" matches "ec2" (last segment), etc.
 */
function matchesNodeId(lineId: string, searchId: string): boolean {
  if (lineId === searchId) return true;
  // Allow matching by last segment for nested nodes
  const lineLeaf = lineId.includes('.') ? lineId.split('.').pop() : lineId;
  const searchLeaf = searchId.includes('.') ? searchId.split('.').pop() : searchId;
  return lineLeaf === searchLeaf;
}
