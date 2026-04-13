"use client";

import { useEffect, useMemo, useState } from "react";
import { Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { BREAKPOINTS } from "@/lib/breakpoints";
import {
  CHAT_EMPTY_STATE_STRINGS,
  PROMPT_CARD_DEFINITIONS,
  PROMPT_CARD_ICON_MAP,
} from "@/lib/constants/welcome-prompt-cards.catalog";
import type { ChatEmptyStateProps, PromptCardDefinition } from "@/types/welcome-prompt-cards";

function useIsNarrowMobile(): boolean {
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const query = `(max-width: ${BREAKPOINTS.MD - 1}px)`;
    const mq = window.matchMedia(query);
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return narrow;
}

export function ChatEmptyState({
  onPromptSelect,
  onCodeUpload,
  showCodeUpload = true,
}: ChatEmptyStateProps) {
  const isNarrow = useIsNarrowMobile();

  const visiblePromptCards = useMemo((): PromptCardDefinition[] => {
    if (isNarrow) {
      return PROMPT_CARD_DEFINITIONS.filter((c) => c.includeOnNarrowViewport);
    }
    return PROMPT_CARD_DEFINITIONS;
  }, [isNarrow]);

  const UploadIcon = PROMPT_CARD_ICON_MAP.upload;

  return (
    <div className="flex flex-col items-center py-6 px-1">
      <div className="mb-6 flex flex-col items-center text-center max-w-md">
        <h2 className="text-xl font-semibold text-foreground">
          {CHAT_EMPTY_STATE_STRINGS.heading}
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          {CHAT_EMPTY_STATE_STRINGS.subtitle}
        </p>
      </div>

      <div className="grid w-full max-w-xl grid-cols-2 gap-2 sm:gap-3">
        {visiblePromptCards.map((card) => {
          const Icon = PROMPT_CARD_ICON_MAP[card.iconId];
          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                onPromptSelect({ prompt: card.prompt, cardId: card.id })
              }
              className={cn(
                "min-w-0 rounded-lg border border-border bg-card p-3 sm:p-4 text-left transition-all",
                "hover:border-primary/40 hover:bg-primary/5 cursor-pointer",
                "active:scale-[0.98]"
              )}
            >
              <Icon className="w-5 h-5 text-primary/70 mb-2" aria-hidden />
              <div className="text-sm font-semibold text-foreground">
                {card.title}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed mt-1 break-words">
                {card.description}
              </p>
            </button>
          );
        })}

        {showCodeUpload && (
          <button
            type="button"
            onClick={onCodeUpload}
            className={cn(
              "min-w-0 rounded-lg border border-dashed border-border bg-card/50 p-3 sm:p-4 text-left transition-all",
              "hover:border-primary/40 hover:bg-primary/5 cursor-pointer",
              "active:scale-[0.98]"
            )}
          >
            <UploadIcon className="w-5 h-5 text-primary/70 mb-2" aria-hidden />
            <div className="text-sm font-semibold text-foreground">
              {CHAT_EMPTY_STATE_STRINGS.uploadTitle}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mt-1 break-words">
              {CHAT_EMPTY_STATE_STRINGS.uploadDescription}
            </p>
          </button>
        )}
      </div>

      {/* Plan mode tip - shown after prompt cards so it doesn't compete visually */}
      <div className="mt-4 flex items-center gap-2 px-3 py-2.5 bg-primary/5 border border-primary/15 rounded-xl max-w-xl w-full">
        <Lightbulb className="w-4 h-4 shrink-0 text-primary/70" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          <span className="font-medium text-foreground/80">Tip:</span>{" "}
          {CHAT_EMPTY_STATE_STRINGS.planModeTip}
        </p>
      </div>
    </div>
  );
}
