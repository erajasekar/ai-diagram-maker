"use client";

import { 
  Workflow,
  ArrowLeftRight,
  Database,
  Box,
  Network,
  Layers
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DiagramType } from "@/types/code2prompt";
import { type LucideIcon } from "lucide-react";

interface DiagramTypeOption {
  value: DiagramType;
  label: string;
  description: string;
  icon: LucideIcon;
}

const DIAGRAM_TYPES: DiagramTypeOption[] = [
  { 
    value: DiagramType.Flowchart, 
    label: "Flowchart", 
    description: "Process flows and decision trees",
    icon: Workflow
  },
  { 
    value: DiagramType.Sequence, 
    label: "Sequence Diagram", 
    description: "Interactions between components",
    icon: ArrowLeftRight
  },
  { 
    value: DiagramType.Erd, 
    label: "ERD", 
    description: "Database schema and relationships",
    icon: Database
  },
  { 
    value: DiagramType.Uml, 
    label: "UML Class Diagram", 
    description: "Class structures and relationships",
    icon: Box
  },
  { 
    value: DiagramType.SystemArchitecture, 
    label: "System Architecture", 
    description: "High-level system components and interactions",
    icon: Layers
  },
  { 
    value: DiagramType.NetworkArchitecture, 
    label: "Network Architecture", 
    description: "Network topology and infrastructure",
    icon: Network
  },
];

interface DiagramConfigStepProps {
  diagramType: DiagramType | null;
  customInstructions: string;
  onDiagramTypeChange: (type: DiagramType) => void;
  onCustomInstructionsChange: (instructions: string) => void;
}

export function DiagramConfigStep({ 
  diagramType, 
  customInstructions, 
  onDiagramTypeChange, 
  onCustomInstructionsChange 
}: DiagramConfigStepProps) {
  return (
    <div className="space-y-6">
      {/* Diagram Type Selection */}
      <div className="space-y-3">
        <Label className="flex items-center gap-2">
          Diagram Type
        </Label>
        <div className="grid grid-cols-1 gap-3">
          {DIAGRAM_TYPES.map((type) => {
            const IconComponent = type.icon;
            return (
              <button
                key={type.value}
                onClick={() => onDiagramTypeChange(type.value)}
                className={cn(
                  "flex items-start gap-3 rounded-lg border-2 p-4 text-left transition-all hover:border-primary/50",
                  diagramType === type.value
                    ? "border-primary bg-primary/5 dark:bg-primary/10"
                    : "border-border bg-card hover:bg-accent/50"
                )}
              >
                <div className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-lg transition-colors flex-shrink-0",
                  diagramType === type.value
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                )}>
                  <IconComponent className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-foreground">{type.label}</h4>
                  <p className="text-sm text-muted-foreground">{type.description}</p>
                </div>
                {diagramType === type.value && (
                  <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                    <div className="h-2 w-2 rounded-full bg-primary-foreground" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Instructions */}
      <div className="space-y-2">
        <Label htmlFor="custom-instructions">
          Custom Instructions <span className="text-muted-foreground">(Optional)</span>
        </Label>
        <Textarea
          id="custom-instructions"
          placeholder="Add any specific requirements or focus areas for the diagram..."
          value={customInstructions}
          onChange={(e) => onCustomInstructionsChange(e.target.value)}
          rows={4}
          className="resize-none"
        />
        <p className="text-xs text-muted-foreground">
          Provide additional context to help generate a more accurate diagram
        </p>
      </div>
    </div>
  );
}
