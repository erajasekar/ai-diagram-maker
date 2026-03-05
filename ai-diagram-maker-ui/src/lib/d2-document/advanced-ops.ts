/**
 * Advanced D2 document operations for complex transformations
 * that go beyond simple property updates.
 */

import { EDGE_MATCH_COMPLEX_REGEX, EDGE_MATCH_QUOTED_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { DEFAULT_CONTENT_INDENT, MD_BLOCK_END, MD_BLOCK_START } from './constants';
import { LEADING_WHITESPACE_OPTIONAL_REGEX, LEADING_WHITESPACE_REGEX } from './regex';

/**
 * Updates markdown content within a D2 block.
 * Handles the |md ... | syntax by finding and replacing the entire markdown block.
 * 
 * @param lines - The mutable lines array
 * @param startLine - Start line of the element
 * @param endLine - End line of the element
 * @param newContent - New markdown content (without |md delimiters)
 * @returns Number of lines added or removed (delta)
 */
export function updateMarkdownContent(
  lines: string[],
  startLine: number,
  endLine: number,
  newContent: string
): number {
  if (startLine < 0 || endLine < 0 || !lines?.length) return 0;
  const safeEnd = Math.min(endLine, lines.length - 1);
  if (startLine > safeEnd) return 0;
  
  // Find the markdown block boundaries
  let mdStartLine = -1;
  let mdEndLine = -1;
  let indent = '  ';
  
  for (let i = startLine; i <= safeEnd; i++) {
    const line = lines[i];
    if (line == null) continue;
    const trimmed = line.trim();
    
    // Found start of markdown block
    if (trimmed.includes(MD_BLOCK_START)) {
      mdStartLine = i;
      const match = line.match(LEADING_WHITESPACE_REGEX);
      if (match) indent = match[1];
      continue;
    }
    
    // Found end of markdown block
    if (mdStartLine !== -1 && trimmed === MD_BLOCK_END) {
      mdEndLine = i;
      break;
    }
  }
  
  // If no markdown block found, don't do anything
  if (mdStartLine === -1) {
    return 0;
  }
  
  // Build new markdown lines
  const contentIndent = indent + DEFAULT_CONTENT_INDENT;
  const newLines: string[] = [
    `${indent}label: ${MD_BLOCK_START}`
  ];
  
  const contentLines = newContent.split('\n');
  contentLines.forEach(line => {
    newLines.push(`${contentIndent}${line}`);
  });
  
  newLines.push(`${indent}${MD_BLOCK_END}`);
  
  // Calculate how many lines to replace
  const oldLineCount = mdEndLine !== -1 ? (mdEndLine - mdStartLine + 1) : 1;
  const newLineCount = newLines.length;
  const delta = newLineCount - oldLineCount;
  
  // Replace the old markdown block with the new one
  lines.splice(mdStartLine, oldLineCount, ...newLines);
  
  return delta;
}

/**
 * Updates the connection type (arrow type) of an edge declaration.
 * Changes patterns like "a -> b" to "a <- b" or "a <-> b".
 * 
 * @param lines - The mutable lines array
 * @param startLine - Start line of the edge
 * @param endLine - End line of the edge
 * @param newConnectionType - New connection type (e.g., '->', '<-', '<->', '--')
 * @returns Number of lines changed (always 0 since we only modify, not add/remove)
 */
export function updateConnectionType(
  lines: string[],
  startLine: number,
  endLine: number,
  newConnectionType: string
): number {
  if (startLine < 0 || endLine < 0 || startLine >= lines.length) return 0;

  const line = lines[startLine];
  if (line == null) return 0;
  const trimmed = line.trim();

  // Try standard regex first (unquoted source/target)
  let match = trimmed.match(EDGE_MATCH_COMPLEX_REGEX);
  // Fallback for sequence diagrams with quoted source/target (e.g. "Login API" -> Database: "Label")
  if (!match) {
    match = trimmed.match(EDGE_MATCH_QUOTED_REGEX);
  }

  if (!match) return 0;

  const source = match[1];
  const oldConnectionType = match[2];
  const target = match[3];
  // Extract label and rest of line (including any opening brace)
  const label = match[4] || match[5] || match[6];

  // Don't change if it's already the desired type
  if (oldConnectionType === newConnectionType) return 0;

  // Get indentation
  const indent = line.match(LEADING_WHITESPACE_OPTIONAL_REGEX)?.[1] ?? '';

  // Build new line with updated connection type
  let newLine = `${indent}${source} ${newConnectionType} ${target}`;

  // Add label if it exists
  if (label) {
    // Check if label was quoted
    const hasQuotes = match[4] || match[5];
    if (hasQuotes) {
      newLine += `: "${label}"`;
    } else {
      newLine += `: ${label}`;
    }
  }

  // Add opening brace if it was on the same line
  if (trimmed.includes('{')) {
    newLine += ' {';
  }

  lines[startLine] = newLine;

  return 0; // No lines added or removed
}

