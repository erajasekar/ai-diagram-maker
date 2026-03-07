"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CHAT_DIAGRAM_TYPE_OPTIONS } from "@/lib/diagram-type-options";
import { getDiagramTypeIcon } from "@/lib/diagram-type-icons";

export interface DiagramTypeSelectorProps {
  /** Current value (e.g. "auto", "flowchart"). */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function DiagramTypeSelector({
  value,
  onChange,
  disabled = false,
  className,
}: DiagramTypeSelectorProps) {
  const selectedLabel =
    CHAT_DIAGRAM_TYPE_OPTIONS.find((opt) => opt.value === value)?.label ?? "Auto";
  const Icon = getDiagramTypeIcon(value);

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              className={cn(
                "h-8 w-8 p-0 rounded-full transition-all duration-200",
                "hover:bg-muted/80 hover:scale-105",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                value !== "auto" && "bg-primary/10 text-primary hover:bg-primary/15",
                className
              )}
              aria-label={`Diagram type: ${selectedLabel}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent side="top">
          Diagram type: {selectedLabel}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" className="min-w-[180px]">
        {CHAT_DIAGRAM_TYPE_OPTIONS.map((opt) => {
          const OptionIcon = getDiagramTypeIcon(opt.value);
          return (
            <DropdownMenuItem
              key={opt.value}
              onClick={() => onChange(opt.value)}
            >
              {value === opt.value ? (
                <Check className="w-4 h-4 mr-2 text-primary shrink-0" />
              ) : (
                <span className="w-4 h-4 mr-2 inline-block shrink-0" aria-hidden />
              )}
              <OptionIcon className="w-4 h-4 mr-2 shrink-0 text-muted-foreground" />
              {opt.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
