/**
 * Utilities for parsing and working with the synthesized plan format
 * produced by PLAN_SYSTEM_PROMPT.
 *
 * Plan format:
 *   ## Diagram Type
 *   <type value>
 *
 *   ## Content
 *   <rich description>
 *
 *   ## Diagramming Instructions
 *   <layout / style guidance>
 */

export interface ParsedPlan {
  diagramType: string | null;
  content: string | null;
  systemInstructions: string | null;
  /** The ASCII/Structure Preview extracted from within the Content section, if present. */
  structurePreview: string | null;
}

/**
 * Parse the three sections from a synthesized plan string.
 * Returns null values for any section that is missing (e.g. legacy plan format).
 * Also extracts the Structure Preview code fence from inside the Content section.
 */
export function parsePlanSections(planContent: string): ParsedPlan {
  const diagramTypeMatch = planContent.match(/##\s+Diagram Type\s*\n+([\s\S]*?)(?=\n##|\s*$)/i);
  const contentMatch = planContent.match(/##\s+Content\s*\n+([\s\S]*?)(?=\n##|\s*$)/i);
  // Match both "Diagramming Instructions" (new) and "System Instructions" (legacy saved plans)
  const instructionsMatch = planContent.match(/##\s+(?:Diagramming Instructions|System Instructions)\s*\n+([\s\S]*?)(?=\n##|\s*$)/i);

  const contentText = contentMatch ? contentMatch[1].trim() : null;

  // Extract the Structure Preview / ASCII Preview code fence from inside Content
  let structurePreview: string | null = null;
  if (contentText) {
    const previewMatch = contentText.match(/```[\s\S]*?```/);
    if (previewMatch) {
      // Strip the backtick fences to get the raw ASCII
      structurePreview = previewMatch[0].replace(/^```[^\n]*\n?/, '').replace(/\n?```$/, '').trim();
    }
  }

  return {
    diagramType: diagramTypeMatch ? diagramTypeMatch[1].trim() : null,
    content: contentText,
    systemInstructions: instructionsMatch ? instructionsMatch[1].trim() : null,
    structurePreview,
  };
}

/**
 * Sentinel prefix used to identify the programmatic "generate from plan" user message
 * so it can be hidden in the chat UI without relying on brittle full-text matching.
 */
export const GENERATE_FROM_PLAN_MESSAGE_PREFIX = 'Generate the diagram from the approved plan.';

/**
 * Build a minimal user message to trigger diagram generation from an approved plan.
 *
 * The plan content is NOT repeated here — it is already present in the conversation
 * history (as the previous assistant message) and is injected as a structured system
 * message via generatePlanContextInstructions. Repeating it in the user message
 * would triple the token cost of the plan.
 */
export function buildGenerateFromPlanMessage(planContent: string): string {
  const { diagramType } = parsePlanSections(planContent);

  const lines = [GENERATE_FROM_PLAN_MESSAGE_PREFIX];

  if (diagramType && diagramType !== 'auto') {
    lines.push('', `Diagram type: ${diagramType}`);
  }

  return lines.join('\n');
}
