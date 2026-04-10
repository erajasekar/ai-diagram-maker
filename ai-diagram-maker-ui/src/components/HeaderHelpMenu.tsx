"use client";

import { useContext, useState } from "react";
import { BookOpen, ChevronDown, HelpCircle, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { HeaderHelpTourContext } from "@/components/HeaderHelpTourContext";
import {
  HEADER_HELP_DROPDOWN_CLASS,
  HEADER_HELP_DROPDOWN_HEADER_CLASS,
  HEADER_HELP_MENU_ROW_CLASS,
  USER_GUIDE_URL,
} from "@/components/HeaderHelpMenu.constants";
import type { HeaderHelpMenuProps } from "@/components/HeaderHelpMenu.types";

export type { HeaderHelpMenuVariant } from "@/components/HeaderHelpMenu.types";

/** Matches `UserProfile` dropdown: panel, header strip, icon + label rows. */
export function HeaderHelpMenu({ variant }: HeaderHelpMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const tourCtx = useContext(HeaderHelpTourContext);
  const onStartProductTour = tourCtx?.onStartProductTour;

  const handleTipsSelect = () => {
    if (onStartProductTour) {
      onStartProductTour();
      return;
    }
    router.push("/diagram/new?tips=1");
  };

  const triggerClass =
    variant === "gradient"
      ? "text-white/80 hover:text-white hover:bg-white/10"
      : "text-foreground/70 hover:text-foreground hover:bg-accent";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center space-x-2 p-2 rounded-lg transition-colors",
          triggerClass
        )}
        aria-label="Help menu"
        aria-expanded={isOpen}
      >
        <HelpCircle className="w-5 h-5 shrink-0" strokeWidth={2} />
        <ChevronDown className="w-4 h-4 shrink-0" strokeWidth={2} />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
            aria-hidden
          />
          <div className={HEADER_HELP_DROPDOWN_CLASS}>
            <div className={HEADER_HELP_DROPDOWN_HEADER_CLASS}>
              <p className="text-sm font-medium text-foreground">Help</p>
              <p className="text-xs text-muted-foreground">
                User guide & product tour
              </p>
            </div>
            <div className="p-1">
              <a
                href={USER_GUIDE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={HEADER_HELP_MENU_ROW_CLASS}
                onClick={() => setIsOpen(false)}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>User guide</span>
              </a>
              <button
                type="button"
                className={HEADER_HELP_MENU_ROW_CLASS}
                onClick={() => {
                  handleTipsSelect();
                  setIsOpen(false);
                }}
              >
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>Tips</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
