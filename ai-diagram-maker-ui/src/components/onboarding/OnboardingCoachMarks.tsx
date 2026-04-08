"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { STATUS, type EventData, type Step } from "react-joyride";
import {
  buildCoachMarkSteps,
  type OnboardingCoachLayout,
} from "@/lib/constants/onboarding-coach-marks";

const Joyride = dynamic(() => import("react-joyride").then((m) => m.Joyride), {
  ssr: false,
});

function coachLayoutFromViewport(): OnboardingCoachLayout {
  if (typeof window === "undefined") return "desktop";
  return window.matchMedia("(min-width: 1024px)").matches ? "desktop" : "mobile";
}

export function OnboardingCoachMarks({
  run,
  onRunEnd,
  onTargetsUnavailable,
}: {
  run: boolean;
  onRunEnd: () => void;
  /** When no step targets exist in the DOM, parent can clear its “already launched” guard and retry on a later render. */
  onTargetsUnavailable?: () => void;
}) {
  const [activeSteps, setActiveSteps] = useState<Step[]>([]);
  const [joyrideRun, setJoyrideRun] = useState(false);

  useEffect(() => {
    if (!run) {
      setJoyrideRun(false);
      setActiveSteps([]);
      return;
    }
    const layout = coachLayoutFromViewport();
    const buildAndApply = () => {
      const steps = buildCoachMarkSteps(layout);
      const built = steps.filter((s) => {
        if (typeof s.target !== "string") return true;
        return !!document.querySelector(s.target);
      });
      if (built.length === 0) {
        onTargetsUnavailable?.();
        onRunEnd();
        return;
      }
      setActiveSteps(built);
      setJoyrideRun(true);
    };
    // Parent may just have switched back to chat view; defer so portals / picker mount.
    const t = window.setTimeout(buildAndApply, 120);
    return () => clearTimeout(t);
  }, [run, onRunEnd, onTargetsUnavailable]);

  const handleEvent = useCallback(
    (data: EventData) => {
      if (data.status !== STATUS.FINISHED && data.status !== STATUS.SKIPPED) {
        return;
      }
      onRunEnd();
    },
    [onRunEnd]
  );

  if (!joyrideRun || activeSteps.length === 0) {
    return null;
  }

  return (
    <Joyride
      steps={activeSteps}
      run={joyrideRun}
      continuous
      scrollToFirstStep
      onEvent={handleEvent}
      options={{
        primaryColor: "var(--primary)",
        zIndex: 10000,
        showProgress: true,
        spotlightRadius: 8,
        buttons: ["back", "close", "primary", "skip"],
        overlayClickAction: "close",
      }}
      styles={{
        tooltip: {
          borderRadius: "12px",
          fontSize: "14px",
        },
        tooltipTitle: {
          fontSize: "15px",
          fontWeight: 600,
        },
        buttonPrimary: {
          borderRadius: "8px",
          padding: "8px 16px",
        },
        buttonSkip: {
          color: "var(--muted-foreground)",
        },
      }}
    />
  );
}
