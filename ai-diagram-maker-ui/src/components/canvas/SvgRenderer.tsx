"use client";

import { findElementIdInDomTree } from '@/lib/svg-element-selection';

interface SvgRendererProps {
  compiledSvg: string;
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
  isDragging: boolean;
  hasDragged?: boolean;
  onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  onDoubleClick?: () => void;
  onElementClick?: (id: string, isTextClick?: boolean) => void;
  className?: string;
  viewMode?: 'chat' | 'code';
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
  isDragging,
  hasDragged = false,
  onStartDrag,
  onDoubleClick,
  onElementClick,
  className = "bg-muted/30",
  viewMode = 'chat'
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
    const { id, textContent, isTextClick } = findElementIdInDomTree(target, wrapper, debugMode);

    // When text is clicked, prefer the text content for more precise matching
    // Otherwise use the element ID for block-level selection
    const selectionId = (isTextClick && textContent) ? textContent : id;

    // Use the selection ID or fall back to text content
    if (selectionId) {
      onElementClick(selectionId, isTextClick);
    } else if (id) {
      onElementClick(id, false);
    }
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
          cursor: 'default',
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

              // Extract viewBox dimensions and set explicit width/height
              const viewBoxMatch = modifiedSvg.match(/viewBox="([^"]*)"/);
              if (viewBoxMatch) {
                const viewBoxValues = viewBoxMatch[1].split(' ');
                const width = viewBoxValues[2];
                const height = viewBoxValues[3];
                modifiedSvg = modifiedSvg.replace(
                  /<svg([^>]*)>/,
                  `<svg$1 width="${width}" height="${height}" style="display: block; max-width: none; max-height: none; cursor: default;">`
                );
              } else {
                modifiedSvg = modifiedSvg.replace(
                  /<svg([^>]*)>/,
                  '<svg$1 style="display: block; max-width: none; max-height: none; cursor: default;">'
                );
              }

              // Add cursor: default to all SVG elements to prevent hover cursor changes
              modifiedSvg = modifiedSvg.replace(
                /<style>/,
                '<style>* { cursor: default !important; }'
              );

              return modifiedSvg;
            })()
          }}
        />
      </div>
    </div>
  );
};
