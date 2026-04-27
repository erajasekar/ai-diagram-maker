"use client";

import { useCallback, useState } from "react";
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
  const [freeTextChoice, setFreeTextChoice] = useState<ClarifyingChoice | null>(
    null
  );
  const [freeTextValue, setFreeTextValue] = useState("");

  const total = questions.length;
  const currentQ = questions[step];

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
      if (!choice) return;

      if (choiceNeedsFreeText(choice)) {
        if (freeTextChoice?.id === choice.id) return;
        setFreeTextChoice(choice);
        setFreeTextValue("");
        return;
      }

      setFreeTextChoice(null);
      setFreeTextValue("");
      commitAndAdvance({
        questionIndex: step,
        choiceId: choice.id,
        choiceLabel: choice.label,
      });
    },
    [commitAndAdvance, disabled, freeTextChoice?.id, questions, step]
  );

  const handleFreeTextContinue = useCallback(() => {
    if (!freeTextChoice || disabled) return;
    const detail = freeTextValue.trim();
    if (!detail) return;

    const entry: CommittedAnswer = {
      questionIndex: step,
      choiceId: freeTextChoice.id,
      choiceLabel: `${freeTextChoice.label}: ${detail}`,
    };
    setFreeTextChoice(null);
    setFreeTextValue("");
    commitAndAdvance(entry);
  }, [commitAndAdvance, disabled, freeTextChoice, freeTextValue, step]);

  const cancelFreeText = useCallback(() => {
    setFreeTextChoice(null);
    setFreeTextValue("");
  }, []);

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
            const isCustomSelected =
              freeTextChoice !== null && freeTextChoice.id === choice.id;
            const dimOthers =
              freeTextChoice !== null && freeTextChoice.id !== choice.id;
            return (
              <button
                key={choice.id ?? ci}
                type="button"
                onClick={() => handlePick(choice.id)}
                className={cn(
                  "flex min-h-[4.5rem] flex-col items-stretch justify-center rounded-lg border px-3 py-2.5 text-left text-xs transition-all",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  isCustomSelected
                    ? "border-primary border-2 bg-primary text-primary-foreground shadow-md"
                    : "border-border/60 bg-background hover:border-primary/40 hover:bg-muted/40 text-foreground",
                  dimOthers && "opacity-65"
                )}
              >
                <span className="font-medium leading-tight">{choice.label}</span>
                {choice.description ? (
                  <span
                    className={cn(
                      "mt-1 text-[11px] leading-snug",
                      isCustomSelected
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground"
                    )}
                  >
                    {choice.description}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {freeTextChoice ? (
          <div className="space-y-2 border-t border-border/60 pt-3 mt-1">
            <p className="text-xs text-muted-foreground">
              Add your domain, entities, and relationships below, then Continue.
            </p>
            <Textarea
              value={freeTextValue}
              onChange={(e) => setFreeTextValue(e.target.value)}
              placeholder="e.g. A small library system with Books, Members, Loans, and Librarians…"
              rows={3}
              className="[field-sizing:fixed] min-h-0 h-[4.25rem] max-h-48 resize-y text-sm"
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                disabled={!freeTextValue.trim()}
                onClick={handleFreeTextContinue}
              >
                Continue
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={cancelFreeText}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {step === total - 1 && !freeTextChoice ? (
        <p className="text-xs text-muted-foreground">
          Pick an option below to finish — your diagram request continues
          automatically.
        </p>
      ) : null}
      {step === total - 1 && freeTextChoice ? (
        <p className="text-xs text-muted-foreground">
          Add your description and tap Continue — your diagram request continues
          automatically.
        </p>
      ) : null}
      {step < total - 1 && freeTextChoice ? (
        <p className="text-xs text-muted-foreground">
          After Continue, you will see the next question.
        </p>
      ) : null}
    </div>
  );
};
