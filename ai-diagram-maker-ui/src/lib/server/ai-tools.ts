/**
 * AI Tools Configuration
 * 
 * Defines tool schemas for AI function calling to enable clarifying questions
 * and other interactive features in diagram generation.
 */

import { z } from 'zod';

/**
 * Schema for clarifying questions tool
 * Used when the AI needs to gather more information before creating a diagram
 */
export const askClarifyingQuestionSchema = z.object({
  assessment: z.string().describe('Brief explanation of why these questions are needed to create the right diagram'),
  questions: z.array(z.string()).min(3).max(5).describe('3-5 focused questions to gather missing information about scope, detail level, or technical specifics'),
  nextSteps: z.string().describe('How the answers will inform the diagram creation process')
});

/**
 * Tool definitions for AI function calling
 * These tools enable interactive diagram generation workflows
 */
export const aiTools = {
  ask_clarifying_question: {
    description: 'Ask clarifying questions when user input is insufficient or unclear for creating an accurate diagram. Only use for NEW diagram creation (never for editing existing diagrams).',
    parameters: askClarifyingQuestionSchema,
    execute: executeAskClarifyingQuestion,
  },
} as const;

/**
 * Type definitions for tool parameters
 */
export type AskClarifyingQuestionParams = z.infer<typeof askClarifyingQuestionSchema>;

/**
 * Tool execution results
 */
export interface ToolExecutionResult {
  success: boolean;
  data?: unknown;
  error?: string;
}

/**
 * Clarifying question tool execution
 * This function handles the actual tool execution when the AI calls ask_clarifying_question
 */
export async function executeAskClarifyingQuestion(
  params: AskClarifyingQuestionParams
): Promise<ToolExecutionResult> {
  try {
    // Validate parameters
    const validatedParams = askClarifyingQuestionSchema.parse(params);
    
    // For clarifying questions, we simply return the questions to be presented to the user
    // The actual user interaction happens outside this function
    return {
      success: true,
      data: {
        assessment: validatedParams.assessment,
        questions: validatedParams.questions,
        nextSteps: validatedParams.nextSteps,
        message: 'Clarifying questions generated successfully. Please answer the questions to proceed with diagram generation.'
      }
    };
    
  } catch (error) {
    console.error('Error executing ask_clarifying_question tool:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}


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
  
  // For editing existing diagrams, don't provide clarifying question tools
  if (isEditing) {
    return {};
  }
  
  // For new diagram creation, provide all interactive tools
  return aiTools;
}
