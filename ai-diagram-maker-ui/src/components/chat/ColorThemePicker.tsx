"use client";

import { Palette } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { ALL_THEMES } from "@/config/color-themes";
import { cn } from "@/lib/utils";

interface ColorThemePickerProps {
  value: string;
  onChange: (id: string) => void;
  colorMode: 'light' | 'dark';
}

export function ColorThemePicker({ value, onChange, colorMode }: ColorThemePickerProps) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        className={cn(
          "h-8 w-8 p-0 rounded-full border-0 bg-transparent",
          "hover:bg-muted/80 focus:ring-0 focus:ring-offset-0 transition-all duration-200",
          "hover:scale-105 [&>svg.lucide-chevron-down]:hidden"
        )}
        title="Choose color theme"
      >
        <Palette className="w-4 h-4" />
      </SelectTrigger>
      <SelectContent align="start" className="min-w-[220px]">
        {ALL_THEMES.map((theme) => (
          <SelectItem key={theme.id} value={theme.id}>
            <div className="flex flex-col min-w-0 py-0.5">
              <span className="text-sm font-medium leading-none">{theme.name}</span>
              <span className="text-xs text-muted-foreground mt-0.5">{theme.description}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
