/**
 * D2 code completeness checker
 * Validates if D2 code has all blocks properly closed before compilation
 */

export interface D2ParseResult {
  isComplete: boolean;
  braceCount: number;
  inPipeBlock: boolean;
  pipeBlockDelimiter: string;
  totalLines: number;
}

/**
 * Checks if D2 code is complete and ready for compilation
 * Handles:
 * - Curly brace balance for nested D2 blocks
 * - Pipe block boundaries with variable delimiters (|, ||, |||, etc.)
 * - Ignores syntax inside pipe blocks to avoid false positives
 * 
 * @param d2Code - The D2 code string to validate
 * @returns boolean - true if code is complete and ready for compilation
 */
import { NEWLINE_SPLIT_REGEX, PIPE_BLOCK_START_REGEX } from './d2-parser/parser/regex-constants';

export function isD2CodeComplete(d2Code: string): boolean {
  let braceCount = 0;
  let inPipeBlock = false;
  let pipeBlockDelimiter = '';

  const lines = d2Code.split(NEWLINE_SPLIT_REGEX);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for pipe block start (|+lang format, supporting multiple pipes)
    const pipeStartMatch = line.match(PIPE_BLOCK_START_REGEX);
    if (pipeStartMatch && !inPipeBlock) {
      inPipeBlock = true;
      pipeBlockDelimiter = pipeStartMatch[1]; // Store the exact pipe sequence (|, ||, |||, etc.)
      continue;
    }

    // Check for pipe block end (matching delimiter)
    if (inPipeBlock && line.trim() === pipeBlockDelimiter) {
      inPipeBlock = false;
      pipeBlockDelimiter = '';
      continue;
    }

    // Skip processing if we're inside a pipe block
    if (inPipeBlock) {
      continue;
    }

    // Count braces outside of pipe blocks
    for (const char of line) {
      if (char === '{') {
        braceCount++;
      } else if (char === '}') {
        braceCount--;
      }
    }
  }

  return braceCount === 0 && !inPipeBlock;
}

/**
 * Extended version that returns detailed parsing information
 * Useful for debugging and testing
 */

export function parseD2Code(d2Code: string): D2ParseResult {
  let braceCount = 0;
  let inPipeBlock = false;
  let pipeBlockDelimiter = '';

  const lines = d2Code.split(NEWLINE_SPLIT_REGEX);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for pipe block start (|+lang format, supporting multiple pipes)
    const pipeStartMatch = line.match(PIPE_BLOCK_START_REGEX);
    if (pipeStartMatch && !inPipeBlock) {
      inPipeBlock = true;
      pipeBlockDelimiter = pipeStartMatch[1];
      continue;
    }

    // Check for pipe block end (matching delimiter)
    if (inPipeBlock && line.trim() === pipeBlockDelimiter) {
      inPipeBlock = false;
      pipeBlockDelimiter = '';
      continue;
    }

    // Skip processing if we're inside a pipe block
    if (inPipeBlock) {
      continue;
    }

    // Count braces outside of pipe blocks
    for (const char of line) {
      if (char === '{') {
        braceCount++;
      } else if (char === '}') {
        braceCount--;
      }
    }
  }

  return {
    isComplete: braceCount === 0 && !inPipeBlock,
    braceCount,
    inPipeBlock,
    pipeBlockDelimiter,
    totalLines: lines.length
  };
}

/**
 * Extracts the title from D2 code
 * Looks for title block with various label formats:
 * 
 * Examples:
 *   1. Markdown label in pipe block:
 *      title: {
 *        label: |md
 *          # Payment Processing Architecture
 *          *High-level system overview*
 *        |
 *      }
 * 
 *   2. Quoted label:
 *      title: {
 *        label: "Simple Title"
 *      }
 * 
 *   3. Inline quoted title:
 *      title: "Simple Title"
 * 
 * @param d2Code - The D2 code string to parse
 * @returns The extracted title or null if not found
 */
