import type { Step } from "react-joyride";

/** Eligibility: `savedDiagramCount` from `getUserSavedDiagramCount` (0 = no persisted diagrams); auto-run only on `/diagram/new`. */

export type OnboardingCoachLayout = "mobile" | "desktop";

export function buildCoachMarkSteps(layout: OnboardingCoachLayout): Step[] {
  const x = layout;
  return [
    {
      target: "#onboarding-icons-toggle",
      title: "Add icons to your diagram",
      content:
        "Enable this before sending a prompt to automatically add visual icons to shapes — great for cloud and system diagrams.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-code-upload",
      title: "Generate from a repository",
      content:
        "Connect a codebase and generate an architecture or dependency diagram from your repo (available when creating a new diagram).",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-diagram-type",
      title: "Diagram type",
      content:
        "Choose a diagram style (flowchart, sequence, class, and more) so the AI shapes the layout and notation to match.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: "#onboarding-attach-file",
      title: "Attach an image or document",
      content:
        "Upload a screenshot, whiteboard photo, or document and the AI will generate a diagram from it automatically.",
      placement: "top",
      skipBeacon: true,
    },
    {
      target: `#onboarding-color-theme-${x}`,
      title: "Change the color theme",
      content:
        "Pick from built-in color themes to match your brand or presentation style — no manual styling required.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-direction-${x}`,
      title: "Layout direction",
      content:
        "Control whether the graph flows up, down, left, or right — handy for wide vs tall diagrams.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-layout-engine-${x}`,
      title: "Layout engine",
      content:
        "Switch between layout engines to change how nodes and edges are arranged (e.g. ELK vs Dagre).",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-look-${x}`,
      title: "Look (Classic or Sketch)",
      content:
        "Toggle the diagram look — crisp classic lines or a hand-drawn sketch style for whiteboard-style visuals.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-font-size-${x}`,
      title: "Adjust the font size",
      content:
        "Make text larger or smaller across the entire diagram — useful when preparing slides or sharing screenshots.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-publish-${x}`,
      title: "Publish image",
      content:
        "Publish your diagram as a public image link: pick an aspect ratio, then publish — great for embedding in docs or sharing a stable URL.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: `#onboarding-export-${x}`,
      title: "Export your diagram",
      content:
        "Download SVG or PNG (including preset sizes for slides), export as Draw.io, or get Mermaid code — open this menu to pick the format you need.",
      placement: "bottom",
      skipBeacon: true,
    },
    {
      target: "#onboarding-sidebar-convert-mermaid",
      title: "Convert to Mermaid",
      content:
        "Insert Mermaid into READMEs, Confluence, or Notion — your diagram is sent to the chat as Mermaid syntax.",
      placement: "right",
      skipBeacon: true,
    },
  ];
}
