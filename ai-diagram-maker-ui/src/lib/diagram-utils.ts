/**
 * Utility functions for diagram processing
 */

import { extractTitleFromD2Code } from './d2-parser';

/**
 * Helper function to get text content without D2 code blocks
 */
export const getTextWithoutD2Code = (text: string): string => {
  // Remove complete D2 blocks
  let filteredText = text.replace(/```d2\n[\s\S]*?\n```/g, '');

  // Remove incomplete D2 blocks (streaming)
  filteredText = filteredText.replace(/```d2\n[\s\S]*$/g, '');

  return filteredText.trim();
};

/**
 * Clean markdown artifacts (like trailing underscores) that may appear from Streamdown's incomplete parsing
 */
export const cleanMarkdownArtifacts = (text: string): string => {
  if (!text) return text;

  // Remove trailing underscores that appear at the end of lines/paragraphs
  // This is a known issue with Streamdown's parseIncompleteMarkdown feature
  // Pattern: underscore followed by optional whitespace at end of line or before newline
  let cleanedText = text.replace(/_(\s*?)(\n|$)/g, '$1$2');

  // Also handle cases where underscore appears at the very end
  cleanedText = cleanedText.replace(/_$/g, '');

  return cleanedText;
};

/**
 * Extract D2 code from streaming text up to the last complete line
 */
export const extractStreamingD2Code = (currentText: string): string => {
  if (!currentText) return '';

  // Find the last newline in currentText to avoid partial lines during streaming
  const lastNewlineIndex = currentText.lastIndexOf('\n');
  const textUpToLastNewline = lastNewlineIndex >= 0 ? currentText.substring(0, lastNewlineIndex + 1) : '';

  // Extract D2 code by finding ```d2 block (complete or incomplete) up to last newline
  const d2Match = textUpToLastNewline.match(/```d2\n([\s\S]*?)(?:\n```|$)/);

  return d2Match ? d2Match[1] : '';
};

/**
 * Extract D2 code from complete markdown text
 */
export const extractD2CodeFromMarkdown = (text: string): string | null => {
  const d2CodeMatch = text.match(/```d2\n([\s\S]*?)\n```/);
  return d2CodeMatch ? d2CodeMatch[1] : null;
};

/**
 * Generate a title from D2 code or user prompt
 * Priority:
 * 1. Extract title from D2 code if available
 * 2. Fall back to user prompt (truncated if needed) only if it does not look like clarification answers
 * 3. Default to 'AI Generated Diagram'
 * 
 * When the user answers clarification questions (e.g. "1. yes 2. no 3. python"), that text
 * must not be used as the diagram title; we use the D2 title/label or a generic default.
 * 
 * @param userPrompt - The user's prompt text
 * @param d2Code - Optional D2 code to extract title from
 * @returns The generated title
 */
export const generateDiagramTitle = (userPrompt: string, d2Code?: string): string => {
  // Try to extract title from D2 code first
  if (d2Code) {
    const extractedTitle = extractTitleFromD2Code(d2Code);
    if (extractedTitle && extractedTitle.length > 0) {
      // Limit title length to 100 characters (database constraint)
      return extractedTitle.length > 100
        ? extractedTitle.substring(0, 97) + '...'
        : extractedTitle;
    }
  }

  // Don't use clarification-style answers as title (e.g. "1 yes 2. yes 3. python 4. high level")
  if (userPrompt && looksLikeClarificationAnswers(userPrompt)) {
    return 'AI Generated Diagram';
  }

  // Fall back to user prompt
  return userPrompt.length > 50 ?
    userPrompt.substring(0, 47) + '...' :
    userPrompt || 'AI Generated Diagram';
};

/**
 * Detect if text looks like answers to clarification questions rather than a real prompt.
 * e.g. "1 yes 2. yes 3. python 4. high level" or "1. no 2. flowchart"
 */
function looksLikeClarificationAnswers(text: string): boolean {
  if (!text || text.length > 120) return false;
  const t = text.trim();
  // Two or more numbered segments (e.g. "1. yes 2. yes" or "1 yes 2. yes 3. python 4. high level")
  const hasNumberedSegments = /\d+[.)]\s*.+?\d+[.)]\s*.+/.test(t);
  if (hasNumberedSegments) return true;
  // Very short and starts with number + short word (e.g. "1. yes 2. no")
  const shortNumbered = /^[\d.\s]+(?:yes|no|maybe|\w{2,15})/i.test(t) && t.length < 80;
  return shortNumbered;
}

