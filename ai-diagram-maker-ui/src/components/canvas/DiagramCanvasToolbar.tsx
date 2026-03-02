"use client";

import React from "react";
import { Palette, ArrowDown, ArrowRight, ArrowLeft, ArrowUp, Layers, Network, Square, PenLine } from "lucide-react";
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
import {
    type D2LayoutEngine,
    DEFAULT_LAYOUT_ENGINE,
    D2_LAYOUT_LABELS,
    D2_LAYOUT_DESCRIPTIONS,
} from "@/lib/d2-layout-utils";
import {
    type D2LookMode,
    DEFAULT_LOOK_MODE,
    D2_LOOK_LABELS,
    D2_LOOK_DESCRIPTIONS,
} from "@/lib/d2-look-utils";
import { FontSizeToolbarPicker } from "./FontSizeToolbarPicker";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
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

const LAYOUT_ENGINE_OPTIONS: { value: D2LayoutEngine; Icon: React.ElementType }[] = [
    { value: "elk", Icon: Layers },
    { value: "dagre", Icon: Network },
];

const LAYOUT_ENGINE_ICONS: Record<D2LayoutEngine, React.ElementType> = {
    elk: Layers,
    dagre: Network,
};

const LOOK_OPTIONS: { value: D2LookMode; Icon: React.ElementType }[] = [
    { value: "classic", Icon: Square },
    { value: "sketch", Icon: PenLine },
];

const LOOK_ICONS: Record<D2LookMode, React.ElementType> = {
    classic: Square,
    sketch: PenLine,
};

