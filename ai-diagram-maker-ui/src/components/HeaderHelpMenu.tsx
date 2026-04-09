"use client";

import { BookOpen, ChevronDown, HelpCircle, Lightbulb } from "lucide-react";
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
import { useContext } from "react";
import { useRouter } from "next/navigation";
import { HeaderHelpTourContext } from "@/components/HeaderHelpTourContext";

const USER_GUIDE_URL = "https://www.aidiagrammaker.com/user-guide";

export type HeaderHelpMenuVariant = "gradient" | "subtle";

interface HeaderHelpMenuProps {
  variant: HeaderHelpMenuVariant;
}

export function HeaderHelpMenu({ variant }: HeaderHelpMenuProps) {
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
      ? "text-white/80 hover:text-white hover:bg-white/10 border-transparent"
      : "text-foreground/70 hover:text-foreground hover:bg-accent";

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex">
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className={cn("transition-all duration-200", triggerClass)}
                aria-label="Help menu"
              >
                <HelpCircle className="w-4 h-4 mr-1 shrink-0" />
                <ChevronDown className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
          </span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>Help</p>
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-52" sideOffset={5}>
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={() =>
            window.open(USER_GUIDE_URL, "_blank", "noopener,noreferrer")
          }
        >
          <BookOpen className="w-4 h-4 mr-2" />
          User guide
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={handleTipsSelect}
        >
          <Lightbulb className="w-4 h-4 mr-2" />
          Tips
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
