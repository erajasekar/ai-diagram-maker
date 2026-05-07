import type { Step } from "react-joyride";

/** Auto-tour: first diagram render on `/diagram/new` after user prompt intent, if no `UserEvent` onboarding completion yet. In-page Help → Tips needs D2; `/diagram/new?tips=1` bypasses that. Up to 15 steps when every DOM target is present (sidebar step omitted on narrow viewports). */

export type OnboardingCoachLayout = "mobile" | "desktop";

export function buildCoachMarkSteps(layout: OnboardingCoachLayout): Step[] {
  const x = layout;
  return [
    {
      target: "#onboarding-mode-toggle",
      title: "Plan vs Generate",
      content: "Use Plan to think through complex diagrams before drawing, or Generate to create one instantly.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-icons-toggle",
      title: "Icons",
      content: "Turn this on to add icons to the diagram you generate.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-code-upload",
      title: "Repo → diagram",
      content: "Turn your git repo into a diagram.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-model-select",
      title: "AI Model",
      content: "Switch between different AI models that works best for your diagrams.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-diagram-type",
      title: "Diagram type",
      content: "Choose the type of diagram you want to create.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-attach-file",
      title: "Upload",
      content: "Upload an image or document to turn it into a diagram.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-chat-code-toggle",
      title: "Chat / code",
      content: "Switch between prompting in chat and editing the diagram code.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: "#onboarding-collapse-chat-panel",
      title: "Collapse panel",
      content: "Collapse chat and code to maximize canvas space while reviewing your diagram.",
      placement: "left",
      skipBeacon: true,
    },
    {
      target: `#onboarding-color-theme-${x}`,
      title: "Color theme",
      content: "Apply a color palette to match your style or brand.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-direction-${x}`,
      title: "Direction",
      content: "Change the flow direction to fit how you want to present it.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-layout-engine-${x}`,
      title: "Layout engine",
      content: "Try a different layout when you want a cleaner arrangement.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-look-${x}`,
      title: "Look",
      content: "Choose a clean or sketch-style look for the diagram.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-font-size-${x}`,
      title: "Font size",
      content: "Increase or decrease text size for reading or presenting.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-publish-${x}`,
      title: "Publish",
      content: "Create a shareable diagram public image link.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-export-${x}`,
      title: "Export",
      content: "Download or convert your diagram as SVG, PNG, PDF, Draw.io, or Mermaid.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: "#onboarding-canvas-zoom-controls",
      title: "Zoom & fullscreen",
      content:
        "These controls adjust the canvas: zoom in, zoom out, fit to page, and reset zoom. The eye icon opens fullscreen so you can focus on the diagram for presenting, reviewing, or exporting.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-revision-navigator-${x}`,
      title: "Revisions",
      content: "Move through saved versions and restore an earlier one when needed.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: "#onboarding-sidebar-convert-mermaid",
      title: "Convert to Mermaid",
      content: "Turn this diagram into Mermaid for docs, READMEs, or other tools.",
      placement: "right",
      skipBeacon: true,
    },
  ];
}
