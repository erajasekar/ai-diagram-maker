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
 * Build a user message from a parsed plan for use in the "Generate from Plan"
 * chat message. All three sections are included so they appear in chat history.
 */
export function buildGenerateFromPlanMessage(planContent: string): string {
  const { diagramType, content, systemInstructions, structurePreview } = parsePlanSections(planContent);

  if (content) {
    const lines: string[] = [];

    if (diagramType) {
      lines.push(`Diagram type: ${diagramType}`, '');
    }

    lines.push('Generate a diagram based on the following description:', '', content);

    if (structurePreview) {
      lines.push(
        '',
        'Structure preview (node inventory and connections):',
        '```',
        structurePreview,
        '```'
      );
    }

    if (systemInstructions) {
      lines.push('', `Diagramming instructions: ${systemInstructions}`);
    }

    return lines.join('\n');
  }

  // Fallback for legacy plan format
  return `Generate a diagram based on the following plan:\n\n${planContent}`;
}
