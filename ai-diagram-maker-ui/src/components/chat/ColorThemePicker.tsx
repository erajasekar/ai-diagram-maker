"use client";

import { Check, Palette, Sun, Moon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ALL_THEMES } from "@/config/color-themes";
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
        <TooltipProvider delayDuration={300}>
          <div className="space-y-0.5">
            {ALL_THEMES.map((theme) => {
              const isSelected = theme.id === value;
              const palette = theme[diagramColorMode];

              return (
                <Tooltip key={theme.id}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => onChange(theme.id)}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-left transition-colors duration-100",
                        isSelected
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-muted/60 text-foreground"
                      )}
                    >
                      <span className="w-3.5 shrink-0 flex items-center justify-center">
                        {isSelected && <Check className="w-3.5 h-3.5 text-primary" />}
                      </span>
                      <span className="text-xs font-medium leading-none truncate">
                        {theme.name}
                      </span>
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="p-0 border-0 shadow-lg" style={{ background: "transparent" }}>
                    <div
                      className="rounded-md p-2.5 w-44"
                      style={{
                        backgroundColor: palette.canvasBg,
                        border: `1px solid ${palette.borderSubtle}`,
                      }}
                    >
                      <p
                        className="text-[10px] font-semibold mb-2 leading-none"
                        style={{ color: palette.textPrimary }}
                      >
                        {theme.name}
                      </p>
                      <div className="flex gap-2">
                        {[
                          { label: "Primary", fill: palette.primaryFill, stroke: palette.primaryStroke },
                          { label: "Success", fill: palette.successFill, stroke: palette.successStroke },
                          { label: "Error",   fill: palette.errorFill,   stroke: palette.errorStroke   },
                        ].map(({ label, fill, stroke }) => (
                          <div key={label} className="flex flex-col items-center gap-1 flex-1">
                            <div
                              className="w-full h-6 rounded"
                              style={{
                                backgroundColor: fill,
                                border: `2px solid ${stroke}`,
                              }}
                            />
                            <span
                              className="text-[9px] leading-none"
                              style={{ color: palette.textPrimary }}
                            >
                              {label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </TooltipProvider>
      </PopoverContent>
    </Popover>
  );
}
