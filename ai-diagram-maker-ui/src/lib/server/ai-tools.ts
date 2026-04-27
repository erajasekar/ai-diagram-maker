/**
 * AI Tools Configuration
 *
 * Defines tool schemas for AI function calling to enable clarifying questions
 * in diagram generation.
 */

import { tool } from 'ai';
import { z } from 'zod';
import { type InteractionMode } from '@/lib/diagram-types';

const choiceSchema = z.object({
  id: z.string().describe('Choice identifier (A, B, C, etc.)'),
  label: z.string().describe('Short label for the choice, e.g. "Overview (6–8 nodes)"'),
  description: z.string().describe('Brief description of what this choice implies for the diagram'),
  freeText: z
    .boolean()
    .optional()
    .describe(
      'Set true when the user must type their own answer after picking this option (e.g. "Custom — I will describe it"). Omit or false for normal multiple-choice only.'
    ),
});

const questionSchema = z.object({
  question: z.string().describe('The specific question to ask the user'),
  why: z.string().describe('One sentence explaining why this matters for the diagram'),
  choices: z.array(choiceSchema).min(2).max(4).describe('2–4 specific choices for the user to pick from'),
});

const clarifyingQuestionInputSchema = z.object({
  assessment: z.string().describe('1–2 sentence explanation of what ambiguity prevents generating an accurate diagram'),
  questions: z.array(questionSchema).min(1).max(3).describe('1–3 targeted questions, each with 2–4 multiple-choice options'),
});

export const askClarifyingQuestionTool = tool({
  description:
    'Ask the user targeted multiple-choice questions when ambiguity in their request would lead to a significantly wrong diagram. ' +
    'Only call this when confidence is medium or low after completing the Design Reasoning block. ' +
    'Never call this for editing existing diagrams.',
  inputSchema: clarifyingQuestionInputSchema,
  execute: async ({ assessment, questions }) => {
    console.log("=== CLARIFYING QUESTION TOOL EXECUTED ===");
    return { assessment, questions };
  },
});

export const aiTools = {
  ask_clarifying_question: askClarifyingQuestionTool,
} as const;

export type AskClarifyingQuestionParams = z.infer<typeof clarifyingQuestionInputSchema>;
export type ClarifyingQuestion = z.infer<typeof questionSchema>;
export type ClarifyingChoice = z.infer<typeof choiceSchema>;

export function isEditingExistingDiagram(diagramId?: string, d2Code?: string): boolean {
  return !!(diagramId || d2Code);
}

/**
 * Returns tool configuration based on context.
 * Clarifying questions are enabled for all new diagram creation.
 * Editing mode (diagramId or d2Code present) disables all tools.
 */
export function getToolsForContext(diagramId?: string, d2Code?: string, interactionMode?: InteractionMode) {
  const isEditing = isEditingExistingDiagram(diagramId, d2Code);

  console.log("=== TOOLS CONTEXT EVALUATION ===");
  console.log("Diagram ID:", diagramId);
  console.log("D2 Code present:", !!d2Code);
  console.log("Interaction mode:", interactionMode || "default");
  console.log("Is editing existing diagram:", isEditing);

  if (isEditing) {
    console.log("Tools for context: {} (editing mode)");
    return {};
  }

  console.log("Tools for context:", Object.keys(aiTools), "(new diagram mode)");
  return aiTools;
}
