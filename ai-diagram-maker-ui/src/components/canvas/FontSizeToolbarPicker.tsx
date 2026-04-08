"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ALargeSmall } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ToolbarButton } from "@/components/ui/toolbar";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { extractFontSizeSettings, detectArrowTypesInCode } from "@/lib/d2-font-size-utils";

interface FontSizePreset {
    readonly label: string;
    readonly value: string;
}

const SHAPE_FONT_SIZE_PRESETS: readonly FontSizePreset[] = [
    { label: "S", value: "16" },
    { label: "M", value: "20" },
    { label: "L", value: "24" },
    { label: "XL", value: "28" },
];

const CONNECTION_FONT_SIZE_PRESETS: readonly FontSizePreset[] = [
    { label: "S", value: "14" },
    { label: "M", value: "18" },
    { label: "L", value: "22" },
    { label: "XL", value: "26" },
];

const DEFAULT_NODE_FONT_SIZE = "16";
const DEFAULT_CONNECTION_FONT_SIZE = "14";

interface FontSizeToolbarPickerProps {
    currentD2Code: string;
    onFontSizeChange: (nodeFontSize: string | null, connectionFontSize: string | null) => void;
    /** DOM id for onboarding coach marks (scoped per responsive toolbar instance). */
    fontSizeTriggerId?: string;
}

function PresetRow({
    presets,
    currentValue,
    customValue,
    onPresetSelect,
    onCustomChange,
    onCustomCommit,
}: {
    presets: readonly FontSizePreset[];
    currentValue: string;
    customValue: string;
    onPresetSelect: (value: string) => void;
    onCustomChange: (value: string) => void;
    onCustomCommit: () => void;
}) {
    const isPresetActive = presets.some((p) => p.value === currentValue);

    return (
        <div className="flex items-center gap-1">
            {presets.map((preset) => {
                const isActive = currentValue === preset.value;
                return (
                    <button
                        key={preset.label}
                        onClick={() => onPresetSelect(preset.value)}
                        className={cn(
                            "inline-flex items-center justify-center h-7 min-w-7 px-1.5 rounded-md text-xs font-medium transition-colors duration-100",
                            isActive
                                ? "bg-accent text-accent-foreground"
                                : "hover:bg-muted/60 text-foreground"
                        )}
                    >
                        {preset.label}
                    </button>
                );
            })}
            <Input
                type="number"
                min={8}
                max={72}
                value={customValue}
                onChange={(e) => onCustomChange(e.target.value)}
                onBlur={onCustomCommit}
                onKeyDown={(e) => {
                    if (e.key === "Enter") onCustomCommit();
                }}
                className={cn(
                    "h-7 w-12 px-1.5 text-xs text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                    !isPresetActive && currentValue
                        ? "border-primary/50 ring-1 ring-primary/20"
                        : ""
                )}
            />
        </div>
    );
}

