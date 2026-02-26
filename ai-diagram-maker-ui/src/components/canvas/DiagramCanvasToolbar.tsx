"use client";

import React from "react";
import { Palette, ArrowDown, ArrowRight, ArrowLeft, ArrowUp } from "lucide-react";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/ui/toolbar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { ColorThemePicker } from "@/components/chat/ColorThemePicker";
import { cn } from "@/lib/utils";
import {
    type D2Direction,
    D2_DIRECTION_LABELS,
    parseD2Direction,
} from "@/lib/d2-direction-utils";
import type { DiagramCanvasToolbarProps } from "./types";

const TOOLTIP_DELAY = 400;

const DIRECTION_OPTIONS: { value: D2Direction; Icon: React.ElementType }[] = [
    { value: "down", Icon: ArrowDown },
    { value: "right", Icon: ArrowRight },
    { value: "left", Icon: ArrowLeft },
    { value: "up", Icon: ArrowUp },
];

const DIRECTION_ICONS: Record<D2Direction, React.ElementType> = {
    down: ArrowDown,
    right: ArrowRight,
    left: ArrowLeft,
    up: ArrowUp,
};

export function DiagramCanvasToolbar({
    colorTheme,
    diagramColorMode = "light",
    onColorThemeApply,
    currentD2Code = "",
    onDirectionChange,
}: DiagramCanvasToolbarProps) {
    const showColorThemePicker = !!colorTheme && colorTheme !== "none" && !!onColorThemeApply;
    const currentDirection = parseD2Direction(currentD2Code);
    const CurrentDirectionIcon = DIRECTION_ICONS[currentDirection];

    return (
        <TooltipProvider delayDuration={TOOLTIP_DELAY}>
            <Toolbar
                aria-label="Diagram tools"
                className={cn(
                    "h-8 px-1 rounded-lg",
                    "bg-background/95 backdrop-blur-sm",
                    "border border-border shadow-sm",
                    "select-none"
                )}
            >
                {/* ── Color theme picker ── */}
                {showColorThemePicker && (
                    <>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div>
                                    <ColorThemePicker
                                        value={colorTheme!}
                                        onChange={(themeId) => onColorThemeApply!(themeId, diagramColorMode)}
                                        diagramColorMode={diagramColorMode}
                                        onDiagramColorModeChange={(mode) => onColorThemeApply!(colorTheme!, mode)}
                                    />
                                </div>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">Color theme</TooltipContent>
                        </Tooltip>

                        {onDirectionChange && <ToolbarSeparator />}
                    </>
                )}

                {/* ── Direction picker ── */}
                {onDirectionChange && (
                    <Popover>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <PopoverTrigger asChild>
                                    <ToolbarButton
                                        aria-label={`Layout direction: ${D2_DIRECTION_LABELS[currentDirection]}`}
                                    >
                                        <CurrentDirectionIcon className="size-4" />
                                    </ToolbarButton>
                                </PopoverTrigger>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                Layout direction: {D2_DIRECTION_LABELS[currentDirection]}
                            </TooltipContent>
                        </Tooltip>

                        <PopoverContent
                            align="center"
                            side="bottom"
                            sideOffset={6}
                            className="w-auto p-1.5"
                        >
                            <p className="text-xs text-muted-foreground mb-1.5 px-1">
                                Layout Direction
                            </p>
                            {/* Icon-only row — tooltip on each option shows the description */}
                            <TooltipProvider delayDuration={300}>
                                <div className="flex items-center gap-0.5">
                                    {DIRECTION_OPTIONS.map(({ value, Icon }) => {
                                        const isActive = currentDirection === value;
                                        return (
                                            <Tooltip key={value}>
                                                <TooltipTrigger asChild>
                                                    <button
                                                        onClick={() => onDirectionChange(value)}
                                                        aria-label={D2_DIRECTION_LABELS[value]}
                                                        className={cn(
                                                            "inline-flex items-center justify-center size-8 rounded-md transition-colors duration-100",
                                                            isActive
                                                                ? "bg-accent text-accent-foreground"
                                                                : "hover:bg-muted/60 text-foreground"
                                                        )}
                                                    >
                                                        <Icon className="size-4" />
                                                    </button>
                                                </TooltipTrigger>
                                                <TooltipContent side="bottom">
                                                    {D2_DIRECTION_LABELS[value]}
                                                </TooltipContent>
                                            </Tooltip>
                                        );
                                    })}
                                </div>
                            </TooltipProvider>
                        </PopoverContent>
                    </Popover>
                )}
            </Toolbar>
        </TooltipProvider>
    );
}
