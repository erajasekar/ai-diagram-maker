import { DiagramType } from "@/types/code2prompt";
import templatesData from "./code2prompt-instructions-templates.json";

export interface InstructionTemplate {
  id: string;
  name: string;
  description: string;
  instructions: string;
  isDefault?: boolean;
}

export type DiagramTypeKey = 
  | "flowchart" 
  | "erd" 
  | "uml" 
  | "sequence" 
  | "network-architecture" 
  | "system-architecture";

export type InstructionTemplatesMap = Record<DiagramTypeKey, InstructionTemplate[]>;

// Type assertion for the imported JSON
const templates = templatesData as InstructionTemplatesMap;

/**
 * Maps DiagramType enum values to template keys
 */
export function getDiagramTypeKey(diagramType: DiagramType): DiagramTypeKey {
  const mapping: Record<DiagramType, DiagramTypeKey> = {
    [DiagramType.Flowchart]: "flowchart",
    [DiagramType.Erd]: "erd",
    [DiagramType.Uml]: "uml",
    [DiagramType.Sequence]: "sequence",
    [DiagramType.NetworkArchitecture]: "network-architecture",
    [DiagramType.SystemArchitecture]: "system-architecture",
  };
  
  return mapping[diagramType];
}

/**
 * Gets all templates for a specific diagram type
 */
export function getTemplatesForDiagramType(diagramType: DiagramType): InstructionTemplate[] {
  const key = getDiagramTypeKey(diagramType);
  return templates[key] || [];
}

/**
 * Gets the default template for a specific diagram type
 */
export function getDefaultTemplate(diagramType: DiagramType): InstructionTemplate | null {
  const typeTemplates = getTemplatesForDiagramType(diagramType);
  return typeTemplates.find(t => t.isDefault) || typeTemplates[0] || null;
}

/**
 * Gets a specific template by ID for a diagram type
 */
export function getTemplateById(diagramType: DiagramType, templateId: string): InstructionTemplate | null {
  const typeTemplates = getTemplatesForDiagramType(diagramType);
  return typeTemplates.find(t => t.id === templateId) || null;
}

export { templates as instructionTemplates };
