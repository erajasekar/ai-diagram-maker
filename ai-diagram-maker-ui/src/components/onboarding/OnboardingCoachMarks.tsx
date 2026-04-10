"use client";

import { useCallback, useEffect, useState } from "react";
import { STATUS, useJoyride, type EventData, type Step } from "react-joyride";
import {
  buildCoachMarkSteps,
  type OnboardingCoachLayout,
} from "@/lib/constants/onboarding-coach-marks";
import { BREAKPOINTS } from "@/lib/breakpoints";
import {
  TOUR_TARGET_INITIAL_DELAY_MS,
  TOUR_TARGET_MAX_POLLS,
  TOUR_TARGET_POLL_MS,
} from "@/components/onboarding/onboarding-coach-marks.constants";
import type { OnboardingCoachMarksProps } from "@/components/onboarding/onboarding-coach-marks.types";
import { OnboardingJoyrideTooltip } from "@/components/onboarding/OnboardingJoyrideTooltip";

function coachLayoutFromViewport(): OnboardingCoachLayout {
  if (typeof window === "undefined") return "desktop";
  return window.matchMedia(`(min-width: ${BREAKPOINTS.DESKTOP_MIN}px)`).matches
    ? "desktop"
    : "mobile";
}

function filterStepsForDom(stepList: Step[]): Step[] {
  return stepList.filter((s) => {
    if (typeof s.target !== "string") return true;
    return document.querySelector(s.target) !== null;
  });
}

/**
 * Dimmed overlay path: first child path of the spotlight SVG (full-screen mask with cutout).
 * Clicks there should skip the tour — react-joyride's overlayClickAction "close" advances the step index.
 */
function isJoyrideOverlayMaskPath(target: EventTarget | null): boolean {
  if (!(target instanceof SVGPathElement)) return false;
  const svg = target.closest("svg.react-joyride__spotlight");
  return !!svg && svg.children[0] === target;
}

export function OnboardingCoachMarks({
  run,
  onRunEnd,
  onFinishedOrSkipped,
  onTargetsUnavailable,
  onNoStepTargets,
}: OnboardingCoachMarksProps) {
  const [activeSteps, setActiveSteps] = useState<Step[]>([]);
  const [joyrideRun, setJoyrideRun] = useState(false);

  useEffect(() => {
    if (!run) {
      setJoyrideRun(false);
      setActiveSteps([]);
      return;
    }
    let cancelled = false;
    let timeoutId: number | undefined;
    let best: Step[] = [];

    const finish = (built: Step[]) => {
      if (cancelled) return;
      if (built.length === 0) {
        onTargetsUnavailable?.();
        onNoStepTargets?.();
        onRunEnd();
        return;
      }
      setActiveSteps(built);
      setJoyrideRun(true);
    };

    const poll = (i: number) => {
      if (cancelled) return;
      const allSteps = buildCoachMarkSteps(coachLayoutFromViewport());
      const built = filterStepsForDom(allSteps);
      if (built.length > best.length) {
        best = built;
      }
      if (best.length === allSteps.length || i >= TOUR_TARGET_MAX_POLLS) {
        finish(best);
        return;
      }
      timeoutId = window.setTimeout(() => poll(i + 1), TOUR_TARGET_POLL_MS);
    };

    timeoutId = window.setTimeout(() => poll(0), TOUR_TARGET_INITIAL_DELAY_MS);

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [run, onRunEnd, onTargetsUnavailable, onNoStepTargets]);

  const tourActive = joyrideRun && activeSteps.length > 0;

  const handleEvent = useCallback(
    (data: EventData) => {
      if (data.status !== STATUS.FINISHED && data.status !== STATUS.SKIPPED) {
        return;
      }
      onFinishedOrSkipped?.();
      onRunEnd();
    },
    [onFinishedOrSkipped, onRunEnd]
  );

  const { Tour, controls } = useJoyride({
    steps: activeSteps,
    run: tourActive,
    continuous: true,
    scrollToFirstStep: true,
    tooltipComponent: OnboardingJoyrideTooltip,
    onEvent: handleEvent,
    options: {
      primaryColor: "var(--primary)",
      backgroundColor: "var(--popover)",
      textColor: "var(--popover-foreground)",
      arrowColor: "var(--popover)",
      zIndex: 10000,
      showProgress: true,
      spotlightRadius: 8,
      buttons: ["back", "close", "primary", "skip"],
      /** "close" advances the step index in continuous mode — same as Next. */
      overlayClickAction: false,
      /** Tooltip X should end the tour, not advance a step. */
      closeButtonAction: "skip",
      /** Escape was also mapped to "close" (advance); disable so only buttons drive flow. */
      dismissKeyAction: false,
    },
  });

  useEffect(() => {
    if (!tourActive) return;

    const onPointerDownCapture = (e: PointerEvent) => {
      if (!isJoyrideOverlayMaskPath(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      controls.skip();
    };

    document.addEventListener("pointerdown", onPointerDownCapture, true);
    return () => document.removeEventListener("pointerdown", onPointerDownCapture, true);
  }, [tourActive, controls]);

  if (!tourActive) {
    return null;
  }

  return Tour;
}
