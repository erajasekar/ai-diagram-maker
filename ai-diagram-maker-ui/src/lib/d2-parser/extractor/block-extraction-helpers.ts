
import { sanitizeForCompare } from './utilities';
import { NODE_LABEL_PATTERN_REGEX, FIELD_LINE_REGEX } from '@/lib/d2-parser/parser/regex-constants';

/**
 * Checks if a composite ID represents a duplicate (e.g., 'users::users')
 * @param parent - The parent part of the ID
 * @param rhs - The right-hand side part of the ID
 * @returns true if the composite ID is a duplicate
 */
export function isDuplicateCompositeId(parent: string, rhs: string): boolean {
  if (parent === rhs) {
    return true;
  }

  try {
    return sanitizeForCompare(parent) === sanitizeForCompare(rhs);
  } catch {
    return false;
  }
}

/**
 * Checks if a line represents an ER diagram (sql_table)
 * @param lines - All lines in the code
 * @param startLine - Start line of the block
 * @param endLine - End line of the block
 * @returns true if it's a sql_table
 */
export function isSqlTableBlock(lines: string[], startLine: number, endLine: number): boolean {
  for (let li = startLine; li <= endLine; li++) {
    const trimmed = lines[li].trim();
    if (trimmed.includes('shape:') && trimmed.includes('sql_table')) {
      return true;
    }
  }
  return false;
}

/**
 * Checks if a block is a layer diagram node with nested children (but not sql_table)
 * @param lines - All lines in the code
 * @param startLine - Start line of the block
 * @param endLine - End line of the block
 * @returns true if it's a layer node with nested children
 */
export function isLayerNodeBlock(lines: string[], startLine: number, endLine: number): boolean {
  // First check it's NOT a sql_table
  if (isSqlTableBlock(lines, startLine, endLine)) {
    return false;
  }

  // Check for nested children blocks (e.g., "child_id: Child Label {")
  let braceLevel = 0;
  let hasNestedBlock = false;

  for (let li = startLine; li <= endLine; li++) {
    const trimmed = lines[li].trim();

    // Count braces to track nesting
    if (trimmed.includes('{')) {
      braceLevel++;
      // If we're already inside the parent block (braceLevel > 1), we found a nested child
      if (braceLevel > 1) {
        hasNestedBlock = true;
        break;
      }
    }
    if (trimmed.includes('}')) {
      braceLevel--;
    }
  }

  return hasNestedBlock;
}

/**
 * Extracts the field name from a field line
 * @param line - The line to parse
 * @returns The field name or null if not a field line
 */
export function extractFieldNameFromLine(line: string): string | null {
  // Match field lines like 'id: int {..}' or '+id: int'
  const fieldMatch = line.trim().match(FIELD_LINE_REGEX);
  if (fieldMatch) {
    return fieldMatch[2];
  }
  return null;
}

/**
 * Finds a field in a block by name
 * @param lines - All lines in the code
 * @param startLine - Start line of the parent block
 * @param endLine - End line of the parent block
 * @param fieldName - The field name to find
 * @returns The line number of the field, or -1 if not found
 */
export function findFieldInBlock(
  lines: string[],
  startLine: number,
  endLine: number,
  fieldName: string
): number {
  const sanitizedFieldName = sanitizeForCompare(fieldName);

  for (let li = startLine; li <= endLine; li++) {
    const extractedField = extractFieldNameFromLine(lines[li]);
    if (extractedField && sanitizeForCompare(extractedField) === sanitizedFieldName) {
      return li;
    }
  }

  return -1;
}

/**
 * Checks if an ID contains an inner edge pattern (e.g., contains '(' and '->')
 * @param id - The ID to check
 * @returns true if it's an inner edge
 */
export function isInnerEdgeId(id: string): boolean {
  return id.includes('(') && id.includes('->');
}

/**
 * Checks if an ID contains an edge pattern
 * @param id - The ID to check
 * @returns true if it's an edge
 */
export function isEdgeId(id: string): boolean {
  return id.includes('->') || id.includes('<-') || id.includes('--');
}

/**
 * Matches a label declaration in a line
 * @param line - The line to check
 * @returns The match result with declared ID and label, or null
 */
export function matchLabelDeclaration(line: string): { declaredId: string; label: string } | null {
  const declMatch = line.trim().match(NODE_LABEL_PATTERN_REGEX);
  if (declMatch) {
    return {
      declaredId: declMatch[1],
      label: declMatch[2].trim()
    };
  }
  return null;
}

/**
 * Finds a line by matching the right-hand side to a label
 * @param lines - All lines in the code
 * @param rhs - The right-hand side to match
 * @returns Object with line number and declared ID, or null
 */
export function findLineByLabel(
  lines: string[],
  rhs: string
): { lineNumber: number; declaredId: string } | null {
  const rhsSan = sanitizeForCompare(rhs);

  for (let i = 0; i < lines.length; i++) {
    const match = matchLabelDeclaration(lines[i]);
    if (match && sanitizeForCompare(match.label) === rhsSan) {
      return {
        lineNumber: i,
        declaredId: match.declaredId
      };
    }
  }

  return null;
}
