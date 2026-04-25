"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ClarifyingQuestion } from "@/lib/server/ai-tools";

interface ClarifyingQuestionCardProps {
  assessment: string;
  questions: ClarifyingQuestion[];
  onSubmit: (answer: string) => void;
  disabled?: boolean;
}

export const ClarifyingQuestionCard = ({
  assessment,
  questions,
  onSubmit,
  disabled = false,
}: ClarifyingQuestionCardProps) => {
  const [selections, setSelections] = useState<Record<number, string>>({});

  const allAnswered = questions.every((_, i) => selections[i] !== undefined);

  const handleSubmit = () => {
    const parts = questions.map((q, i) => {
      const chosen = q.choices.find((c) => c.id === selections[i]);
      return `${q.question}: ${chosen?.label ?? selections[i]}`;
    });
    onSubmit(parts.join(". "));
  };

  return (
    <div className="mt-3 rounded-xl border border-border/60 bg-muted/20 p-4 space-y-4">
      <p className="text-xs text-muted-foreground">{assessment}</p>

      {questions.map((q, qi) => (
        <div key={qi} className="space-y-2">
          <p className="text-sm font-medium text-foreground">{q.question}</p>
          {q.why && (
            <p className="text-xs text-muted-foreground/80">{q.why}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {(q.choices ?? []).map((choice, ci) => {
              const isSelected = selections[qi] === choice.id;
              return (
                <button
                  key={choice.id ?? ci}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    !disabled &&
                    setSelections((prev) => ({ ...prev, [qi]: choice.id }))
                  }
                  className={cn(
                    "flex flex-col items-start rounded-lg border px-3 py-2 text-left text-xs transition-all",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border/60 bg-background hover:border-primary/40 hover:bg-muted/40 text-foreground",
                    disabled && "pointer-events-none opacity-60"
                  )}
                >
                  <span className="font-medium">{choice.label}</span>
                  {choice.description && (
                    <span
                      className={cn(
                        "mt-0.5 text-xs",
                        isSelected
                          ? "text-primary-foreground/70"
                          : "text-muted-foreground"
                      )}
                    >
                      {choice.description}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {!disabled && (
        <Button
          type="button"
          size="sm"
          disabled={!allAnswered}
          onClick={handleSubmit}
          className="mt-1"
        >
          Generate Diagram
        </Button>
      )}
    </div>
  );
};
