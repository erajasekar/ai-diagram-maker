"use client";

import React, { useState, useLayoutEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Plus } from "lucide-react";
import { findMatchingShapeElements, findShapeFromIcon, clearDropTargetHighlight, applyDropTargetHighlight } from "@/lib/svg-element-selection";
import { getNodeIdFromSvgElement } from "@/lib/d2-parser/svg-node-mapper";
import { isEdgePattern } from "@/lib/d2-parser/parser/arrow-detection-utils";
import { extractIdsFromClasses } from "@/lib/svg-element-selection";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";

const PLUS_SIZE = 28;
const GAP_BELOW_NODE = 4;

/** Vertical placement: use the main shape's bottom so the + sits just below the visible node box. */
function getShapeBottomRect(el: Element): DOMRect {
  const tag = el.tagName?.toLowerCase();
  if (tag === 'g') {
    const shape = el.querySelector('rect, path, polygon, ellipse, circle') as SVGElement | null;
    if (shape) return shape.getBoundingClientRect();
  }
  return el.getBoundingClientRect();
}

export interface NodePlusHandleProps {
  /** Ref to the SVG wrapper div that contains the rendered diagram */
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
  /** Currently selected node ID (must be a node, not an edge) */
  selectedNodeId: string | null;
  /** Called when user clicks the + (create new child node with connection) */
  onAddChild: () => void;
  /** Called when user drags + and drops on another node (sourceNodeId, targetNodeId) */
  onConnectToNode: (sourceNodeId: string, targetNodeId: string) => void;
  /** Compiled SVG string — used to re-run layout when selection/SVG changes */
  compiledSvg?: string;
  /** Optional: trigger to force reposition (e.g. after zoom) */
  positionTrigger?: number;
  /** Current zoom scale applied to wrapper; position is converted to wrapper-local so + stays under node */
  zoomScale?: number;
}

/**
 * Renders a blue circular "+" handle below the selected node.
 * - Click: creates a new child node with connection.
 * - Drag and drop on another node: creates a connection from selected node to that node.
 */
