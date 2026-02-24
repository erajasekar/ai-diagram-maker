"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { GripVertical, ImageUp, ImageOff, ImagePlus } from "lucide-react";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/ui/toolbar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { IconPickerModal } from "@/components/diagram/icon-picker";
import { cn } from "@/lib/utils";
import type { NodeEditToolbarProps } from "./types";
import { NODE_EDIT_TOOLBAR } from "./node-toolbar-constants";

export function NodeEditToolbar({
    selectedNodeId,
    hasIcon,
    isPickerOpen,
    currentIconUrl,
    d2Code,
    onOpenPicker,
    onClosePicker,
    onSelectIcon,
    onDeleteIcon,
}: NodeEditToolbarProps) {
    // null = use default bottom-center CSS; {x,y} = user has dragged to a custom position
    const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

    // Reset to default position whenever a different node is selected
    useEffect(() => {
        setDragPos(null);
    }, [selectedNodeId]);

    // Drag state stored in refs (not state) to avoid re-renders during drag
    const isDragging = useRef(false);
    const dragStartPointer = useRef({ x: 0, y: 0 });
    const dragStartPos = useRef({ x: 0, y: 0 });
    const toolbarRef = useRef<HTMLDivElement>(null);

    const handleDragPointerDown = useCallback(
        (e: React.PointerEvent<HTMLDivElement>) => {
            e.preventDefault();
            isDragging.current = true;

            // Capture pointer so we keep receiving events even if mouse leaves the element
            e.currentTarget.setPointerCapture(e.pointerId);

            dragStartPointer.current = { x: e.clientX, y: e.clientY };

            // If we haven't dragged before, calculate current position from the DOM
            if (!dragPos && toolbarRef.current) {
                const rect = toolbarRef.current.getBoundingClientRect();
                const parentRect = toolbarRef.current.offsetParent?.getBoundingClientRect();
                dragStartPos.current = {
                    x: rect.left - (parentRect?.left ?? 0),
                    y: rect.top - (parentRect?.top ?? 0),
                };
            } else {
                dragStartPos.current = dragPos ?? { x: 0, y: 0 };
            }
        },
        [dragPos]
    );

    const handleDragPointerMove = useCallback(
        (e: React.PointerEvent<HTMLDivElement>) => {
            if (!isDragging.current) return;
            const dx = e.clientX - dragStartPointer.current.x;
            const dy = e.clientY - dragStartPointer.current.y;
            setDragPos({
                x: dragStartPos.current.x + dx,
                y: dragStartPos.current.y + dy,
            });
        },
        []
    );

    const handleDragPointerUp = useCallback(() => {
        isDragging.current = false;
    }, []);

    // Build dynamic positioning style
    const positionStyle: React.CSSProperties = dragPos
        ? { position: "absolute", left: dragPos.x, top: dragPos.y }
        : {
            position: "absolute",
            bottom: NODE_EDIT_TOOLBAR.BOTTOM_POSITION,
            left: "50%",
            transform: "translateX(-50%)",
        };

    return (
        <TooltipProvider delayDuration={NODE_EDIT_TOOLBAR.TOOLTIP_DELAY}>
            <div
                ref={toolbarRef}
                style={{ ...positionStyle, zIndex: NODE_EDIT_TOOLBAR.Z_INDEX }}
                className="pointer-events-auto"
            >
                <Toolbar
                    aria-label="Node actions"
                    className={cn(
                        "h-10 px-1.5 rounded-xl",
                        "bg-background/95 backdrop-blur-sm",
                        "border border-border shadow-lg",
                        "select-none"
                    )}
                >
                    {/* ── Drag handle ── */}
                    <div
                        className="flex items-center px-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors touch-none"
                        onPointerDown={handleDragPointerDown}
                        onPointerMove={handleDragPointerMove}
                        onPointerUp={handleDragPointerUp}
                        aria-label="Drag to reposition"
                    >
                        <GripVertical className="size-4" />
                    </div>

                    {/* ── Node label chip ── */}
                    <span
                        className="mx-1.5 truncate text-xs text-muted-foreground font-mono"
                        style={{ maxWidth: NODE_EDIT_TOOLBAR.NODE_LABEL_MAX_WIDTH }}
                    >
                        {selectedNodeId}
                    </span>

                    <ToolbarSeparator />

                    {hasIcon ? (
                        <>
                            {/* ── Change icon (opens picker popover) ── */}
                            <Popover
                                open={isPickerOpen}
                                onOpenChange={(open) => {
                                    if (open) {
                                        onOpenPicker(selectedNodeId, currentIconUrl);
                                    } else {
                                        onClosePicker();
                                    }
                                }}
                            >
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <PopoverTrigger asChild>
                                            <ToolbarButton aria-label={NODE_EDIT_TOOLBAR.LABELS.CHANGE_ICON}>
                                                <ImageUp />
                                            </ToolbarButton>
                                        </PopoverTrigger>
                                    </TooltipTrigger>
                                    <TooltipContent side={NODE_EDIT_TOOLBAR.POPOVER_SIDE}>
                                        {NODE_EDIT_TOOLBAR.LABELS.CHANGE_ICON}
                                    </TooltipContent>
                                </Tooltip>

                                <PopoverContent
                                    className={NODE_EDIT_TOOLBAR.POPOVER_CLASS}
                                    style={{
                                        width: NODE_EDIT_TOOLBAR.PICKER_WIDTH,
                                        height: NODE_EDIT_TOOLBAR.PICKER_HEIGHT,
                                    }}
                                    side={NODE_EDIT_TOOLBAR.POPOVER_SIDE}
                                    align={NODE_EDIT_TOOLBAR.POPOVER_ALIGN}
                                    sideOffset={NODE_EDIT_TOOLBAR.POPOVER_SIDE_OFFSET}
                                >
                                    <IconPickerModal
                                        onClose={onClosePicker}
                                        onSelectIcon={onSelectIcon}
                                        currentIconUrl={currentIconUrl}
                                        nodeId={selectedNodeId}
                                        d2Code={d2Code}
                                    />
                                </PopoverContent>
                            </Popover>

                            {/* ── Delete icon ── */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <ToolbarButton
                                        aria-label={NODE_EDIT_TOOLBAR.LABELS.REMOVE_ICON}
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={onDeleteIcon}
                                    >
                                        <ImageOff />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side={NODE_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    {NODE_EDIT_TOOLBAR.LABELS.REMOVE_ICON}
                                </TooltipContent>
                            </Tooltip>
                        </>
                    ) : (
                        /* ── Add icon (opens picker popover) ── */
                        <Popover
                            open={isPickerOpen}
                            onOpenChange={(open) => {
                                if (open) {
                                    onOpenPicker(selectedNodeId, null);
                                } else {
                                    onClosePicker();
                                }
                            }}
                        >
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <PopoverTrigger asChild>
                                        <ToolbarButton aria-label={NODE_EDIT_TOOLBAR.LABELS.ADD_ICON}>
                                            <ImagePlus />
                                        </ToolbarButton>
                                    </PopoverTrigger>
                                </TooltipTrigger>
                                <TooltipContent side={NODE_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    {NODE_EDIT_TOOLBAR.LABELS.ADD_ICON}
                                </TooltipContent>
                            </Tooltip>

                            <PopoverContent
                                className={NODE_EDIT_TOOLBAR.POPOVER_CLASS}
                                style={{
                                    width: NODE_EDIT_TOOLBAR.PICKER_WIDTH,
                                    height: NODE_EDIT_TOOLBAR.PICKER_HEIGHT,
                                }}
                                side={NODE_EDIT_TOOLBAR.POPOVER_SIDE}
                                align={NODE_EDIT_TOOLBAR.POPOVER_ALIGN}
                                sideOffset={NODE_EDIT_TOOLBAR.POPOVER_SIDE_OFFSET}
                            >
                                <IconPickerModal
                                    onClose={onClosePicker}
                                    onSelectIcon={onSelectIcon}
                                    currentIconUrl={null}
                                    nodeId={selectedNodeId}
                                    d2Code={d2Code}
                                />
                            </PopoverContent>
                        </Popover>
                    )}
                </Toolbar>
            </div>
        </TooltipProvider>
    );
}
