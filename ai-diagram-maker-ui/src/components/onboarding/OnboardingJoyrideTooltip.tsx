"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { TooltipRenderProps } from "react-joyride";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { plainTextFromReactNode } from "@/lib/react-plain-text";
import {
  JOYRIDE_TOOLTIP_MAX_WIDTH_CLASS,
  JOYRIDE_TOOLTIP_VIEWPORT_GUTTER_PX,
  ONBOARDING_TOUR_ARIA_LABEL_FALLBACK,
} from "@/components/onboarding/onboarding-coach-marks.constants";

/**
 * Joyride default tooltip uses inline `styles`; this component matches behavior with Tailwind `className`
 * so the tour matches the app theme (popover, borders, shadcn buttons).
 */
export function OnboardingJoyrideTooltip({
  backProps,
  closeProps,
  index,
  isLastStep,
  primaryProps,
  skipProps,
  step,
  tooltipProps,
}: TooltipRenderProps) {
  const { buttons, content, title } = step;
  const primaryButtonLabel = isLastStep ? "All set" : primaryProps.title;
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    setIsCollapsed(false);
  }, [index]);

  const widthStyle = useMemo((): CSSProperties | undefined => {
    let w = step.width;
    if (
      typeof w === "number" &&
      typeof window !== "undefined" &&
      window.innerWidth < w
    ) {
      w = window.innerWidth - JOYRIDE_TOOLTIP_VIEWPORT_GUTTER_PX;
    }
    if (typeof w === "number") return { width: w };
    if (w != null) return { width: w };
    return undefined;
  }, [step.width]);

  const ariaProps = title
    ? {
        "aria-labelledby": "joyride-tooltip-title" as const,
        ...(!isCollapsed
          ? ({ "aria-describedby": "joyride-tooltip-content" as const } as const)
          : {}),
      }
    : {
        "aria-label":
          plainTextFromReactNode(content) || ONBOARDING_TOUR_ARIA_LABEL_FALLBACK,
        ...(!isCollapsed
          ? ({ "aria-describedby": "joyride-tooltip-content" as const } as const)
          : {}),
      };

  const showFooter = buttons.some(
    (b) => b === "back" || b === "primary" || b === "skip"
  );

  return (
    <div
      key="JoyrideTooltip"
      className={cn(
        "react-joyride__tooltip relative box-border w-full rounded-xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-lg",
        JOYRIDE_TOOLTIP_MAX_WIDTH_CLASS
      )}
      style={widthStyle}
      data-joyride-step={index}
      {...(step.id ? { "data-joyride-id": step.id } : {})}
      {...tooltipProps}
      {...ariaProps}
    >
      {buttons.includes("close") && (
        <div className="absolute right-1 top-1 flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            data-testid="button-collapse"
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? "Expand tour step details" : "Collapse tour step details"}
            onClick={() => setIsCollapsed((prev) => !prev)}
          >
            {isCollapsed ? (
              <ChevronDown className="size-4 shrink-0" aria-hidden />
            ) : (
              <ChevronUp className="size-4 shrink-0" aria-hidden />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            data-testid="button-close"
            {...closeProps}
          >
            <X className="size-4 shrink-0" aria-hidden />
            <span className="sr-only">
              {plainTextFromReactNode(
                (closeProps as { children?: ReactNode }).children
              )}
            </span>
          </Button>
        </div>
      )}

      <div className={cn("text-center leading-snug", buttons.includes("close") && "pr-[4.5rem]")}>
        {title ? (
          <h4
            id="joyride-tooltip-title"
            className="m-0 text-base font-semibold text-foreground"
          >
            {title}
          </h4>
        ) : null}
        {!isCollapsed ? (
          <div
            id="joyride-tooltip-content"
            className={cn("py-3", !title && "pt-1")}
          >
            {content}
          </div>
        ) : null}
      </div>

      {!isCollapsed && showFooter ? (
        <div className="flex items-center justify-end gap-2">
          <div className="flex min-w-0 flex-1 justify-start">
            {buttons.includes("skip") && !isLastStep ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
                data-testid="button-skip"
                {...skipProps}
              />
            ) : null}
          </div>
          {buttons.includes("back") && index > 0 ? (
            <Button variant="outline" size="sm" data-testid="button-back" {...backProps} />
          ) : null}
          {buttons.includes("primary") ? (
            <Button
              variant="default"
              size="sm"
              data-testid="button-primary"
              {...primaryProps}
            >
              {primaryButtonLabel}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
