/**
 * AI Tools Configuration
 * 
 * Defines tool schemas for AI function calling to enable clarifying questions
 * and other interactive features in diagram generation.
 */

import { tool } from 'ai';
import { z } from 'zod';
import { type InteractionMode } from '@/lib/diagram-types';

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
 * Schema for the generate-from-plan signal tool.
 * The tool has no real payload — it's a signal to the client to kick off generation.
 */
const generateFromPlanInputSchema = z.object({
  acknowledgement: z.string().describe('Short confirmation that the plan is ready to generate, e.g. "Generating diagram from the approved plan."'),
});

/**
 * Tool that signals the client to start diagram generation from the current plan.
 * The LLM calls this in plan mode when the user expresses intent to generate
 * (e.g. "generate it", "create the diagram", "build it now").
 */
export const generateDiagramFromPlanTool = tool({
  description:
    'Signal that the user wants to generate the diagram from the approved plan. ' +
    'Only call this in plan mode AFTER a complete plan has already been produced earlier in this conversation ' +
    'and the user explicitly asks to generate, create, build, draw, or make the diagram. ' +
    'Do NOT call this when no plan exists yet — produce the plan first.',
  inputSchema: generateFromPlanInputSchema,
  execute: async ({ acknowledgement }) => ({
    acknowledgement,
    action: 'generate_from_plan' as const,
  }),
});

/**
 * Tool definitions for AI function calling
 * These tools enable interactive diagram generation workflows
 */
export const aiTools = {
  ask_clarifying_question: askClarifyingQuestionTool,
} as const;

/**
 * Tools available only in plan mode (clarify + generate trigger)
 */
export const planModeTools = {
  ask_clarifying_question: askClarifyingQuestionTool,
  generate_diagram_from_plan: generateDiagramFromPlanTool,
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
  return !!(diagramId || d2Code);
}

/**
 * Get tools configuration based on context and interaction mode
 * Returns different tool sets depending on mode and whether this is new creation or editing
 */
export function getToolsForContext(diagramId?: string, d2Code?: string, interactionMode?: InteractionMode) {
  const isEditing = isEditingExistingDiagram(diagramId, d2Code);
  
  console.log("=== TOOLS CONTEXT EVALUATION ===");
  console.log("Diagram ID:", diagramId);
  console.log("D2 Code present:", !!d2Code);
  console.log("Interaction mode:", interactionMode || "default");
  console.log("Is editing existing diagram:", isEditing);
  
  // Generate mode: never provide tools — always generate, no questions
  if (interactionMode === 'generate') {
    console.log("Tools for context: {} (generate mode — no tools)");
    return {};
  }

  // Edit mode: no tools
  if (isEditing) {
    console.log("Tools for context: {} (editing mode)");
    return {};
  }

  // Plan mode: both clarifying-question and generate-from-plan tools
  if (interactionMode === 'plan') {
    console.log("Tools for context:", Object.keys(planModeTools), "(plan mode)");
    return planModeTools;
  }
  
  // Default new-diagram mode: clarifying question tool only
  console.log("Tools for context:", Object.keys(aiTools));
  return aiTools;
}
