/**
 * Diagram type options for the chat diagram-type selector.
 * Values match the keys expected by the API and diagram-type-instructions.
 */

export interface ChatDiagramTypeOption {
  value: string;
  label: string;
}

export const CHAT_DIAGRAM_TYPE_OPTIONS: ChatDiagramTypeOption[] = [
  { value: "auto", label: "Auto" },
  { value: "flowchart", label: "Flowchart" },
  { value: "system_architecture", label: "System architecture" },
  { value: "sequence", label: "Sequence diagram" },
  { value: "erd", label: "ERD" },
  { value: "uml", label: "UML class" },
];
