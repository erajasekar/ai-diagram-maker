/**
 * AI Tools Configuration
 * 
 * Defines tool schemas for AI function calling to enable clarifying questions
 * and other interactive features in diagram generation.
 */

import { tool } from 'ai';
import { z } from 'zod';

/**
 * Schema for clarifying questions tool input
 */
const clarifyingQuestionInputSchema = z.object({
  assessment: z.string().describe('Brief 1-2 sentence explanation of why these questions are needed to create the right diagram'),
  questions: z.array(z.string()).min(3).max(5).describe('3-5 focused, concise questions to gather missing information about scope, detail level, or technical specifics'),
  nextSteps: z.string().describe('Brief explanation of how the answers will inform the diagram creation process')
});

/**
 * Tool definition for asking clarifying questions
 */
export const askClarifyingQuestionTool = tool({
  description: 'Ask clarifying questions when user input is insufficient or unclear for creating an accurate diagram. Only use for NEW diagram creation (never for editing existing diagrams).',
  inputSchema: clarifyingQuestionInputSchema,
  execute: async ({ assessment, questions, nextSteps }) => {
    console.log("=== CLARIFYING QUESTION TOOL EXECUTED ===");
    console.log("Assessment:", assessment);
    console.log("Questions:", questions);
    console.log("Next Steps:", nextSteps);
    console.log("Tool input validation passed");
    
    // For clarifying questions, we return the questions to be presented to the user
    // The AI SDK will handle the actual presentation and user interaction
    const result = {
      assessment,
      questions,
      nextSteps,
      message: 'Clarifying questions generated. Please provide answers to proceed with diagram generation.'
    };
    
    console.log("Tool execution result:", result);
    return result;
  },
});

/**
 * Tool definitions for AI function calling
 * These tools enable interactive diagram generation workflows
 */
export const aiTools = {
  ask_clarifying_question: askClarifyingQuestionTool,
} as const;

/**
 * Type definitions for tool parameters
 */
export type AskClarifyingQuestionParams = z.infer<typeof clarifyingQuestionInputSchema>;




/**
 * Utility function to check if a diagram operation is for editing vs. new creation
 * This helps determine whether clarifying questions should be enabled
 */
export function isEditingExistingDiagram(diagramId?: string, d2Code?: string): boolean {
  // If we have a diagram ID or existing D2 code, this is an editing operation
  return !!(diagramId || d2Code);
}

/**
 * Get tools configuration based on context
 * Returns different tool sets depending on whether this is new creation or editing
 */
export function getToolsForContext(diagramId?: string, d2Code?: string) {
  const isEditing = isEditingExistingDiagram(diagramId, d2Code);
  
  console.log("=== TOOLS CONTEXT EVALUATION ===");
  console.log("Diagram ID:", diagramId);
  console.log("D2 Code present:", !!d2Code);
  console.log("Is editing existing diagram:", isEditing);
  
  // For editing existing diagrams, don't provide clarifying question tools
  if (isEditing) {
    console.log("Tools for context: {} (editing mode)");
    return {};
  }
  
  // For new diagram creation, provide all interactive tools
  console.log("Tools for context:", Object.keys(aiTools));
  return aiTools;
}
