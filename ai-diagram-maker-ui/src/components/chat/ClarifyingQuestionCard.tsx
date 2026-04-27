"use client";

import { useCallback, useEffect, useState } from "react";
import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { ClarifyingChoice, ClarifyingQuestion } from "@/lib/server/ai-tools";

interface ClarifyingQuestionCardProps {
  assessment: string;
  questions: ClarifyingQuestion[];
  onSubmit: (answer: string) => void;
  disabled?: boolean;
}

type CommittedAnswer = {
  questionIndex: number;
  choiceLabel: string;
  choiceId: string;
};

function choiceNeedsFreeText(choice: ClarifyingChoice): boolean {
  if (choice.freeText === true) return true;
  return /\bcustom\b/i.test(choice.label);
}

function buildAnswerString(
  questions: ClarifyingQuestion[],
  committed: CommittedAnswer[],
  final: CommittedAnswer
): string {
  const ordered = [...committed, final].sort(
    (a, b) => a.questionIndex - b.questionIndex
  );
  return ordered
    .map((c) => {
      const q = questions[c.questionIndex];
      return `${q.question}: ${c.choiceLabel}`;
    })
    .join(". ");
}

export const ClarifyingQuestionCard = ({
  assessment,
  questions,
  onSubmit,
  disabled = false,
}: ClarifyingQuestionCardProps) => {
  const [step, setStep] = useState(0);
  const [committed, setCommitted] = useState<CommittedAnswer[]>([]);
  /** Draft text for choices that use an inline textarea (keyed by choice id). */
  const [freeTextDrafts, setFreeTextDrafts] = useState<Record<string, string>>(
    {}
  );

  const total = questions.length;
  const currentQ = questions[step];

  const freeTextChoices = (currentQ.choices ?? []).filter(choiceNeedsFreeText);
  const hasInlineCustom = freeTextChoices.length > 0;

  const draftFor = (choiceId: string) => freeTextDrafts[choiceId] ?? "";
  const hasAnyCustomDraft = freeTextChoices.some((c) =>
    draftFor(c.id).trim()
  );

  useEffect(() => {
    setFreeTextDrafts({});
  }, [step]);

  const commitAndAdvance = useCallback(
    (entry: CommittedAnswer) => {
      if (step >= total - 1) {
        onSubmit(buildAnswerString(questions, committed, entry));
        return;
      }
      setCommitted((prev) => [...prev, entry]);
      setStep((s) => s + 1);
    },
    [committed, onSubmit, questions, step, total]
  );

  const handlePick = useCallback(
    (choiceId: string) => {
      if (disabled) return;
      const q = questions[step];
      const choice = q.choices.find((c) => c.id === choiceId);
      if (!choice || choiceNeedsFreeText(choice)) return;

      setFreeTextDrafts({});
      commitAndAdvance({
        questionIndex: step,
        choiceId: choice.id,
        choiceLabel: choice.label,
      });
    },
    [commitAndAdvance, disabled, questions, step]
  );

  const handleInlineCustomContinue = useCallback(() => {
    if (disabled) return;
    const q = questions[step];
    const ft = (q.choices ?? []).filter(choiceNeedsFreeText);
    if (ft.length === 0) return;

    const trimmed = ft.map((c) => ({
      choice: c,
      text: (freeTextDrafts[c.id] ?? "").trim(),
    }));

    if (ft.length === 1) {
      const t = trimmed[0];
      if (!t.text) return;
      const entry: CommittedAnswer = {
        questionIndex: step,
        choiceId: t.choice.id,
        choiceLabel: `${t.choice.label}: ${t.text}`,
      };
      setFreeTextDrafts({});
      commitAndAdvance(entry);
      return;
    }

    if (trimmed.some((t) => !t.text)) return;
    const combinedLabel = trimmed
      .map((t) => `${t.choice.label}: ${t.text}`)
      .join(" | ");
    const entry: CommittedAnswer = {
      questionIndex: step,
      choiceId: trimmed[0].choice.id,
      choiceLabel: combinedLabel,
    };
    setFreeTextDrafts({});
    commitAndAdvance(entry);
  }, [commitAndAdvance, disabled, freeTextDrafts, questions, step]);

  if (disabled) {
    return (
      <div className="mt-3 w-full min-w-0 rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
        <p className="text-xs text-muted-foreground">{assessment}</p>
        <ul className="space-y-2 text-sm text-muted-foreground">
          {questions.map((q, i) => (
            <li key={i} className="list-inside list-disc">
              <span className="text-foreground font-medium">{q.question}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="mt-3 w-full min-w-0 rounded-xl border border-border/60 bg-muted/20 p-4 space-y-4">
      <p className="text-xs text-muted-foreground">{assessment}</p>

      {committed.map((c) => {
        const q = questions[c.questionIndex];
        return (
          <div key={c.questionIndex} className="space-y-2">
            <p className="text-sm font-medium text-foreground">{q.question}</p>
            <div className="flex justify-end">
              <div
                className="inline-flex max-w-[95%] rounded-md border border-primary/30 bg-primary px-3 py-2 text-left text-sm font-medium text-primary-foreground shadow-sm whitespace-pre-wrap break-words"
                style={{ borderRadius: "1px 8px 1px 8px" }}
              >
                {c.choiceLabel}
              </div>
            </div>
          </div>
        );
      })}

      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Question {step + 1} of {total}
        </p>
        <div className="flex items-start gap-1.5">
          <p className="text-sm font-medium text-foreground leading-snug">
            {currentQ.question}
          </p>
          {currentQ.why ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="mt-0.5 shrink-0 rounded-full p-0.5 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label="Why we ask this"
                >
                  <HelpCircle className="size-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs text-balance">
                {currentQ.why}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(currentQ.choices ?? []).map((choice, ci) => {
            if (choiceNeedsFreeText(choice)) {
              const fieldId = `clarify-ft-${step}-${choice.id ?? ci}`;
              return (
                <div
                  key={choice.id ?? ci}
                  className="flex min-h-[5.25rem] flex-col rounded-lg border border-border/60 bg-background p-1.5 shadow-sm transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25"
                >
                  <label
                    htmlFor={fieldId}
                    className="text-[11px] font-semibold leading-tight text-foreground"
                  >
                    {choice.label}
                  </label>
                  <Textarea
                    id={fieldId}
                    value={draftFor(choice.id)}
                    onChange={(e) =>
                      setFreeTextDrafts((prev) => ({
                        ...prev,
                        [choice.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      choice.description?.trim()
                        ? choice.description
                        : "Domain, entities, relationships…"
                    }
                    rows={2}
                    className="mt-1 min-h-[2.875rem] flex-1 resize-none text-xs [field-sizing:fixed] py-1.5"
                  />
                </div>
              );
            }

            return (
              <button
                key={choice.id ?? ci}
                type="button"
                onClick={() => handlePick(choice.id)}
                className={cn(
                  "flex min-h-[4.5rem] flex-col items-stretch justify-center rounded-lg border px-3 py-2.5 text-left text-xs transition-all",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  "border-border/60 bg-background hover:border-primary/40 hover:bg-muted/40 text-foreground"
                )}
              >
                <span className="font-medium leading-tight">{choice.label}</span>
                {choice.description ? (
                  <span className="mt-1 text-[11px] leading-snug text-muted-foreground">
                    {choice.description}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {hasInlineCustom ? (
          <div className="pt-1">
            <Button
              type="button"
              size="sm"
              disabled={!hasAnyCustomDraft}
              onClick={handleInlineCustomContinue}
            >
              Continue
            </Button>
          </div>
        ) : null}
      </div>

      {step === total - 1 && !hasInlineCustom ? (
        <p className="text-xs text-muted-foreground">
          Pick an option below to finish — your diagram request continues
          automatically.
        </p>
      ) : null}
      {step === total - 1 && hasInlineCustom ? (
        <p className="text-xs text-muted-foreground">
          Pick a preset or type in Custom, then Continue — your diagram request
          continues automatically.
        </p>
      ) : null}
      {step < total - 1 && hasInlineCustom ? (
        <p className="text-xs text-muted-foreground">
          Pick a preset or fill Custom and tap Continue for the next question.
        </p>
      ) : null}
    </div>
  );
};
