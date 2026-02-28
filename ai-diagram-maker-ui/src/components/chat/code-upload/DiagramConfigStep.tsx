"use client";

import React, { useEffect } from "react";
import { 
  Workflow,
  ArrowLeftRight,
  Database,
  Box,
  Layers,
  FileText,
  Pencil
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DiagramType } from "@/types/code2prompt";
import { type LucideIcon } from "lucide-react";
import { 
  getTemplatesForDiagramType, 
  getDefaultTemplate,
  type InstructionTemplate 
} from "@/config/code2prompt-instructions-templates";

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
];

interface DiagramConfigStepProps {
  diagramType: DiagramType | null;
  instructions: string;
  onDiagramTypeChange: (type: DiagramType) => void;
  onInstructionsChange: (instructions: string) => void;
}

const CUSTOM_TEMPLATE_ID = "custom";

export function DiagramConfigStep({ 
  diagramType, 
  instructions, 
  onDiagramTypeChange, 
  onInstructionsChange 
}: DiagramConfigStepProps) {
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string | null>(null);
  const [availableTemplates, setAvailableTemplates] = React.useState<InstructionTemplate[]>([]);
  const [isCustom, setIsCustom] = React.useState(false);

  // Update available templates when diagram type changes
  useEffect(() => {
    if (diagramType) {
      const templates = getTemplatesForDiagramType(diagramType);
      setAvailableTemplates(templates);
      
      // Auto-select default template
      const defaultTemplate = getDefaultTemplate(diagramType);
      if (defaultTemplate) {
        setSelectedTemplateId(defaultTemplate.id);
        setIsCustom(false);
        onInstructionsChange(defaultTemplate.instructions);
      }
    } else {
      setAvailableTemplates([]);
      setSelectedTemplateId(null);
      setIsCustom(false);
    }
  }, [diagramType, onInstructionsChange]);

  const handleTemplateSelect = (templateId: string) => {
    if (templateId === CUSTOM_TEMPLATE_ID) {
      setSelectedTemplateId(CUSTOM_TEMPLATE_ID);
      setIsCustom(true);
      // Clear instructions when switching to custom
      onInstructionsChange("");
    } else {
      const template = availableTemplates.find(t => t.id === templateId);
      if (template) {
        setSelectedTemplateId(templateId);
        setIsCustom(false);
        onInstructionsChange(template.instructions);
      }
    }
  };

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

      {/* Instruction Template Selection - Only show when diagram type is selected */}
      {diagramType && availableTemplates.length > 0 && (
        <div className="space-y-3">
          <Label className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            Instruction Template
          </Label>
          <div className="grid grid-cols-1 gap-2">
            {availableTemplates.map((template) => (
              <button
                key={template.id}
                onClick={() => handleTemplateSelect(template.id)}
                className={cn(
                  "flex items-start gap-3 rounded-lg border p-3 text-left transition-all hover:border-primary/50",
                  selectedTemplateId === template.id && !isCustom
                    ? "border-primary bg-primary/5 dark:bg-primary/10"
                    : "border-border bg-card hover:bg-accent/50"
                )}
              >
                <div className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-md transition-colors flex-shrink-0",
                  selectedTemplateId === template.id && !isCustom
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                )}>
                  <FileText className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-sm text-foreground">{template.name}</h4>
                  <p className="text-xs text-muted-foreground line-clamp-1">{template.description}</p>
                </div>
                {selectedTemplateId === template.id && !isCustom && (
                  <div className="h-4 w-4 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                  </div>
                )}
              </button>
            ))}

            {/* Custom Instructions Option */}
            <button
              onClick={() => handleTemplateSelect(CUSTOM_TEMPLATE_ID)}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-3 text-left transition-all hover:border-primary/50",
                isCustom
                  ? "border-primary bg-primary/5 dark:bg-primary/10"
                  : "border-border bg-card hover:bg-accent/50"
              )}
            >
              <div className={cn(
                "flex h-8 w-8 items-center justify-center rounded-md transition-colors flex-shrink-0",
                isCustom
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground"
              )}>
                <Pencil className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm text-foreground">Custom Instructions</h4>
                <p className="text-xs text-muted-foreground">Write your own specific requirements</p>
              </div>
              {isCustom && (
                <div className="h-4 w-4 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                </div>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Instructions Textarea */}
      <div className="space-y-2">
        <Label htmlFor="instructions" className="flex items-center gap-1">
          Instructions <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="instructions"
          placeholder={
            isCustom
              ? "Describe what you want to visualize in the diagram. For example: 'Focus on authentication flow' or 'Show database relationships'"
              : "Template instructions are being used. Select a different template or choose 'Custom Instructions' to modify."
          }
          value={instructions}
          onChange={(e) => {
            onInstructionsChange(e.target.value);
            // If user starts typing in template mode, switch to custom
            if (!isCustom && e.target.value !== instructions) {
              setIsCustom(true);
              setSelectedTemplateId(CUSTOM_TEMPLATE_ID);
            }
          }}
          rows={5}
          className={cn(
            "resize-none transition-all",
            !isCustom && "bg-muted/50"
          )}
          disabled={!isCustom && !diagramType}
          required
        />
        <p className="text-xs text-muted-foreground">
          {isCustom
            ? "Provide specific requirements or focus areas for the diagram generation"
            : "Using template instructions. Select 'Custom Instructions' above to modify."
          }
        </p>
      </div>
    </div>
  );
}
