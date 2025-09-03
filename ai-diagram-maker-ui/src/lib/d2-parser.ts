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
export function isD2CodeComplete(d2Code: string): boolean {
  let braceCount = 0;
  let inPipeBlock = false;
  let pipeBlockDelimiter = '';
  let pipeBlockStart = -1;
  
  const lines = d2Code.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check for pipe block start (|+lang format, supporting multiple pipes)
    const pipeStartMatch = line.match(/:\s*(\|+)(\w+)?\s*$/);
    if (pipeStartMatch && !inPipeBlock) {
      inPipeBlock = true;
      pipeBlockDelimiter = pipeStartMatch[1]; // Store the exact pipe sequence (|, ||, |||, etc.)
      pipeBlockStart = i;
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
  
  const lines = d2Code.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check for pipe block start (|+lang format, supporting multiple pipes)
    const pipeStartMatch = line.match(/:\s*(\|+)(\w+)?\s*$/);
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
