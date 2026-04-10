import type { Step } from "react-joyride";

/** Auto-tour: first diagram render on `/diagram/new` after user prompt intent, if no `UserEvent` onboarding completion yet. In-page Help → Tips needs D2; `/diagram/new?tips=1` bypasses that. Up to 15 steps when every DOM target is present (sidebar step omitted on narrow viewports). */

export type OnboardingCoachLayout = "mobile" | "desktop";

export function buildCoachMarkSteps(layout: OnboardingCoachLayout): Step[] {
  const x = layout;
  return [
    {
      target: "#onboarding-icons-toggle",
      title: "Icons",
      content: "Turn on before you prompt to add icons to shapes.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-code-upload",
      title: "Repo → diagram",
      content: "Generate a diagram from a connected codebase (new diagrams).",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-diagram-type",
      title: "Diagram type",
      content: "Sets the diagram types which uses (flowchart, sequence, class, …).",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-attach-file",
      title: "Upload",
      content: "Drop an image or doc; the AI turns it into a diagram.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-chat-code-toggle",
      title: "Chat / code",
      content: "Switch between the chat and the code editor.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-color-theme-${x}`,
      title: "Color theme",
      content: "Pick a built-in palette—no manual styling.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-direction-${x}`,
      title: "Direction",
      content: "Flow up, down, left, or right.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-layout-engine-${x}`,
      title: "Layout engine",
      content: "Change how nodes and edges are arranged (e.g. ELK vs Dagre).",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-look-${x}`,
      title: "Look",
      content: "Classic sharp lines or sketch style.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-font-size-${x}`,
      title: "Font size",
      content: "Scale text for slides or screenshots.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-publish-${x}`,
      title: "Publish",
      content: "Public image link—choose aspect ratio, then publish.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-export-${x}`,
      title: "Export",
      content: "SVG, PNG, Draw.io, or Mermaid from this menu.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-fullscreen-${x}`,
      title: "Fullscreen",
      content: "Present or focus; zoom and export still work.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-revision-navigator-${x}`,
      title: "Revisions",
      content: "Browse versions and revert. Full history is paid; free keeps the latest only.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: "#onboarding-sidebar-convert-mermaid",
      title: "Convert to Mermaid",
      content: "Sends Mermaid to the chat for READMEs and docs tools.",
      placement: "right",
      skipBeacon: true,
    },
  ];
}
