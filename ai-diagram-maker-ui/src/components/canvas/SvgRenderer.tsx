"use client";

import { useLayoutEffect } from 'react';
import {
  findElementIdInDomTree,
  isEdgePattern,
  extractIdsFromClasses,
  findMatchingShapeElements,
  findMatchingEdgeElements,
  findMatchingEdgeElementsExcluding,
  findShapeFromIcon,
  clearDiagramHighlights,
  applyShapeHighlight,
  applyEdgeHighlight,
  applyEdgeHoverHighlight,
} from '@/lib/svg-element-selection';
import { PRESERVE_ASPECT_RATIO_REGEX, VIEWBOX_REGEX, SVG_TAG_REGEX, STYLE_TAG_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { getNodeIdFromSvgElement, isIconElement } from '@/lib/d2-parser/svg-node-mapper';
import type { SvgRendererProps } from './types';
import { NodePlusHandle } from './NodePlusHandle';

export const SvgRenderer = ({
  compiledSvg,
  diagramContainerRef,
  svgWrapperRef,
  onStartDrag,
  hasDragged = false,
  onDoubleClick,
  onElementClick,
  onIconClick,
  className = "bg-muted/30",
  canvasBackground,
  diagramType,
  selectedDiagramId,
  highlightTrigger,
  hoveredDiagramId,
  onElementHover,
  onAddChildNode,
  onConnectToNode,
  zoomScale = 1,
}: SvgRendererProps) => {
  const isDragEnabled = !!onStartDrag;
  // Highlight selected shape, connection, or icon (Mermaid-style, theme-aligned).
  // Also apply hover highlight when hoveredDiagramId is set and different from selected.
  useLayoutEffect(() => {
    const runHighlight = () => {
      const wrapper = svgWrapperRef.current;
      if (!wrapper) return;

      clearDiagramHighlights(wrapper);
      if (!selectedDiagramId && !hoveredDiagramId) return;

      // When user is hovering a different edge, only show hover highlight (not selection on the other edge) so the edited/selected edge doesn't stay visually prominent
      const hoveringDifferentEdge = hoveredDiagramId && isEdgePattern(hoveredDiagramId) && hoveredDiagramId !== selectedDiagramId;

      // Selected highlight (skip selected edge highlight when hovering another edge)
      if (selectedDiagramId) {
        const isEdge = isEdgePattern(selectedDiagramId);
        if (isEdge) {
          if (!hoveringDifferentEdge) {
            findMatchingEdgeElements(wrapper, selectedDiagramId).forEach(applyEdgeHighlight);
          }
        } else {
          let shapeEls = findMatchingShapeElements(wrapper, selectedDiagramId);
          if (shapeEls.length === 0) {
            const fallback = findShapeFromIcon(wrapper, selectedDiagramId, getNodeIdFromSvgElement);
            if (fallback) shapeEls = [fallback];
          }
          shapeEls.forEach(applyShapeHighlight);
        }
      }

      // Hover highlight (softer, only when different from selected) — connections only; exclude elements that also match the selected edge so a shared SVG group doesn't show hover on both
      if (hoveredDiagramId && hoveredDiagramId !== selectedDiagramId && isEdgePattern(hoveredDiagramId)) {
        const selectedEdgeId = selectedDiagramId && isEdgePattern(selectedDiagramId) ? selectedDiagramId : null;
        findMatchingEdgeElementsExcluding(wrapper, hoveredDiagramId, selectedEdgeId).forEach(applyEdgeHoverHighlight);
      }
    };

    let cancelled = false;
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!cancelled) runHighlight();
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
    };
  }, [selectedDiagramId, hoveredDiagramId, compiledSvg, svgWrapperRef, highlightTrigger]);

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (hasDragged) return;

    const target = event.target as HTMLElement | null;
    if (!target) return;

    const wrapper = event.currentTarget;

    // Check if clicked element is an icon (SVG image element)
    // or if we clicked on a parent containing an icon
    if (onIconClick && target instanceof SVGElement) {
      let iconElement: SVGElement | null = null;

      if (isIconElement(target)) {
        iconElement = target;
      } else {
        const imageChild = target.querySelector('image');
        if (imageChild instanceof SVGElement) {
          iconElement = imageChild;
        }
      }

      if (iconElement) {
        let nodeId = getNodeIdFromSvgElement(iconElement);

        if (!nodeId && target !== iconElement) {
          nodeId = getNodeIdFromSvgElement(target);
        }

        const iconUrl = iconElement.getAttribute('href') || iconElement.getAttribute('xlink:href');

        if (nodeId && iconUrl) {
          event.stopPropagation();
          onIconClick(nodeId, iconUrl, iconElement);
          return;
        }
      }
    }

    if (!onElementClick) {
      return;
    }

    const { id, textContent, isTextClick } = findElementIdInDomTree(target, wrapper);

    // For flowchart and sequence diagrams, prefer the parent shape when clicking on label text
    const isFlowchartOrSequence = diagramType === 'flowchart' || diagramType === 'sequence';
    if (isTextClick && isFlowchartOrSequence) {
      if (id) {
        try {
          if (!isEdgePattern(id)) {
            onElementClick?.(id, false);
            return;
          }
        } catch {
          // ignore and fallthrough to parent lookup
        }
      }

      try {
        let el: HTMLElement | null = target as HTMLElement;
        let parentId: string | null = null;
        while (el && el !== wrapper) {
          const ids: string[] = extractIdsFromClasses(el as HTMLElement) || [];
          for (const cid of ids) {
            if (!isEdgePattern(cid)) {
              parentId = cid;
              break;
            }
          }
          if (parentId) break;
          el = el.parentElement;
        }

        if (parentId) {
          const composite = textContent ? `${parentId}::${textContent}` : parentId;
          onElementClick?.(composite, true);
          return;
        }
      } catch {
        // ignore - fallback to default behavior below
      }
    }

    if (id) {
      let compositeId = id;
      const isEdgeId = isEdgePattern(id);

      if (isEdgeId && !isTextClick && textContent && textContent.length > 0) {
        compositeId = `${id}::${textContent}`;
        onElementClick(compositeId, false);
      } else if (isEdgeId && isTextClick && textContent) {
        compositeId = `${id}::${textContent}`;
        onElementClick(compositeId, isTextClick);
      } else {
        onElementClick(id, false);
      }
    }
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!onElementHover) return;
    const wrapper = event.currentTarget;
    const target = event.target as HTMLElement | null;
    if (!target || !wrapper.contains(target)) {
      onElementHover(null);
      return;
    }
    const { id } = findElementIdInDomTree(target, wrapper);
    // Only report hover for connections (edges); ignore nodes so we don't show node hover highlight
    if (id && isEdgePattern(id)) {
      onElementHover(id);
    } else {
      onElementHover(null);
    }
  };

  const handleMouseLeave = () => {
    onElementHover?.(null);
  };

  return (
    <div
      ref={diagramContainerRef}
      className={`svg-container ${className}`}
      style={{
        flex: 1,
        overflow: 'auto',
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        height: '100%',
        minHeight: '300px',
        padding: '8px'
      }}
      onDoubleClick={onDoubleClick}
    >
      <div
        ref={svgWrapperRef}
        className="svg-wrapper"
        style={{
          position: 'relative',
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          cursor: isDragEnabled ? 'grab' : 'default',
          transformOrigin: 'top left',
          width: 'fit-content',
          height: 'fit-content',
          backgroundColor: canvasBackground,
        }}
        onMouseDown={isDragEnabled ? onStartDrag : undefined}
        onTouchStart={isDragEnabled ? onStartDrag : undefined}
        onClick={handleClick}
        onMouseMove={onElementHover ? handleMouseMove : undefined}
        onMouseLeave={onElementHover ? handleMouseLeave : undefined}
      >
        <div
          style={{ display: 'block' }}
          dangerouslySetInnerHTML={{
            __html: (() => {
              if (typeof compiledSvg !== 'string' || !compiledSvg) {
                return '';
              }

              let modifiedSvg = compiledSvg
                .replace(PRESERVE_ASPECT_RATIO_REGEX, '');

              const cursorStyle = isDragEnabled ? 'grab' : 'default';

              const viewBoxMatch = modifiedSvg.match(VIEWBOX_REGEX);
              if (viewBoxMatch) {
                const viewBoxValues = viewBoxMatch[1].split(' ');
                const width = viewBoxValues[2];
                const height = viewBoxValues[3];
                modifiedSvg = modifiedSvg.replace(
                  SVG_TAG_REGEX,
                  `<svg$1 width="${width}" height="${height}" style="display: block; max-width: none; max-height: none; cursor: ${cursorStyle};">`
                );
              } else {
                modifiedSvg = modifiedSvg.replace(
                  SVG_TAG_REGEX,
                  `<svg$1 style="display: block; max-width: none; max-height: none; cursor: ${cursorStyle};">`
                );
              }

              modifiedSvg = modifiedSvg.replace(
                STYLE_TAG_REGEX,
                `<style>
                  * { cursor: ${cursorStyle} !important; }
                </style>`
              );

              return modifiedSvg;
            })()
          }}
        />
        {selectedDiagramId && !isEdgePattern(selectedDiagramId) && onAddChildNode && onConnectToNode && (
          <NodePlusHandle
            svgWrapperRef={svgWrapperRef}
            selectedNodeId={selectedDiagramId}
            onAddChild={onAddChildNode}
            onConnectToNode={onConnectToNode}
            compiledSvg={compiledSvg}
            positionTrigger={highlightTrigger ?? 0}
            zoomScale={zoomScale}
          />
        )}
      </div>
    </div>
  );
};