/**
 * Generate a change comment from user prompt
 */
export const generateChangeComment = (userPrompt: string, source: string): string => {
  return userPrompt ?
    `Changes for: ${userPrompt.length > 100 ? userPrompt.substring(0, 97) + '...' : userPrompt}` :
    `Generated from AI chat (${source})`;
};

/**
 * Check if a message is an auto-fix message
 */
export const isAutoFixMessage = (content: string): boolean => {
  return content.startsWith('[AUTO_ERROR_FIX]');
};

/**
 * Create an auto-fix error message for the LLM.
 *
 * When the error indicates truncated code (unclosed maps), a targeted message
 * is returned that explains the root cause and how to fix it. For all other
 * errors, the generic message is used.
 */
export const createAutoFixMessage = (errorMessage: string): string => {
  if (errorMessage.includes('maps must be terminated with }')) {
    return `[AUTO_ERROR_FIX] The D2 code was truncated before all blocks were closed — the output hit the token limit mid-block.
Error: ${errorMessage}

This is not a syntax mistake — the code was simply cut off too early. Please regenerate the diagram with a simpler structure:
- Remove all # comments from the D2 code
- Reduce the number of nodes and containers — show only the most important elements
- Ensure every opened { block has a matching closing } before the code ends`;
  }

  return `[AUTO_ERROR_FIX] The D2 code you just generated has a compilation error. Please fix it and provide the corrected D2 code.

Error: ${errorMessage}

Please analyze the error and provide a corrected version of the D2 code.`;
};

/**
 * Extract text content from message parts
 * Filters for 'text' type parts and joins them into a single string
 */
export const extractTextFromMessageParts = (parts: Array<Record<string, unknown>>): string => {
  const textParts = parts.filter((part: Record<string, unknown>) => part.type === 'text');
  return textParts.map((part: Record<string, unknown>) =>
    typeof part.text === 'string' ? part.text : JSON.stringify(part.text)
  ).join('');
};

/**
 * Detect if a message contains clarification questions
 * Clarification questions typically have:
 * - Multiple question marks
 * - Numbered list items (1., 2., 3., etc.)
 * - Phrases like "Could you please", "I need", "provide more information"
 */
export const hasClarificationQuestions = (text: string): boolean => {
  if (!text) return false;

  // Count question marks
  const questionMarkCount = (text.match(/\?/g) || []).length;

  // Check for numbered list items (1., 2., 3., etc.)
  const hasNumberedList = /\d+\.\s+/.test(text);

  // Check for common clarification phrases
  const hasClarificationPhrases = /could you (please )?provide|i need|provide more (information|details)|help me understand|clarify|specify|which (type|kind)/i.test(text);

  // Message likely contains clarification questions if:
  // - Has 2+ question marks AND numbered list OR clarification phrases
  // - Has 3+ question marks
  return (questionMarkCount >= 2 && (hasNumberedList || hasClarificationPhrases)) || questionMarkCount >= 3;
};

/**
 * Returns true when a message should be hidden from the chat UI.
 *
 * Two cases:
 * 1. Assistant message that contains a `tool-generate_diagram_from_plan` part.
 *    This is the plan-mode LLM response that signals "go generate" — it should not
 *    appear in chat (even if the LLM adds stray text alongside the tool call).
 * 2. Programmatic user message appended by handleGenerateFromPlan.
 *    These start with the well-known sentinel prefix from buildGenerateFromPlanMessage.
 */
export const isPlanGenerationInternalMessage = (message: { role: string; parts?: Array<Record<string, unknown>> }): boolean => {
  const SENTINEL = 'Generate the diagram from the approved plan.';

  if (message.role === 'assistant') {
    return (message.parts ?? []).some(
      (p) => p.type === 'tool-generate_diagram_from_plan'
    );
  }

  if (message.role === 'user') {
    const text = extractTextFromMessageParts((message.parts ?? []) as Array<Record<string, unknown>>);
    return text.startsWith(SENTINEL);
  }

  return false;
};
