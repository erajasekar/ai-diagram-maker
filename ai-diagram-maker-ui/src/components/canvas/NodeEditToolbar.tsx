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

interface NodeEditToolbarProps {
    /** The currently selected node ID */
    selectedNodeId: string;
    /** Whether the node already has an icon assigned */
    hasIcon: boolean;
    /** Whether the icon picker popover is open */
    isPickerOpen: boolean;
    /** Current icon URL on the node (null if none) */
    currentIconUrl: string | null;
    /** The full D2 code string (used by IconPickerModal for context) */
    d2Code: string;
    /** Open the picker for a given node — pass currentIconUrl or null for "add" */
    onOpenPicker: (nodeId: string, currentIconUrl: string | null) => void;
    /** Close the picker */
    onClosePicker: () => void;
    /** Called when the user selects an icon in the picker */
    onSelectIcon: (iconUrl: string) => void;
    /** Called when the user clicks Delete icon */
    onDeleteIcon: () => void;
}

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
            bottom: "1rem",
            left: "50%",
            transform: "translateX(-50%)",
        };

    return (
        <TooltipProvider delayDuration={400}>
            <div
                ref={toolbarRef}
                style={{ ...positionStyle, zIndex: 40 }}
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
                    <span className="mx-1.5 max-w-[120px] truncate text-xs text-muted-foreground font-mono">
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
                                            <ToolbarButton aria-label="Change icon">
                                                <ImageUp />
                                            </ToolbarButton>
                                        </PopoverTrigger>
                                    </TooltipTrigger>
                                    <TooltipContent side="top">Change icon</TooltipContent>
                                </Tooltip>

                                <PopoverContent
                                    className="w-[400px] h-[450px] p-0"
                                    side="top"
                                    align="center"
                                    sideOffset={8}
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
                                        aria-label="Remove icon"
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={onDeleteIcon}
                                    >
                                        <ImageOff />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side="top">Remove icon</TooltipContent>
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
                                        <ToolbarButton aria-label="Add icon">
                                            <ImagePlus />
                                        </ToolbarButton>
                                    </PopoverTrigger>
                                </TooltipTrigger>
                                <TooltipContent side="top">Add icon</TooltipContent>
                            </Tooltip>

                            <PopoverContent
                                className="w-[400px] h-[450px] p-0"
                                side="top"
                                align="center"
                                sideOffset={8}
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
