export interface ColorThemePickerProps {
  value: string;
  onChange: (id: string) => void;
  diagramColorMode: "light" | "dark";
  onDiagramColorModeChange: (mode: "light" | "dark") => void;
  /** DOM id for onboarding coach marks (scoped per responsive toolbar instance). */
  paletteTriggerId?: string;
}