import {
  INLINE_TITLE_REGEX,
  QUOTED_LABEL_REGEX,
  LABEL_PIPE_REGEX,
  LABEL_PROPERTY_REGEX,
  HEADING_REGEX,
  MD_BOLD_STAR,
  MD_ITALIC_STAR,
  MD_BOLD_UNDER,
  MD_ITALIC_UNDER,
  MD_STRIKE,
  MD_CODE,
  MD_LINK
} from './d2-parser/parser/regex-constants';

export function extractTitleFromD2Code(d2Code: string): string | null {
  if (!d2Code || !d2Code.trim()) {
    return null;
  }

  try {
    const lines = d2Code.split(NEWLINE_SPLIT_REGEX);
    let inTitleBlock = false;
    let inLabelPipeBlock = false;
    let pipeDelimiter = '';
    const titleLines: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmedLine = line.trim();

      // Check if we're entering the title block
      if (!inTitleBlock && trimmedLine.startsWith('title:')) {
        inTitleBlock = true;

        // Check if title is inline: title: "some title"
        const inlineTitleMatch = trimmedLine.match(INLINE_TITLE_REGEX);
        if (inlineTitleMatch) {
          return inlineTitleMatch[1].trim();
        }
        continue;
      }

      // If we're in the title block
      if (inTitleBlock) {
        // Check for label with quoted string: label: "title text"
        if (trimmedLine.startsWith('label:')) {
          const quotedMatch = trimmedLine.match(QUOTED_LABEL_REGEX);
          if (quotedMatch) {
            return quotedMatch[1].trim();
          }
          // Unquoted label (e.g. label: Recursive Factorial Algorithm (Python))
          const unquotedMatch = trimmedLine.match(LABEL_PROPERTY_REGEX);
          if (unquotedMatch) {
            const value = unquotedMatch[1].trim();
            // Pipe block starts with |; don't treat as title
            if (value.length > 0 && !value.startsWith('|')) {
              return value;
            }
          }
        }

        // Check if we're starting the label pipe block
        const labelPipeMatch = line.match(LABEL_PIPE_REGEX);
        if (labelPipeMatch && !inLabelPipeBlock) {
          inLabelPipeBlock = true;
          pipeDelimiter = labelPipeMatch[1];
          continue;
        }

        // Check if we're ending the label pipe block
        if (inLabelPipeBlock && trimmedLine === pipeDelimiter) {
          inLabelPipeBlock = false;
          // We've collected the title, now extract it
          break;
        }

        // Collect title content from inside the pipe block
        if (inLabelPipeBlock) {
          titleLines.push(line);
          continue;
        }

        // If we hit a closing brace at the title block level, we're done
        if (trimmedLine === '}') {
          break;
        }
      }
    }

    // Process collected title lines
    if (titleLines.length > 0) {
      // Join all lines and extract meaningful text
      const fullTitle = titleLines.join('\n');

      // Extract markdown heading (# Title) or first non-empty line
      // First, remove leading # and whitespace
      const headingMatch = fullTitle.match(HEADING_REGEX);
      if (headingMatch) {
        const title = headingMatch[1].trim();
        // Remove any remaining markdown formatting
        return title
          .replace(MD_BOLD_STAR, '$1')
          .replace(MD_ITALIC_STAR, '$1')
          .replace(MD_BOLD_UNDER, '$1')
          .replace(MD_ITALIC_UNDER, '$1')
          .replace(MD_STRIKE, '$1')
          .replace(MD_CODE, '$1')
          .replace(MD_LINK, '$1')
          .trim();
      }

      // Fallback: return first non-empty line
      const firstNonEmpty = titleLines.find(line => line.trim().length > 0);
      if (firstNonEmpty) {
        return firstNonEmpty.trim()
          .replace(/^[#\s]+/, '') // Remove leading markdown
          .replace(MD_BOLD_STAR, '$1')
          .replace(MD_ITALIC_STAR, '$1')
          .replace(MD_BOLD_UNDER, '$1')
          .replace(MD_ITALIC_UNDER, '$1')
          .replace(MD_STRIKE, '$1')
          .replace(MD_CODE, '$1')
          .trim();
      }
    }

    return null;
  } catch (error) {
    console.error('Error extracting title from D2 code:', error);
    return null;
  }
}
