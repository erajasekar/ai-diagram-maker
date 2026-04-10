"use client";

import { useContext, useState } from "react";
import { BookOpen, ChevronDown, HelpCircle, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { HeaderHelpTourContext } from "@/components/HeaderHelpTourContext";

const USER_GUIDE_URL = "https://www.aidiagrammaker.com/user-guide";

export type HeaderHelpMenuVariant = "gradient" | "subtle";

interface HeaderHelpMenuProps {
  variant: HeaderHelpMenuVariant;
}

/** Matches `UserProfile` dropdown: white panel, header strip, icon + label rows. */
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
          <div className="absolute right-0 top-full mt-4 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
            <div className="p-3 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-900">Help</p>
              <p className="text-xs text-gray-500">User guide & product tour</p>
            </div>
            <div className="p-1">
              <a
                href={USER_GUIDE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                onClick={() => setIsOpen(false)}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>User guide</span>
              </a>
              <button
                type="button"
                className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors text-left"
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
