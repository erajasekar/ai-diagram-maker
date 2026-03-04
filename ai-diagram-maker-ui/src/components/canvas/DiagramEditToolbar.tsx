"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { GripVertical, ImageUp, ImageOff, ImagePlus, Contrast, Activity, Trash2, FolderInput, FolderOutput, FolderMinus } from "lucide-react";
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/ui/toolbar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { IconPickerModal } from "@/components/diagram/icon-picker";
import { BottomPropertiesPanel } from "@/components/properties-panel";
import { cn } from "@/lib/utils";
import type { DiagramEditToolbarProps } from "./types";
import { DIAGRAM_EDIT_TOOLBAR } from "./diagramedit-toolbar-constants";

export function DiagramEditToolbar({
    selectedNodeId,
    hasIcon,
    isPickerOpen,
    currentIconUrl,
    d2Code,
    onOpenPicker,
    onClosePicker,
    onSelectIcon,
    onDeleteIcon,
    showIconActions = true,
    selectedDiagramId = null,
    isTextSelection = false,
    onCodeUpdate,
    showShadowButton = false,
    shadowEnabled = false,
    onShadowToggle,
    showAnimateButton = false,
    animateEnabled = false,
    onAnimateToggle,
    showDeleteButton = false,
    onDeleteNode,
    onDeleteConnection,
    showMoveToContainerButton = false,
    containerOptions = [],
    onMoveToContainer,
    showRemoveFromContainerButton = false,
    onRemoveFromContainer,
    showDeleteContainerButton = false,
    onDeleteContainer,
}: DiagramEditToolbarProps) {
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
            bottom: DIAGRAM_EDIT_TOOLBAR.BOTTOM_POSITION,
            left: "50%",
            transform: "translateX(-50%)",
        };

    return (
        <TooltipProvider delayDuration={DIAGRAM_EDIT_TOOLBAR.TOOLTIP_DELAY}>
            <div
                ref={toolbarRef}
                style={{ ...positionStyle, zIndex: DIAGRAM_EDIT_TOOLBAR.Z_INDEX }}
                className="pointer-events-auto"
            >
                <Toolbar
                    aria-label="Node actions"
                    className={cn(
                        "min-h-10 h-auto py-1 px-1.5 rounded-xl",
                        "bg-background/95 backdrop-blur-sm",
                        "border border-border shadow-lg",
                        "select-none"
                    )}
                >
                    <div
                        className="flex items-center px-0.5 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors touch-none"
                        onPointerDown={handleDragPointerDown}
                        onPointerMove={handleDragPointerMove}
                        onPointerUp={handleDragPointerUp}
                        aria-label="Drag to reposition"
                    >
                        <GripVertical className="size-4" />
                    </div>

                    {showIconActions && (hasIcon ? (
                        <>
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
                                            <ToolbarButton aria-label={DIAGRAM_EDIT_TOOLBAR.LABELS.CHANGE_ICON}>
                                                <ImageUp />
                                            </ToolbarButton>
                                        </PopoverTrigger>
                                    </TooltipTrigger>
                                    <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                        {DIAGRAM_EDIT_TOOLBAR.LABELS.CHANGE_ICON}
                                    </TooltipContent>
                                </Tooltip>

                                <PopoverContent
                                    className={DIAGRAM_EDIT_TOOLBAR.POPOVER_CLASS}
                                    style={{
                                        width: DIAGRAM_EDIT_TOOLBAR.PICKER_WIDTH,
                                        height: DIAGRAM_EDIT_TOOLBAR.PICKER_HEIGHT,
                                    }}
                                    side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}
                                    align={DIAGRAM_EDIT_TOOLBAR.POPOVER_ALIGN}
                                    sideOffset={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE_OFFSET}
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

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <ToolbarButton
                                        aria-label={DIAGRAM_EDIT_TOOLBAR.LABELS.REMOVE_ICON}
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={onDeleteIcon}
                                    >
                                        <ImageOff />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    {DIAGRAM_EDIT_TOOLBAR.LABELS.REMOVE_ICON}
                                </TooltipContent>
                            </Tooltip>
                        </>
                    ) : (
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
                                        <ToolbarButton aria-label={DIAGRAM_EDIT_TOOLBAR.LABELS.ADD_ICON}>
                                            <ImagePlus />
                                        </ToolbarButton>
                                    </PopoverTrigger>
                                </TooltipTrigger>
                                <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    {DIAGRAM_EDIT_TOOLBAR.LABELS.ADD_ICON}
                                </TooltipContent>
                            </Tooltip>

                            <PopoverContent
                                className={DIAGRAM_EDIT_TOOLBAR.POPOVER_CLASS}
                                style={{
                                    width: DIAGRAM_EDIT_TOOLBAR.PICKER_WIDTH,
                                    height: DIAGRAM_EDIT_TOOLBAR.PICKER_HEIGHT,
                                }}
                                side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}
                                align={DIAGRAM_EDIT_TOOLBAR.POPOVER_ALIGN}
                                sideOffset={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE_OFFSET}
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
                    ))}

                    {showShadowButton && onShadowToggle && (
                        <>
                            {showIconActions && <ToolbarSeparator className="mx-1 h-6" />}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <ToolbarButton
                                        aria-label="Shadow node shapes"
                                        onClick={onShadowToggle}
                                        className={cn(shadowEnabled && "bg-accent text-accent-foreground")}
                                    >
                                        <Contrast className="size-4" />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    Shadow node shapes
                                </TooltipContent>
                            </Tooltip>
                        </>
                    )}

                    {showAnimateButton && onAnimateToggle && (
                        <>
                            {(showIconActions || showShadowButton) && <ToolbarSeparator className="mx-1 h-6" />}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <ToolbarButton
                                        aria-label="Animate connections"
                                        onClick={onAnimateToggle}
                                        className={cn(animateEnabled && "bg-accent text-accent-foreground")}
                                    >
                                        <Activity className="size-4" />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    Animate connections
                                </TooltipContent>
                            </Tooltip>
                        </>
                    )}

                    {/* Delete node or connection */}
                    {showDeleteButton && (onDeleteNode || onDeleteConnection) && (
                        <>
                            {(showIconActions || showShadowButton || showAnimateButton) && <ToolbarSeparator className="mx-1 h-6" />}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <ToolbarButton
                                        aria-label={onDeleteNode ? DIAGRAM_EDIT_TOOLBAR.LABELS.DELETE_NODE : DIAGRAM_EDIT_TOOLBAR.LABELS.DELETE_CONNECTION}
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={onDeleteNode ?? onDeleteConnection}
                                    >
                                        <Trash2 className="size-4" />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    {onDeleteNode ? DIAGRAM_EDIT_TOOLBAR.LABELS.DELETE_NODE : DIAGRAM_EDIT_TOOLBAR.LABELS.DELETE_CONNECTION}
                                </TooltipContent>
                            </Tooltip>
                        </>
                    )}

                    {/* Move to container */}
                    {showMoveToContainerButton && onMoveToContainer && (
                        <>
                            {(showIconActions || showShadowButton || showAnimateButton || showDeleteButton) && <ToolbarSeparator className="mx-1 h-6" />}
                            <Popover>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <PopoverTrigger asChild>
                                            <ToolbarButton aria-label={DIAGRAM_EDIT_TOOLBAR.LABELS.MOVE_TO_CONTAINER}>
                                                <FolderInput className="size-4" />
                                            </ToolbarButton>
                                        </PopoverTrigger>
                                    </TooltipTrigger>
                                    <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                        {DIAGRAM_EDIT_TOOLBAR.LABELS.MOVE_TO_CONTAINER}
                                    </TooltipContent>
                                </Tooltip>
                                <PopoverContent align="center" side="top" className="w-56 max-h-64 overflow-auto p-2">
                                    <p className="font-semibold text-center text-sm mb-2">{DIAGRAM_EDIT_TOOLBAR.LABELS.CONTAINER_POPOVER_TITLE}</p>
                                    {containerOptions.length === 0 ? (
                                        <p className="text-center text-muted-foreground text-sm mb-3">{DIAGRAM_EDIT_TOOLBAR.LABELS.NO_CONTAINER}</p>
                                    ) : (
                                        <div className="space-y-0.5 mb-2">
                                            {containerOptions.map((opt) => (
                                                <button
                                                    key={opt.id}
                                                    type="button"
                                                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm text-left hover:bg-muted"
                                                    onClick={() => onMoveToContainer(opt.id)}
                                                >
                                                    <FolderInput className="size-3.5 shrink-0" />
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        className="w-full flex items-center justify-center gap-2 px-2 py-2 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                                        onClick={() => onMoveToContainer(null)}
                                    >
                                        {DIAGRAM_EDIT_TOOLBAR.LABELS.CREATE_NEW}
                                    </button>
                                </PopoverContent>
                            </Popover>
                        </>
                    )}

                    {/* Remove from container (when node is inside a container) */}
                    {showRemoveFromContainerButton && onRemoveFromContainer && (
                        <>
                            {(showIconActions || showShadowButton || showAnimateButton || showDeleteButton || showMoveToContainerButton) && <ToolbarSeparator className="mx-1 h-6" />}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <ToolbarButton
                                        aria-label={DIAGRAM_EDIT_TOOLBAR.LABELS.REMOVE_FROM_CONTAINER}
                                        onClick={onRemoveFromContainer}
                                    >
                                        <FolderOutput className="size-4" />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    {DIAGRAM_EDIT_TOOLBAR.LABELS.REMOVE_FROM_CONTAINER}
                                </TooltipContent>
                            </Tooltip>
                        </>
                    )}

                    {/* Delete container (when selected node is a container with children) */}
                    {showDeleteContainerButton && onDeleteContainer && (
                        <>
                            {(showIconActions || showShadowButton || showAnimateButton || showDeleteButton || showMoveToContainerButton || showRemoveFromContainerButton) && <ToolbarSeparator className="mx-1 h-6" />}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <ToolbarButton
                                        aria-label={DIAGRAM_EDIT_TOOLBAR.LABELS.DELETE_CONTAINER}
                                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={onDeleteContainer}
                                    >
                                        <FolderMinus className="size-4" />
                                    </ToolbarButton>
                                </TooltipTrigger>
                                <TooltipContent side={DIAGRAM_EDIT_TOOLBAR.POPOVER_SIDE}>
                                    {DIAGRAM_EDIT_TOOLBAR.LABELS.DELETE_CONTAINER}
                                </TooltipContent>
                            </Tooltip>
                        </>
                    )}

                    {selectedDiagramId && onCodeUpdate && (
                        <>
                            <ToolbarSeparator className="mx-1 h-6" />
                            <BottomPropertiesPanel
                                d2Code={d2Code}
                                selectedDiagramId={selectedDiagramId}
                                isTextSelection={isTextSelection}
                                onCodeUpdate={onCodeUpdate}
                                embedded
                            />
                        </>
                    )}
                </Toolbar>
            </div>
        </TooltipProvider>
    );
}