export function FontSizeToolbarPicker({
    currentD2Code,
    onFontSizeChange,
    fontSizeTriggerId,
}: FontSizeToolbarPickerProps) {
    const [nodeFontSize, setNodeFontSize] = useState(DEFAULT_NODE_FONT_SIZE);
    const [connectionFontSize, setConnectionFontSize] = useState(DEFAULT_CONNECTION_FONT_SIZE);
    const [nodeCustomInput, setNodeCustomInput] = useState(DEFAULT_NODE_FONT_SIZE);
    const [connCustomInput, setConnCustomInput] = useState(DEFAULT_CONNECTION_FONT_SIZE);
    const prevCodeRef = useRef(currentD2Code);

    // Sync state from D2 code when it changes externally
    useEffect(() => {
        if (currentD2Code === prevCodeRef.current) return;
        prevCodeRef.current = currentD2Code;

        const extracted = extractFontSizeSettings(currentD2Code);
        const nodeVal = extracted.nodeFontSize ?? DEFAULT_NODE_FONT_SIZE;
        const connVal = extracted.connectionFontSize ?? DEFAULT_CONNECTION_FONT_SIZE;
        setNodeFontSize(nodeVal);
        setNodeCustomInput(nodeVal);
        setConnectionFontSize(connVal);
        setConnCustomInput(connVal);
    }, [currentD2Code]);

    // Initial extraction on mount
    useEffect(() => {
        const extracted = extractFontSizeSettings(currentD2Code);
        const nodeVal = extracted.nodeFontSize ?? DEFAULT_NODE_FONT_SIZE;
        const connVal = extracted.connectionFontSize ?? DEFAULT_CONNECTION_FONT_SIZE;
        setNodeFontSize(nodeVal);
        setNodeCustomInput(nodeVal);
        setConnectionFontSize(connVal);
        setConnCustomInput(connVal);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const hasAnyConnection = (() => {
        const types = detectArrowTypesInCode(currentD2Code);
        return types.forward || types.backward || types.undirected || types.bidirectional;
    })();

    const applyChange = useCallback(
        (nodeVal: string, connVal: string) => {
            onFontSizeChange(
                nodeVal || null,
                connVal || null
            );
        },
        [onFontSizeChange]
    );

    const handleNodePreset = useCallback(
        (value: string) => {
            setNodeFontSize(value);
            setNodeCustomInput(value);
            applyChange(value, connectionFontSize);
        },
        [applyChange, connectionFontSize]
    );

    const handleConnPreset = useCallback(
        (value: string) => {
            setConnectionFontSize(value);
            setConnCustomInput(value);
            applyChange(nodeFontSize, value);
        },
        [applyChange, nodeFontSize]
    );

    const handleNodeCustomCommit = useCallback(() => {
        const val = nodeCustomInput.trim();
        if (!val || isNaN(Number(val)) || Number(val) < 1) return;
        setNodeFontSize(val);
        applyChange(val, connectionFontSize);
    }, [nodeCustomInput, applyChange, connectionFontSize]);

    const handleConnCustomCommit = useCallback(() => {
        const val = connCustomInput.trim();
        if (!val || isNaN(Number(val)) || Number(val) < 1) return;
        setConnectionFontSize(val);
        applyChange(nodeFontSize, val);
    }, [connCustomInput, applyChange, nodeFontSize]);

    return (
        <Popover>
            <Tooltip>
                <TooltipTrigger asChild>
                    <PopoverTrigger asChild>
                        <ToolbarButton aria-label="Font size" id={fontSizeTriggerId}>
                            <ALargeSmall className="size-4" />
                        </ToolbarButton>
                    </PopoverTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom">Font size</TooltipContent>
            </Tooltip>

            <PopoverContent
                align="center"
                side="bottom"
                sideOffset={6}
                className="w-auto p-3"
            >
                {/* Shape font size */}
                <p className="text-xs text-muted-foreground mb-1.5 px-0.5">
                    Node Font Size
                </p>
                <PresetRow
                    presets={SHAPE_FONT_SIZE_PRESETS}
                    currentValue={nodeFontSize}
                    customValue={nodeCustomInput}
                    onPresetSelect={handleNodePreset}
                    onCustomChange={setNodeCustomInput}
                    onCustomCommit={handleNodeCustomCommit}
                />

                {/* Connection font size */}
                {hasAnyConnection && (
                    <>
                        <Separator className="my-2.5" />
                        <p className="text-xs text-muted-foreground mb-1.5 px-0.5">
                            Connection Font Size
                        </p>
                        <PresetRow
                            presets={CONNECTION_FONT_SIZE_PRESETS}
                            currentValue={connectionFontSize}
                            customValue={connCustomInput}
                            onPresetSelect={handleConnPreset}
                            onCustomChange={setConnCustomInput}
                            onCustomCommit={handleConnCustomCommit}
                        />
                    </>
                )}
            </PopoverContent>
        </Popover>
    );
}
