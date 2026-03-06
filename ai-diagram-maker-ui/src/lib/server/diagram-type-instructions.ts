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

/** Option for chat diagram type selector (value used in API, label for UI). */
export interface ChatDiagramTypeOption {
  value: string;
  label: string;
}

/** Same options as CHAT_DIAGRAM_TYPE_OPTIONS in lib/diagram-type-options.ts (client-safe). */
export const CHAT_DIAGRAM_TYPE_OPTIONS: ChatDiagramTypeOption[] = [
  { value: "auto", label: "Auto" },
  { value: "flowchart", label: "Flowchart" },
  { value: "system_architecture", label: "System architecture" },
  { value: "sequence", label: "Sequence diagram" },
  { value: "erd", label: "ERD" },
  { value: "uml", label: "UML class" },
];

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
