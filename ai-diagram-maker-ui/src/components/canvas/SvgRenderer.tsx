"use client";

import { findElementIdInDomTree } from '@/lib/svg-element-selection';

interface SvgRendererProps {
  compiledSvg: string;
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
  hasDragged?: boolean;
  onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  onDoubleClick?: () => void;
  onElementClick?: (id: string, isTextClick?: boolean) => void;
  className?: string;
  viewMode?: 'chat' | 'code';
  isFlowchart?: boolean;
  isSequence?: boolean;
}

/**
 * Shared SVG rendering component used by both DiagramCanvas and FullscreenDiagramViewer
 * Handles SVG display with proper sizing and aspect ratio
 * 
 * Debug Mode: Set NEXT_PUBLIC_DEBUG_SVG_SELECTION=true in .env.local to enable
 * console logging for SVG element selection debugging
 */
export const SvgRenderer = ({
  compiledSvg,
  diagramContainerRef,
  svgWrapperRef,
  hasDragged = false,
  onStartDrag,
  onDoubleClick,
  onElementClick,
  className = "bg-muted/30",
  viewMode = 'chat'
  , isFlowchart = false, isSequence = false
}: SvgRendererProps) => {
  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    // Don't trigger element selection if user was dragging
    if (!onElementClick || hasDragged) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (!target) return;

    const wrapper = event.currentTarget;
    // Enable debug mode in development or when explicitly set
    const debugMode = process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEBUG_SVG_SELECTION === 'true';

    const { id, textContent, isTextClick } = findElementIdInDomTree(target, wrapper);
    if (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEBUG_SVG_SELECTION === 'true') {
      try {
        // Log basic click context for debugging
        // eslint-disable-next-line no-console
        console.debug('SVG_CLICK_DEBUG:', {
          isFlowchart,
          resolvedId: id,
          textContent,
          isTextClick,
          targetTag: target?.tagName,
          targetClass: target?.className
        });
      } catch (err) {
        // ignore logging errors
      }
    }

    // For flowchart and sequence diagrams, prefer the parent shape when clicking on label text
    // Attempt a parent lookup if no id was resolved for a text click
    if (isTextClick && (isFlowchart || isSequence)) {
      // If an id was resolved and it's a shape (not an edge), prefer selecting the parent block
      if (id) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const { isEdgePattern } = require('@/lib/svg-element-selection');
          if (!isEdgePattern(id)) {
            if (debugMode) console.debug('SVG_CLICK_DEBUG: sequence/flowchart text click - selecting parent block', { id });
            onElementClick?.(id, false);
            return;
          }
        } catch (err) {
          // ignore and fallthrough to parent lookup
        }
      }
      // Attempt a parent lookup if no id was resolved for a text click

      // If an id was resolved and it's a shape (not an edge), prefer selecting the parent block
      if (id) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const { isEdgePattern } = require('@/lib/svg-element-selection');
          if (!isEdgePattern(id)) {
            if (debugMode) console.debug('SVG_CLICK_DEBUG: flowchart text click - selecting parent block', { id });
            onElementClick?.(id, false);
            return;
          }
        } catch (err) {
          // ignore and fallthrough to parent lookup
        }
      }
      // Attempt a parent lookup if no id was resolved for a text click
      try {
        // Lazy require utilities from svg-element-selection to avoid circular deps
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { extractIdsFromClasses, isEdgePattern } = require('@/lib/svg-element-selection');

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
          if (process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_DEBUG_SVG_SELECTION === 'true') {
            // eslint-disable-next-line no-console
            console.debug('SVG_CLICK_DEBUG: fallback parentId found', { parentId, composite });
          }
          onElementClick?.(composite, true);
          return;
        }
      } catch (err) {
        // ignore - fallback to default behavior below
      }
    }

    // Always try to pass label text for edge blocks if available
    if (id) {
      let compositeId = id;
      // If this is an edge block click and label text is available, append it
      if (!isTextClick && textContent && textContent.length > 0) {
        compositeId = `${id}::${textContent}`;
        if (debugMode) {
          console.log('✅ Block click - passing composite ID:', compositeId);
        }
        onElementClick(compositeId, false);
      } else if (isTextClick && textContent) {
        compositeId = `${id}::${textContent}`;
        if (debugMode) {
          console.log('✅ Text click - passing composite ID:', compositeId);
        }
        onElementClick(compositeId, isTextClick);
      } else {
        if (debugMode) {
          console.log('✅ Block click - passing ID:', id);
        }
        onElementClick(id, false);
      }
    } else {
      if (debugMode) console.log('⚠️ No ID found - click ignored');
    }
    if (debugMode) console.log('=== SVG RENDERER: Click Handler Ended ===\n');
  }; return (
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
        className="svg-wrapper bg-background"
        style={{
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          cursor: viewMode === 'chat' ? 'grab' : 'default',
          transformOrigin: 'top left',
          width: 'fit-content',
          height: 'fit-content'
        }}
        onMouseDown={onStartDrag}
        onTouchStart={onStartDrag}
        onClick={handleClick}
      >
        <div
          style={{
            display: 'block'
          }}
          dangerouslySetInnerHTML={{
            __html: (() => {
              if (typeof compiledSvg !== 'string' || !compiledSvg) {
                return '';
              }

              let modifiedSvg = compiledSvg
                .replace(/preserveAspectRatio="[^"]*"/g, '');

              const cursorStyle = viewMode === 'chat' ? 'grab' : 'default';

              // Extract viewBox dimensions and set explicit width/height
              const viewBoxMatch = modifiedSvg.match(/viewBox="([^"]*)"/);
              if (viewBoxMatch) {
                const viewBoxValues = viewBoxMatch[1].split(' ');
                const width = viewBoxValues[2];
                const height = viewBoxValues[3];
                modifiedSvg = modifiedSvg.replace(
                  /<svg([^>]*)>/,
                  `<svg$1 width="${width}" height="${height}" style="display: block; max-width: none; max-height: none; cursor: ${cursorStyle};">`
                );
              } else {
                modifiedSvg = modifiedSvg.replace(
                  /<svg([^>]*)>/,
                  `<svg$1 style="display: block; max-width: none; max-height: none; cursor: ${cursorStyle};">`
                );
              }

              // Add cursor style to all SVG elements
              modifiedSvg = modifiedSvg.replace(
                /<style>/,
                `<style>* { cursor: ${cursorStyle} !important; }`
              );

              return modifiedSvg;
            })()
          }}
        />
      </div>
    </div>
  );
};
