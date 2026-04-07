"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Server,
  GitBranch,
  GitMerge,
  Database,
  Layers,
  Upload,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BREAKPOINTS } from "@/lib/breakpoints";

export interface PromptCardConfig {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  prompt: string;
  /** When true, parent should enable diagram icons before sending */
  enableIcons?: boolean;
  /** When true, card is shown on narrow viewports (under 768px); desktop shows all cards */
  includeOnNarrowViewport?: boolean;
}

const PROMPT_CARDS: PromptCardConfig[] = [
  {
    id: "system-arch",
    title: "System Architecture",
    description: "Microservices with Redis, PostgreSQL & an API gateway in Docker",
    icon: Server,
    prompt:
      "Create diagram for React Frontend talks to Node API. API uses Redis and Postgres. Everything runs in Docker",
    enableIcons: true,
    includeOnNarrowViewport: true,
  },
  {
    id: "oauth-sequence",
    title: "OAuth Sequence",
    description: "Step-by-step OAuth 2.0 login sequence",
    icon: GitBranch,
    prompt: "Draw a sequence diagram showing how a user logs in using OAuth",
  },
  {
    id: "login-flow",
    title: "Login Flowchart",
    description: "Login, validation, success and error paths",
    icon: GitMerge,
    prompt:
      "Create a flowchart for Simple login flow: User enters credentials (username and password) in Login Form. Submit to Validate Credentials step. If credentials are valid, route to Success -> Redirect to Dashboard. If invalid, route to Failure -> Show Error Message, then back to Login Form to retry.",
    includeOnNarrowViewport: true,
  },
  {
    id: "er-blog",
    title: "ER Diagram",
    description: "Blogging platform: users, posts, comments, tags",
    icon: Database,
    prompt:
      "Generate an ER diagram for a blogging platform with users, posts, comments, tags",
    includeOnNarrowViewport: true,
  },
  {
    id: "uml-class",
    title: "UML Class Diagram",
    description: "Social platform: User, Post, Comment, Like, Follow",
    icon: Layers,
    prompt:
      "Create a UML class diagram for a social media platform with User, Post, Comment, Like Follow classes with their attributes and relationships",
  },
];

export interface ChatEmptyStateProps {
  onPromptSelect: (prompt: string, options?: { enableIcons?: boolean }) => void;
  onCodeUpload: () => void;
  showCodeUpload?: boolean;
}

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

  const visiblePromptCards = useMemo(() => {
    if (isNarrow) {
      return PROMPT_CARDS.filter((c) => c.includeOnNarrowViewport);
    }
    return PROMPT_CARDS;
  }, [isNarrow]);

  return (
    <div className="flex flex-col items-center py-6 px-1">
      <div className="mb-6 flex flex-col items-center text-center max-w-md">
        <div
          className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10"
          aria-hidden
        >
          <Sparkles className="h-6 w-6 text-primary" />
        </div>
        <h2 className="text-xl font-semibold text-foreground">
          What would you like to diagram?
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Choose a starting point or describe your own below.
        </p>
      </div>

      <div
        className={cn(
          "grid w-full max-w-xl gap-3",
          isNarrow ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
        )}
      >
        {visiblePromptCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                onPromptSelect(card.prompt, {
                  enableIcons: card.enableIcons,
                })
              }
              className={cn(
                "rounded-lg border border-border bg-card p-4 text-left transition-all",
                "hover:border-primary/40 hover:bg-primary/5 cursor-pointer",
                "active:scale-[0.98]"
              )}
            >
              <Icon className="w-5 h-5 text-primary/70 mb-2" aria-hidden />
              <div className="text-sm font-semibold text-foreground">
                {card.title}
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed mt-1">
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
              "rounded-lg border border-dashed border-border bg-card/50 p-4 text-left transition-all",
              "hover:border-primary/40 hover:bg-primary/5 cursor-pointer",
              "active:scale-[0.98]"
            )}
          >
            <Upload className="w-5 h-5 text-primary/70 mb-2" aria-hidden />
            <div className="text-sm font-semibold text-foreground">
              Upload Code
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
              Generate architecture from your repo
            </p>
          </button>
        )}
      </div>
    </div>
  );
}