export function DiagramCanvasToolbar({
    colorTheme,
    diagramColorMode = "light",
    onColorThemeApply,
    currentD2Code = "",
    onDirectionChange,
    selectedLayoutEngine = DEFAULT_LAYOUT_ENGINE,
    onLayoutEngineChange,
    selectedLook = DEFAULT_LOOK_MODE,
    onLookChange,
    shadowEnabled = false,
    onShadowChange,
    animateEnabled = false,
    onAnimateChange,
    onFontSizeChange,
}: DiagramCanvasToolbarProps) {
    const showColorThemePicker = !!colorTheme && colorTheme !== "none" && !!onColorThemeApply;
    const currentDirection = parseD2Direction(currentD2Code);
    const CurrentDirectionIcon = DIRECTION_ICONS[currentDirection];
    const CurrentLayoutIcon = LAYOUT_ENGINE_ICONS[selectedLayoutEngine];
    const CurrentLookIcon = LOOK_ICONS[selectedLook];

    const showSeparatorBeforeDirection = showColorThemePicker && !!onDirectionChange;
    const showSeparatorBeforeLayout = (showColorThemePicker || !!onDirectionChange) && !!onLayoutEngineChange;
    const showLookPicker = !!onLookChange || !!onShadowChange || !!onAnimateChange;
    const showSeparatorBeforeLook = (showColorThemePicker || !!onDirectionChange || !!onLayoutEngineChange) && showLookPicker;
    const showSeparatorBeforeFontSize = (showColorThemePicker || !!onDirectionChange || !!onLayoutEngineChange || showLookPicker) && !!onFontSizeChange;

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
                    </>
                )}

                {/* ── Direction picker ── */}
                {onDirectionChange && (
                    <>
                        {showSeparatorBeforeDirection && <ToolbarSeparator />}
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
                    </>
                )}

                {/* ── Layout engine picker ── */}
                {onLayoutEngineChange && (
                    <>
                        {showSeparatorBeforeLayout && <ToolbarSeparator />}
                        <Popover>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <PopoverTrigger asChild>
                                        <ToolbarButton
                                            aria-label={`Layout engine: ${D2_LAYOUT_LABELS[selectedLayoutEngine]}`}
                                        >
                                            <CurrentLayoutIcon className="size-4" />
                                        </ToolbarButton>
                                    </PopoverTrigger>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">
                                    Layout engine: {D2_LAYOUT_LABELS[selectedLayoutEngine]}
                                </TooltipContent>
                            </Tooltip>

                            <PopoverContent
                                align="center"
                                side="bottom"
                                sideOffset={6}
                                className="w-44 p-1.5"
                            >
                                <p className="text-xs text-muted-foreground mb-1.5 px-1">
                                    Layout Engine
                                </p>
                                <TooltipProvider delayDuration={300}>
                                    <div className="flex flex-col gap-0.5">
                                        {LAYOUT_ENGINE_OPTIONS.map(({ value: engine, Icon: EngineIcon }) => {
                                            const isActive = selectedLayoutEngine === engine;
                                            return (
                                                <Tooltip key={engine}>
                                                    <TooltipTrigger asChild>
                                                        <button
                                                            onClick={() => onLayoutEngineChange(engine)}
                                                            aria-label={D2_LAYOUT_LABELS[engine]}
                                                            className={cn(
                                                                "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors duration-100",
                                                                isActive
                                                                    ? "bg-accent text-accent-foreground"
                                                                    : "hover:bg-muted/60 text-foreground"
                                                            )}
                                                        >
                                                            <EngineIcon className={cn("size-3.5 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                                                            <span className="text-xs font-medium">
                                                                {D2_LAYOUT_LABELS[engine]}
                                                            </span>
                                                        </button>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right" className="max-w-48">
                                                        {D2_LAYOUT_DESCRIPTIONS[engine]}
                                                    </TooltipContent>
                                                </Tooltip>
                                            );
                                        })}
                                    </div>
                                </TooltipProvider>
                            </PopoverContent>
                        </Popover>
                    </>
                )}

                {/* ── Look picker (Classic/Sketch) + shadow/animate options ── */}
                {showLookPicker && (
                    <>
                        {showSeparatorBeforeLook && <ToolbarSeparator />}
                        <Popover>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <PopoverTrigger asChild>
                                        <ToolbarButton
                                            aria-label={`Look: ${D2_LOOK_LABELS[selectedLook]}`}
                                        >
                                            <CurrentLookIcon className="size-4" />
                                        </ToolbarButton>
                                    </PopoverTrigger>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">
                                    {`Look: ${D2_LOOK_LABELS[selectedLook]}`}
                                </TooltipContent>
                            </Tooltip>

                            <PopoverContent
                                align="center"
                                side="bottom"
                                sideOffset={6}
                                className="w-48 p-1.5"
                            >
                                <p className="text-xs text-muted-foreground mb-1.5 px-1">
                                    Look
                                </p>
                                {onLookChange && (
                                    <TooltipProvider delayDuration={300}>
                                        <div className="flex flex-col gap-0.5 mb-2">
                                            {LOOK_OPTIONS.map(({ value: look, Icon: LookIcon }) => {
                                                const isActive = selectedLook === look;
                                                return (
                                                    <Tooltip key={look}>
                                                        <TooltipTrigger asChild>
                                                            <button
                                                                onClick={() => onLookChange(look)}
                                                                aria-label={D2_LOOK_LABELS[look]}
                                                                className={cn(
                                                                    "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left transition-colors duration-100",
                                                                    isActive
                                                                        ? "bg-accent text-accent-foreground"
                                                                        : "hover:bg-muted/60 text-foreground"
                                                                )}
                                                            >
                                                                <LookIcon className={cn("size-3.5 shrink-0", isActive ? "text-primary" : "text-muted-foreground")} />
                                                                <span className="text-xs font-medium">
                                                                    {D2_LOOK_LABELS[look]}
                                                                </span>
                                                            </button>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="right" className="max-w-48">
                                                            {D2_LOOK_DESCRIPTIONS[look]}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                );
                                            })}
                                        </div>
                                    </TooltipProvider>
                                )}
                                {(onShadowChange || onAnimateChange) && (
                                    <>
                                        <div className="border-t my-1.5" />
                                        <p className="text-xs text-muted-foreground mb-1 px-1">
                                            Style options
                                        </p>
                                        {onShadowChange && (
                                            <div className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-muted/40">
                                                <Checkbox
                                                    id="look-shadow"
                                                    checked={shadowEnabled}
                                                    onCheckedChange={(checked) => onShadowChange(checked === true)}
                                                />
                                                <Label htmlFor="look-shadow" className="text-xs cursor-pointer flex-1">
                                                    Shadow node shapes
                                                </Label>
                                            </div>
                                        )}
                                        {onAnimateChange && (
                                            <div className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-muted/40">
                                                <Checkbox
                                                    id="look-animate"
                                                    checked={animateEnabled}
                                                    onCheckedChange={(checked) => onAnimateChange(checked === true)}
                                                />
                                                <Label htmlFor="look-animate" className="text-xs cursor-pointer flex-1">
                                                    Animate connections
                                                </Label>
                                            </div>
                                        )}
                                    </>
                                )}
                            </PopoverContent>
                        </Popover>
                    </>
                )}

                {/* ── Font size picker ── */}
                {onFontSizeChange && (
                    <>
                        {showSeparatorBeforeFontSize && <ToolbarSeparator />}
                        <FontSizeToolbarPicker
                            currentD2Code={currentD2Code}
                            onFontSizeChange={onFontSizeChange}
                        />
                    </>
                )}
            </Toolbar>
        </TooltipProvider>
    );
}
