"use client";

import { Check, Palette, Sun, Moon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ALL_THEMES } from "@/config/color-themes";
import { cn } from "@/lib/utils";

interface ColorThemePickerProps {
  value: string;
  onChange: (id: string) => void;
  diagramColorMode: "light" | "dark";
  onDiagramColorModeChange: (mode: "light" | "dark") => void;
  /** DOM id for onboarding coach marks (scoped per responsive toolbar instance). */
  paletteTriggerId?: string;
}

export function ColorThemePicker({
  value,
  onChange,
  diagramColorMode,
  onDiagramColorModeChange,
  paletteTriggerId,
}: ColorThemePickerProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={paletteTriggerId}
          className={cn(
            "h-8 w-8 p-0 rounded-full border-0 bg-transparent flex items-center justify-center",
            "hover:bg-muted/80 focus:outline-none transition-all duration-200 hover:scale-105"
          )}
          title="Choose diagram color theme"
        >
          <Palette className="w-4 h-4" />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-64 p-3" sideOffset={6}>
        {/* Header */}
        <p className="text-xs font-medium text-muted-foreground mb-2 px-0.5">
          Diagram Colors
        </p>

        {/* Light / Dark segmented toggle */}
        <div className="flex gap-1 p-1 rounded-lg bg-muted mb-3">
          <button
            onClick={() => onDiagramColorModeChange("light")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1 px-2 rounded-md text-xs font-medium transition-all duration-150",
              diagramColorMode === "light"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Sun className="w-3.5 h-3.5" />
            Light
          </button>
          <button
            onClick={() => onDiagramColorModeChange("dark")}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-1 px-2 rounded-md text-xs font-medium transition-all duration-150",
              diagramColorMode === "dark"
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Moon className="w-3.5 h-3.5" />
            Dark
          </button>
        </div>

        {/* Theme list */}
        <div className="space-y-0.5">
          {ALL_THEMES.map((theme) => {
            const isSelected = theme.id === value;
            const palette = theme[diagramColorMode];

            return (
              <button
                key={theme.id}
                onClick={() => onChange(theme.id)}
                className={cn(
                  "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors duration-100",
                  isSelected
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted/60 text-foreground"
                )}
              >
                <span className="w-3.5 shrink-0 flex items-center justify-center">
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                </span>
                <span className="text-xs font-medium leading-none flex-1 truncate">
                  {theme.name}
                </span>
                <span
                  className="flex items-center gap-0.5 shrink-0 px-1 py-0.5 rounded"
                  style={{ backgroundColor: palette.canvasBg }}
                >
                  {[
                    { fill: palette.primaryFill,   stroke: palette.primaryStroke   },
                    { fill: palette.secondaryFill,  stroke: palette.secondaryStroke },
                    { fill: palette.successFill,    stroke: palette.successStroke   },
                    { fill: palette.warningFill,    stroke: palette.warningStroke   },
                    { fill: palette.errorFill,      stroke: palette.errorStroke     },
                  ].map(({ fill, stroke }, i) => (
                    <span
                      key={i}
                      className="inline-block w-3 h-3 rounded-sm"
                      style={{
                        backgroundColor: fill,
                        border: `1.5px solid ${stroke}`,
                      }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
