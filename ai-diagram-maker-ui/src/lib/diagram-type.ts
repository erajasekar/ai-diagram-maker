/**
 * Shared types and constants for diagram type (chat selector, icons, API).
 * Values match the keys expected by the API and diagram-type-instructions.
 */

export type DiagramTypeValue =
  | "auto"
  | "flowchart"
  | "sequence"
  | "erd"
  | "uml"
  | "system_architecture";

export interface ChatDiagramTypeOption {
  value: DiagramTypeValue;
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

export interface DiagramTypeSelectorProps {
  /** Current value (e.g. "auto", "flowchart"). */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  /** DOM id for onboarding coach marks */
  triggerId?: string;
}
