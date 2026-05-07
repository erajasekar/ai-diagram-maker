"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { DiagramLlmOption } from "@/lib/llm-model-options";
import { Cpu } from "lucide-react";

interface DiagramLlmModelSelectProps {
  options: DiagramLlmOption[];
  value: string | null;
  onValueChange: (optionId: string, choice: { provider: DiagramLlmOption["provider"]; modelId: string }) => void;
  disabled?: boolean;
  triggerClassName?: string;
}

export function DiagramLlmModelSelect({
  options,
  value,
  onValueChange,
  disabled,
  triggerClassName,
}: DiagramLlmModelSelectProps) {
  if (options.length === 0) return null;

  const getModelTier = (modelId: string): "low" | "medium" | "high" => {
    const normalized = modelId.toLowerCase();
    if (normalized.includes("gpt-5-mini")) return "low";
    if (normalized.includes("claude-sonnet")) return "high";
    return "medium";
  };

  return (
    <Select
      value={value ?? undefined}
      onValueChange={(id) => {
        const opt = options.find((o) => o.id === id);
        if (opt) onValueChange(id, { provider: opt.provider, modelId: opt.modelId });
      }}
      disabled={disabled}
    >
      <SelectTrigger
        id="onboarding-model-select"
        className={cn(
          "h-8 w-full max-w-[11rem] min-w-0 shrink gap-1 rounded-full border-border/60 text-xs font-medium shadow-none",
          triggerClassName
        )}
        aria-label="Model for diagram generation"
      >
        <Cpu className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
        <SelectValue placeholder="Model" />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-[280px]">
        {options.map((o) => (
          <SelectItem key={o.id} value={o.id} className="text-xs">
            {o.label}{" "}
            <span className="text-muted-foreground">({getModelTier(o.modelId)})</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
