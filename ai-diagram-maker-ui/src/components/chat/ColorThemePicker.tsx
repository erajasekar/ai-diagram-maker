"use client";

import { Check, Palette, Sun, Moon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ALL_THEMES, getThemeById } from "@/config/color-themes";
import { cn } from "@/lib/utils";

interface ColorThemePickerProps {
  value: string;
  onChange: (id: string) => void;
  diagramColorMode: "light" | "dark";
  onDiagramColorModeChange: (mode: "light" | "dark") => void;
}

export function ColorThemePicker({
  value,
  onChange,
  diagramColorMode,
  onDiagramColorModeChange,
}: ColorThemePickerProps) {
  const activeTheme = getThemeById(value);
  const activePalette = activeTheme[diagramColorMode];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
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
            const palette = theme[diagramColorMode];
            const isSelected = theme.id === value;

            return (
              <button
                key={theme.id}
                onClick={() => onChange(theme.id)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-2 py-2 rounded-md text-left transition-colors duration-100",
                  isSelected
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted/60 text-foreground"
                )}
              >
                {/* Checkmark placeholder for alignment */}
                <span className="w-3.5 shrink-0 flex items-center justify-center">
                  {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                </span>

                {/* Theme info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium leading-none truncate">
                      {theme.name}
                    </span>
                    {/* Color swatches */}
                    <div className="flex gap-0.5 shrink-0">
                      {[
                        palette.primaryFill,
                        palette.secondaryFill,
                        palette.successFill,
                        palette.errorFill,
                      ].map((color, i) => (
                        <span
                          key={i}
                          className="w-3 h-3 rounded-sm border border-black/10"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground leading-none mt-0.5 block truncate">
                    {theme.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
