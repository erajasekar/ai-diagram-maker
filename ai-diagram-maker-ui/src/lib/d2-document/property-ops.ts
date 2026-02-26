/**
 * Line-level property operations for D2 source code.
 * Reads, writes, and removes properties within a given line range,
 * handling indentation, quoting, and block structure.
 */
import {
  HEX_COLOR_VALUE_REGEX,
  CSS_COLOR_FUNCTION_REGEX,
} from '@/lib/d2-parser/parser/regex-constants';
import {
  COLOR_PROPERTY_NAMES,
  DEFAULT_CONTENT_INDENT,
  QUOTED_PROPERTIES,
  STYLE_COLOR_PREFIXES,
  STYLE_PROPERTY_PREFIX,
} from './constants';
import {
  LEADING_WHITESPACE_OPTIONAL_REGEX,
  LEADING_WHITESPACE_REGEX,
  QUOTE_STRIP_REGEX,
  TRAILING_SEMICOLON_BRACE_REGEX,
} from './regex';

/**
 * Extracts the raw value string from a "key: value" line.
 * Handles quoted values (double and single quotes) and unquoted values.
 */
function extractValueFromLine(line: string | undefined, key: string): string | null {
  if (line == null || typeof line !== 'string') return null;
  const trimmed = line.trim();
  const prefix = `${key}:`;

  if (!trimmed.startsWith(prefix)) return null;

  let raw = trimmed.slice(prefix.length).trim();
  // Strip trailing inline comments and semicolons
  raw = raw.replace(TRAILING_SEMICOLON_BRACE_REGEX, '').trim();

  if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
    return raw.slice(1, -1);
  }
  return raw;
}

/**
 * Detects the indentation of the content lines inside a block.
 * Looks at existing property lines to determine the indent level.
 */
function detectContentIndent(lines: string[], startLine: number, endLine: number): string {
  for (let i = startLine + 1; i <= endLine; i++) {
    const line = lines[i];
    if (line == null) continue;
    const trimmed = line.trim();
    if (trimmed === '' || trimmed === '}' || trimmed === '{') continue;
    const match = line.match(LEADING_WHITESPACE_REGEX);
    if (match) return match[1];
  }
  return DEFAULT_CONTENT_INDENT;
}

/**
 * Determines whether a value should be quoted in D2 output.
 * URLs and values containing spaces should be quoted.
 */
function shouldQuote(property: string, value: string): boolean {
  const isColorProperty =
    COLOR_PROPERTY_NAMES.some((name) => property === name) ||
    STYLE_COLOR_PREFIXES.some((prefix) => property.startsWith(prefix));

  if (isColorProperty && (HEX_COLOR_VALUE_REGEX.test(value) || CSS_COLOR_FUNCTION_REGEX.test(value))) {
    return true;
  }

  if (QUOTED_PROPERTIES.includes(property as (typeof QUOTED_PROPERTIES)[number])) return true;
  if (value.includes(' ') || value.includes('"') || value.includes("'")) return true;
  if (value.startsWith('http://') || value.startsWith('https://')) return true;
  return false;
}

function formatValue(property: string, value: string): string {
  if (shouldQuote(property, value)) {
    return `"${value.replace(/"/g, '\\"')}"`;
  }
  return value;
}

/**
 * Normalizes a property key for matching.
 * "style.fill" matches line "style.fill:", "fill" matches "fill:"
 */
function propertyToLineKey(property: string): string {
  return property;
}

function countChars(input: string, ch: string): number {
  let count = 0;
  for (const c of input) {
    if (c === ch) count++;
  }
  return count;
}

/**
 * Returns true when the current line is in the direct scope of the selected block
 * (depth 1 relative to declaration line). This excludes nested child blocks.
 */
function isDirectScopeLine(
  lines: string[],
  startLine: number,
  lineIndex: number
): boolean {
  let depth = 0;
  for (let i = startLine; i <= lineIndex; i++) {
    const line = lines[i] ?? '';
    const depthAtLineStart = depth;

    if (i === lineIndex) {
      return depthAtLineStart === 1;
    }

    depth += countChars(line, '{') - countChars(line, '}');
  }

  return false;
}

/**
 * Get a property value from lines within a range.
 */
export function getProperty(lines: string[], startLine: number, endLine: number, property: string): string | null {
  if (startLine < 0 || endLine < 0 || !lines?.length) return null;
  const key = propertyToLineKey(property);
  const safeEnd = Math.min(endLine, lines.length - 1);
  if (startLine > safeEnd) return null;

  for (let i = startLine; i <= safeEnd; i++) {
    // Only read direct-scope properties for block selections.
    if (!isDirectScopeLine(lines, startLine, i)) continue;
    const val = extractValueFromLine(lines[i], key);
    if (val !== null) return val;
  }
  return null;
}

/**
 * Set a property value within a line range.
 * If the property already exists on a line, its value is replaced in-place.
 * If it doesn't exist, a new line is inserted inside the block.
 * If no block braces exist (single-line declaration), the line is expanded into a block.
 */
