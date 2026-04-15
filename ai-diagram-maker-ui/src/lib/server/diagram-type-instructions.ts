/**
 * Shared diagram type instructions for prompt enhancement.
 * Used by both the chat streaming flow and the v1/v2 generate API.
 * When a user selects a diagram type (other than "auto"), we append these
 * instructions to the prompt so the model produces the right diagram style.
 */

export const DIAGRAM_TYPE_INSTRUCTIONS: Record<string, string> = {
  flowchart:
    "Create this as a flowchart diagram with clear decision points (diamond shapes), process steps (rectangles), and flow arrows showing the sequence.",
  system_architecture:
    "Create this as a system architecture diagram showing system components, their relationships, and data flows. Use appropriate shapes like cylinders for databases, hexagons for external services, and rectangles for services.",
  sequence:
    "Create this as a sequence diagram showing the interaction between components over time with message flows.",
  erd: "Create this as an Entity Relationship Diagram (ERD) showing database entities, their attributes, and relationships.",
  uml: "Create this as a UML class diagram showing classes, their properties, methods, and relationships.",
};

/**
 * Per-input-type prompt templates used by the v2 generate API.
 * Each entry provides a preamble instruction and an optional code fence language tag.
 * Text and image inputs are handled separately and do not appear here.
 */
export const INPUT_TYPE_INSTRUCTIONS: Record<string, {
  preamble: string;
  fenceLanguage?: string;
}> = {
  ascii: {
    preamble:
      "Convert the following ASCII / text diagram into a clean D2 diagram. Preserve all nodes, connections, and labels exactly as shown.",
  },
  json: {
    preamble:
      "Generate a diagram that accurately represents the following JSON structure. Show all keys, nested objects, arrays, and relationships between entities.",
    fenceLanguage: "json",
  },
  mermaid: {
    preamble:
      "Convert the following Mermaid diagram into an equivalent D2 diagram. Preserve all nodes, edges, labels, and subgraphs exactly as described in the source. IMPORTANT: Mermaid and D2 use different direction values — translate them: TB/TD → down, BT → up, LR → right, RL → left. Never carry over Mermaid direction abbreviations (TB, TD, LR, RL, BT) literally into D2.",
    fenceLanguage: "mermaid",
  },
};

/**
 * Build an input-type-specific prompt that wraps the user content in the
 * appropriate preamble and code fence, then appends any additional instruction.
 *
 * Falls back to a plain content + additionalPrompt merge for unknown types.
 */
export function buildInputTypePrompt(
  content: string,
  inputType: string,
  additionalPrompt?: string
): string {
  const spec = INPUT_TYPE_INSTRUCTIONS[inputType.toLowerCase()];

  if (!spec) {
    return additionalPrompt ? `${content}\n\n${additionalPrompt}` : content;
  }

  const fence = spec.fenceLanguage ? `\`\`\`${spec.fenceLanguage}` : "```";

  const parts = [
    spec.preamble,
    "",
    fence,
    content,
    "```",
    ...(additionalPrompt ? ["", additionalPrompt] : []),
  ];

  return parts.join("\n");
}

/**
 * Return diagram-type-specific generation instructions.
 * Used to enhance the user prompt when a diagram type is selected (e.g. in chat or API).
 */
export function getDiagramTypeInstructions(diagramType: string): string {
  const instruction = DIAGRAM_TYPE_INSTRUCTIONS[diagramType.toLowerCase()];
  return instruction ?? `Create this as a ${diagramType} diagram with appropriate structure and styling.`;
}

/**
 * Enhance a prompt with diagram-type-specific instructions.
 * No-op if diagramType is missing or "auto".
 */
export function enhancePromptWithDiagramType(prompt: string, diagramType?: string): string {
  if (!diagramType || diagramType === "auto") {
    return prompt;
  }
  return `${prompt}\n\nDIAGRAM TYPE: ${getDiagramTypeInstructions(diagramType)}`;
}
