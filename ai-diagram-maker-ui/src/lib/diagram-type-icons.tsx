"use client";

import {
  Workflow,
  ArrowLeftRight,
  Database,
  Box,
  Layers,
  Shapes,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DiagramTypeValue } from "@/lib/diagram-type";

/** Icons per diagram type. Matches code-to-diagram (DiagramConfigStep). Auto = Shapes. */
export const DIAGRAM_TYPE_ICONS: Record<DiagramTypeValue, LucideIcon> = {
  auto: Shapes,
  flowchart: Workflow,
  sequence: ArrowLeftRight,
  erd: Database,
  uml: Box,
  system_architecture: Layers,
};

export function getDiagramTypeIcon(value: string): LucideIcon {
  return DIAGRAM_TYPE_ICONS[value as DiagramTypeValue] ?? Shapes;
}
