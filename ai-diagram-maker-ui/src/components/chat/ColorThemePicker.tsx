"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ALL_THEMES, type ColorThemePalette } from "@/config/color-themes";
import { cn } from "@/lib/utils";

interface ColorThemePickerProps {
  value: string;
  onChange: (id: string) => void;
  colorMode: 'light' | 'dark';
}

function ThemeDots({ palette }: { palette: ColorThemePalette }) {
  const swatches = [
    palette.primaryFill,
    palette.secondaryFill,
    palette.successFill,
    palette.warningFill,
    palette.errorFill,
  ];

  return (
    <div className="flex items-center gap-0.5">
      {swatches.map((color, i) => (
        <span
          key={i}
          className="inline-block h-3 w-3 rounded-full border border-black/10 dark:border-white/10 flex-shrink-0"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

export function ColorThemePicker({ value, onChange, colorMode }: ColorThemePickerProps) {
  const selectedTheme = ALL_THEMES.find(t => t.id === value) ?? ALL_THEMES[0];

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        className={cn(
          "h-8 gap-1.5 rounded-full border-0 bg-transparent px-2 text-xs font-medium",
          "hover:bg-muted/80 focus:ring-0 focus:ring-offset-0 transition-all duration-200",
          "hover:scale-105 [&>svg]:h-3 [&>svg]:w-3"
        )}
        title="Choose color theme"
      >
        <ThemeDots palette={selectedTheme[colorMode]} />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" className="min-w-[220px]">
        {ALL_THEMES.map((theme) => (
          <SelectItem key={theme.id} value={theme.id}>
            <div className="flex items-center gap-2 py-0.5">
              <ThemeDots palette={theme[colorMode]} />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium leading-none">{theme.name}</span>
                <span className="text-xs text-muted-foreground mt-0.5 truncate">{theme.description}</span>
              </div>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