export function setProperty(lines: string[], startLine: number, endLine: number, property: string, value: string): number {
  if (startLine < 0 || endLine < 0 || !lines?.length) return 0;
  const key = propertyToLineKey(property);
  const safeEnd = Math.min(Math.max(endLine, 0), lines.length - 1);
  if (startLine > safeEnd) return 0;
  const formatted = formatValue(property, value);

  // Try to find and replace existing property
  for (let i = startLine; i <= safeEnd; i++) {
    const line = lines[i];
    if (line == null) continue;
    // Only update direct-scope properties (avoid nested child blocks).
    if (!isDirectScopeLine(lines, startLine, i)) continue;
    const trimmed = line.trim();
    if (trimmed.startsWith(`${key}:`)) {
      const indent = line.match(LEADING_WHITESPACE_OPTIONAL_REGEX)?.[1] ?? '';
      lines[i] = `${indent}${key}: ${formatted}`;
      return 0; // no lines added
    }
  }

  // Property doesn't exist yet -- insert it
  // Check if there's a block (look for closing brace)
  let closingBraceLine = -1;
  for (let i = safeEnd; i >= startLine; i--) {
    const line = lines[i];
    if (line != null && line.trim() === '}') {
      closingBraceLine = i;
      break;
    }
  }

  if (closingBraceLine !== -1) {
    // Block exists: insert before the closing brace
    const indent = detectContentIndent(lines, startLine, safeEnd);
    const newLine = `${indent}${key}: ${formatted}`;
    lines.splice(closingBraceLine, 0, newLine);
    return 1; // one line added
  }

  // No block -- check if the first line has an inline brace
  const firstLine = lines[startLine];
  if (firstLine == null) return 0;
  const trimmedFirst = firstLine.trim();
  if (trimmedFirst.includes('{') && trimmedFirst.includes('}')) {
    // Inline block like "myNode: Label { shape: rectangle }"
    // Expand to multi-line
    const baseIndent = firstLine.match(LEADING_WHITESPACE_OPTIONAL_REGEX)?.[1] ?? '';
    const contentIndent = baseIndent + DEFAULT_CONTENT_INDENT;
    const beforeBrace = trimmedFirst.slice(0, trimmedFirst.indexOf('{')).trim();
    const inBrace = trimmedFirst.slice(trimmedFirst.indexOf('{') + 1, trimmedFirst.lastIndexOf('}')).trim();

    const newLines: string[] = [`${baseIndent}${beforeBrace} {`];
    if (inBrace) {
      // Parse existing inline properties (semicolon or space separated)
      const props = inBrace.split(';').map(p => p.trim()).filter(Boolean);
      for (const p of props) {
        newLines.push(`${contentIndent}${p}`);
      }
    }
    newLines.push(`${contentIndent}${key}: ${formatted}`);
    newLines.push(`${baseIndent}}`);

    const linesAdded = newLines.length - 1; // -1 because we're replacing 1 line
    lines.splice(startLine, 1, ...newLines);
    return linesAdded;
  }

  if (!trimmedFirst.includes('{')) {
    // Simple declaration without block: "myNode: Label"
    // Convert to block form
    const baseIndent = firstLine.match(LEADING_WHITESPACE_OPTIONAL_REGEX)?.[1] ?? '';
    const contentIndent = baseIndent + DEFAULT_CONTENT_INDENT;

    const newLines = [
      `${firstLine.trimEnd()} {`,
      `${contentIndent}${key}: ${formatted}`,
      `${baseIndent}}`,
    ];
    const linesAdded = newLines.length - 1;
    lines.splice(startLine, 1, ...newLines);
    return linesAdded;
  }

  // Block with opening brace but no closing — append before end of range
  const indent = detectContentIndent(lines, startLine, safeEnd);
  const newLine = `${indent}${key}: ${formatted}`;
  lines.splice(safeEnd + 1, 0, newLine);
  return 1;
}

/**
 * Remove a property from lines within a range.
 * Returns the number of lines removed (negative).
 */
export function removeProperty(lines: string[], startLine: number, endLine: number, property: string): number {
  if (startLine < 0 || endLine < 0 || !lines?.length) return 0;
  const key = propertyToLineKey(property);
  const safeEnd = Math.min(endLine, lines.length - 1);
  if (startLine > safeEnd) return 0;

  for (let i = startLine; i <= safeEnd; i++) {
    const line = lines[i];
    if (line == null) continue;
    // Only remove direct-scope properties (avoid nested child blocks).
    if (!isDirectScopeLine(lines, startLine, i)) continue;
    const trimmed = line.trim();
    if (trimmed.startsWith(`${key}:`)) {
      lines.splice(i, 1);
      return -1; // one line removed
    }
  }
  return 0; // nothing removed
}

/**
 * Replace style property values across ALL lines in the document.
 * Only targets lines that are `style.*:` properties to avoid
 * accidentally replacing hex values in URLs, labels, or comments.
 */
export function replaceStyleValues(lines: string[], replacements: Record<string, string>): void {
  if (!replacements || Object.keys(replacements).length === 0) return;

  // Build a case-insensitive lookup map for hex color matching
  const lowerMap = new Map<string, string>();
  for (const [from, to] of Object.entries(replacements)) {
    lowerMap.set(from.toLowerCase(), to);
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line == null) continue;
    const trimmed = line.trim();

    // Only process style property lines and top-level color-bearing properties
    const isStyleProp = trimmed.startsWith(STYLE_PROPERTY_PREFIX);
    const isColorProp = COLOR_PROPERTY_NAMES.some((name) => trimmed.startsWith(`${name}:`));

    if (!isStyleProp && !isColorProp) continue;

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const rawValue = trimmed.slice(colonIdx + 1).trim().replace(QUOTE_STRIP_REGEX, '');
    const replacement = lowerMap.get(rawValue.toLowerCase());

    if (replacement !== undefined) {
      const indent = line.match(LEADING_WHITESPACE_OPTIONAL_REGEX)?.[1] ?? '';
      const keyPart = trimmed.slice(0, colonIdx + 1);
      const hadQuotes = trimmed.slice(colonIdx + 1).trim().startsWith('"');
      const newValue = hadQuotes ? ` "${replacement}"` : ` ${replacement}`;
      lines[i] = `${indent}${keyPart}${newValue}`;
    }
  }
}