export function NodePlusHandle({
  svgWrapperRef,
  selectedNodeId,
  onAddChild,
  onConnectToNode,
  compiledSvg,
  positionTrigger = 0,
  zoomScale = 1,
}: NodePlusHandleProps) {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  /** Ref: node ID we currently highlight as drop target (so we only clear/apply when it changes) */
  const dropTargetRef = useRef<string | null>(null);
  /** Viewport coords for drag preview line: from node bottom-center to pointer */
  const [dragLine, setDragLine] = useState<{ startX: number; startY: number; endX: number; endY: number } | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; sourceNodeId: string } | null>(null);

  const updatePosition = useCallback(() => {
    const wrapper = svgWrapperRef.current;
    if (!wrapper || !selectedNodeId || isEdgePattern(selectedNodeId)) {
      setPosition(null);
      return;
    }

    let shapeEls = findMatchingShapeElements(wrapper, selectedNodeId);
    if (shapeEls.length === 0) {
      const fallback = findShapeFromIcon(wrapper, selectedNodeId, getNodeIdFromSvgElement);
      if (fallback) shapeEls = [fallback];
    }
    if (shapeEls.length === 0) {
      setPosition(null);
      return;
    }

    // Use the largest matching element so we center under the main node box, not an icon or label fragment.
    const el = shapeEls.reduce((best, cur) => {
      const curRect = cur.getBoundingClientRect();
      const bestRect = best.getBoundingClientRect();
      return curRect.width * curRect.height >= bestRect.width * bestRect.height ? cur : best;
    });
    const groupRect = el.getBoundingClientRect();
    const shapeRect = getShapeBottomRect(el);
    const wrapperRect = wrapper.getBoundingClientRect();

    // Center the + under the whole node (group center X), place just below the visible shape (shape bottom Y).
    const scale = Math.max(0.01, zoomScale);
    const centerX = groupRect.left + groupRect.width / 2;
    const left = (centerX - wrapperRect.left - PLUS_SIZE / 2) / scale;
    const top = (shapeRect.bottom - wrapperRect.top + GAP_BELOW_NODE) / scale;

    setPosition({ left, top });
  }, [svgWrapperRef, selectedNodeId, compiledSvg, positionTrigger, zoomScale]);

  useLayoutEffect(() => {
    updatePosition();
    const wrapper = svgWrapperRef.current;
    if (!wrapper) return;
    const ro = new ResizeObserver(updatePosition);
    ro.observe(wrapper);
    return () => ro.disconnect();
  }, [updatePosition, svgWrapperRef]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const nodeId = selectedNodeId?.split("::")[0]?.trim();
      if (!nodeId) return;
      const wrapper = svgWrapperRef.current;
      if (!wrapper) return;
      let shapeEls = findMatchingShapeElements(wrapper, selectedNodeId ?? "");
      if (shapeEls.length === 0) {
        const fallback = findShapeFromIcon(wrapper, selectedNodeId ?? "", getNodeIdFromSvgElement);
        if (fallback) shapeEls = [fallback];
      }
      const el = shapeEls.length > 0
        ? shapeEls.reduce((best, cur) => {
            const curR = cur.getBoundingClientRect();
            const bestR = best.getBoundingClientRect();
            return curR.width * curR.height >= bestR.width * bestR.height ? cur : best;
          })
        : null;
      const groupRect = el?.getBoundingClientRect();
      const shapeRect = el ? getShapeBottomRect(el) : null;
      const startX = groupRect
        ? groupRect.left + groupRect.width / 2
        : e.clientX;
      const startY = shapeRect
        ? shapeRect.bottom + GAP_BELOW_NODE
        : e.clientY;
      setIsDragging(true);
      setDragLine({ startX, startY, endX: e.clientX, endY: e.clientY });
      dragStartRef.current = { x: e.clientX, y: e.clientY, sourceNodeId: nodeId };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [selectedNodeId, svgWrapperRef]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    setDragLine((prev) =>
      prev ? { ...prev, endX: e.clientX, endY: e.clientY } : null
    );

    const wrapper = svgWrapperRef.current;
    if (!wrapper) return;

    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (!el) {
      clearDropTargetHighlight(wrapper);
      dropTargetRef.current = null;
      return;
    }

    let nodeId: string | null = null;
    let current: Element | null = el;
    while (current && current !== wrapper) {
      const ids = extractIdsFromClasses(current as HTMLElement);
      const nodeIds = ids.filter((id) => !isEdgePattern(id));
      if (nodeIds.length > 0) {
        nodeId = nodeIds[0];
        break;
      }
      current = current.parentElement;
    }

    const sourceNodeId = dragStartRef.current.sourceNodeId;
    const cleanTarget = nodeId?.split("::")[0]?.trim() ?? null;
    const isValidTarget = cleanTarget && cleanTarget !== sourceNodeId;

    if (!isValidTarget) {
      clearDropTargetHighlight(wrapper);
      dropTargetRef.current = null;
      return;
    }

    if (cleanTarget === dropTargetRef.current) return;

    clearDropTargetHighlight(wrapper);
    dropTargetRef.current = cleanTarget;

    let shapeEls = findMatchingShapeElements(wrapper, cleanTarget);
    if (shapeEls.length === 0) {
      const fallback = findShapeFromIcon(wrapper, cleanTarget, getNodeIdFromSvgElement);
      if (fallback) shapeEls = [fallback];
    }
    shapeEls.forEach(applyDropTargetHighlight);
  }, [svgWrapperRef]);

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      const target = e.target as HTMLElement;
      target.releasePointerCapture(e.pointerId);
      const start = dragStartRef.current;
      dragStartRef.current = null;
      setIsDragging(false);
      setDragLine(null);

      const wrapper = svgWrapperRef.current;
      if (wrapper) {
        clearDropTargetHighlight(wrapper);
        dropTargetRef.current = null;
      }

      if (!start) return;

      const moved =
        Math.abs(e.clientX - start.x) > 4 || Math.abs(e.clientY - start.y) > 4;

      if (!moved) {
        onAddChild();
        return;
      }

      if (!wrapper) return;

      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el) return;

      let nodeId: string | null = null;
      let current: Element | null = el;
      while (current && current !== wrapper) {
        const ids = extractIdsFromClasses(current as HTMLElement);
        const nodeIds = ids.filter((id) => !isEdgePattern(id));
        if (nodeIds.length > 0) {
          nodeId = nodeIds[0];
          break;
        }
        current = current.parentElement;
      }

      if (nodeId && nodeId !== start.sourceNodeId) {
        const targetClean = nodeId.split("::")[0]?.trim() ?? nodeId;
        onConnectToNode(start.sourceNodeId, targetClean);
      }
    },
    [onAddChild, onConnectToNode, svgWrapperRef]
  );

  if (!selectedNodeId || isEdgePattern(selectedNodeId) || !position) {
    return null;
  }

  const w = typeof window !== "undefined" ? window.innerWidth : 1000;
  const h = typeof window !== "undefined" ? window.innerHeight : 1000;
  const dragPreview =
    dragLine &&
    typeof document !== "undefined" &&
    createPortal(
      <div className="fixed inset-0 z-[100] pointer-events-none" aria-hidden>
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio="none"
          className="absolute inset-0 block"
        >
          <defs>
            <marker
              id="node-plus-arrow"
              markerUnits="userSpaceOnUse"
              markerWidth="8"
              markerHeight="6"
              refX="7"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="var(--primary)" />
            </marker>
          </defs>
          <line
            x1={dragLine.startX}
            y1={dragLine.startY}
            x2={dragLine.endX}
            y2={dragLine.endY}
            stroke="var(--primary)"
            strokeWidth="1.5"
            markerEnd="url(#node-plus-arrow)"
          />
        </svg>
      </div>,
      document.body
    );

  return (
    <>
      {dragPreview}
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
    <div
      className={cn(
        "absolute z-10 flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md",
        "hover:bg-primary/90 active:scale-95 transition-transform",
        isDragging && "cursor-grabbing"
      )}
      style={{
        left: position.left,
        top: position.top,
        width: PLUS_SIZE,
        height: PLUS_SIZE,
        cursor: isDragging ? "grabbing" : "pointer",
        pointerEvents: "auto",
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="button"
      aria-label="Add child node or drag to connect to another node"
    >
      <Plus className="size-4 shrink-0" strokeWidth={2.5} />
    </div>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          Click to add new node or drag to create connection
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
    </>
  );
}
