/**
 * Structural operations for the D2 document abstraction.
 *
 * These operate on whole blocks of lines (delete a range, insert lines,
 * locate all edges that reference a node) rather than on individual
 * property values.  They are the building blocks for the higher-level
 * deleteNode / deleteEdge / addNode / addEdge / reparentNode methods on
 * D2Code.
 */

import type { LineRange, EdgeForNode } from './types';
import { findBlockRange, containsArrow, extractEdgePart, extractEdgeLabel } from './line-scanner';
import { EDGE_ARROW_PARTS_REGEX, LEADING_WHITESPACE_REGEX, LEADING_WHITESPACE_OPTIONAL_REGEX } from './regex';

// ─── Low-level line-array primitives ────────────────────────────────────────

/**
 * Splice out the lines in [startLine, endLine] (inclusive).
 * Returns the delta — always a negative number equal to -(count removed).
 */
export function deleteRange(lines: string[], startLine: number, endLine: number): number {
  if (startLine < 0 || endLine < 0 || startLine > endLine || startLine >= lines.length) return 0;
  const safeEnd = Math.min(endLine, lines.length - 1);
  const count = safeEnd - startLine + 1;
  lines.splice(startLine, count);
  return -count;
}

/**
 * Insert `newLines` at position `atLine` (shifting everything after it down).
 * Returns the delta — always equal to newLines.length.
 */
export function insertLines(lines: string[], atLine: number, newLines: string[]): number {
  if (newLines.length === 0) return 0;
  const safeAt = Math.max(0, Math.min(atLine, lines.length));
  lines.splice(safeAt, 0, ...newLines);
  return newLines.length;
}

// ─── Edge scanning ──────────────────────────────────────────────────────────

/**
 * Returns true if `edgeSide` (the source or target of an arrow) references
 * the given `nodeId`.
 *
 * Handles three cases:
 *   - Exact match:      "server" references "server"
 *   - Child reference:  "vpc.ec2" references "vpc" (the parent being deleted)
 *   - Leaf match:       "ec2" references "vpc.ec2" (abbreviated edge notation)
 */
function referencesNode(edgeSide: string, nodeId: string): boolean {
  if (edgeSide === nodeId) return true;
  if (edgeSide.startsWith(nodeId + '.')) return true;
  const edgeLeaf = edgeSide.includes('.') ? edgeSide.split('.').pop()! : edgeSide;
  const nodeLeaf = nodeId.includes('.') ? nodeId.split('.').pop()! : nodeId;
  return edgeLeaf === nodeLeaf;
}

/**
 * Scan all lines and return the block range of every edge that references
 * the given nodeId (as source, target, or child of the node being removed).
 *
 * Ranges are returned in document order.  The caller should process them in
 * reverse to avoid line-offset drift when deleting.
 */
export function findAllEdgeRangesForNode(lines: string[], nodeId: string): LineRange[] {
  const ranges: LineRange[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!containsArrow(trimmed)) continue;

    const edgePart = extractEdgePart(trimmed);
    const arrowMatch = edgePart.match(/(.+?)\s*(?:-->|->|<--|<-|<->|--)\s*(.+)/);
    if (!arrowMatch) continue;

    const source = arrowMatch[1].trim();
    const target = arrowMatch[2].trim();

    if (referencesNode(source, nodeId) || referencesNode(target, nodeId)) {
      const range = findBlockRange(lines, i);
      ranges.push(range);
      i = range.endLine;
    }
  }

  return ranges;
}

/**
 * Returns all edges that reference the given nodeId, classified as incoming
 * (target is nodeId) or outgoing (source is nodeId). Used to reconnect
 * flows when deleting a node (e.g. Process -> Decision -> End becomes Process -> End).
 */
export function findAllEdgesForNode(
  lines: string[],
  nodeId: string
): { incoming: EdgeForNode[]; outgoing: EdgeForNode[] } {
  const incoming: EdgeForNode[] = [];
  const outgoing: EdgeForNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!containsArrow(trimmed)) continue;

    const edgePart = extractEdgePart(trimmed);
    const arrowMatch = edgePart.match(EDGE_ARROW_PARTS_REGEX);
    if (!arrowMatch) continue;

    const source = arrowMatch[1].trim();
    const target = arrowMatch[2].trim();
    const label = extractEdgeLabel(trimmed);

    if (referencesNode(target, nodeId) && referencesNode(source, nodeId)) {
      // Self-loop on the deleted node
      continue;
    }
    if (referencesNode(target, nodeId)) {
      incoming.push({ source, target, label });
    }
    if (referencesNode(source, nodeId)) {
      outgoing.push({ source, target, label });
    }
  }

  return { incoming, outgoing };
}

// ─── Indent helpers ─────────────────────────────────────────────────────────

/**
 * Detect the indentation string used for content lines inside a block.
 * Falls back to the parent declaration's indent + 2 spaces if the block is empty.
 */
export function detectContentIndent(lines: string[], blockStart: number, blockEnd: number): string {
  for (let i = blockStart + 1; i <= blockEnd; i++) {
    const line = lines[i];
    if (line == null) continue;
    const trimmed = line.trim();
    if (trimmed === '' || trimmed === '}') continue;
    const match = line.match(LEADING_WHITESPACE_REGEX);
    if (match) return match[1];
  }
  const parentIndent = lines[blockStart]?.match(LEADING_WHITESPACE_OPTIONAL_REGEX)?.[1] ?? '';
  return parentIndent + '  ';
}

/**
 * Re-indent a block of extracted lines so that their base indentation
 * becomes `targetBaseIndent`.
 *
 * All lines share a common base indent (the indent of the first non-empty
 * line); that prefix is replaced with `targetBaseIndent` while preserving
 * the relative indentation of deeper lines.
 */
export function reindentBlock(extractedLines: string[], targetBaseIndent: string): string[] {
  if (extractedLines.length === 0) return [];

  let currentBaseIndent = '';
  for (const line of extractedLines) {
    if (line.trim() === '') continue;
    currentBaseIndent = line.match(LEADING_WHITESPACE_OPTIONAL_REGEX)?.[1] ?? '';
    break;
  }

  return extractedLines.map((line) => {
    if (line.trim() === '') return '';
    if (line.startsWith(currentBaseIndent)) {
      return targetBaseIndent + line.slice(currentBaseIndent.length);
    }
    return line;
  });
}

/**
 * Find the line index of the closing `}` at the top level of a block whose
 * declaration is at `blockStart`.  Returns -1 if no closing brace is found.
 */
export function findClosingBraceLine(lines: string[], blockStart: number, blockEnd: number): number {
  for (let i = blockEnd; i >= blockStart; i--) {
    if (lines[i]?.trim() === '}') return i;
  }
  return -1;
}
