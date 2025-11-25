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

    console.log('\n=== SVG RENDERER: Click Handler Started ===');
    const { id, textContent, isTextClick } = findElementIdInDomTree(target, wrapper, debugMode);

    console.log('📍 SvgRenderer received:', { id, textContent, isTextClick });
    if (debugMode) {
      console.log('📍 SvgRenderer click result:', { id, textContent, isTextClick });
    }

    // When text is clicked inside a parent, we need both:
    // - id: the parent container (e.g., "User" or "Post")
    // - textContent: the actual text clicked (e.g., "id" or "username")
    // We'll encode both pieces of info: "ParentId::textContent"
    if (isTextClick && id && textContent) {
      const compositeId = `${id}::${textContent}`;
      console.log('🔗 Creating composite ID:', compositeId);
      console.log('   └─ Parent:', id, '| Text:', textContent);
      if (debugMode) {
        console.log('✅ Text click - passing composite ID:', compositeId);
      }
      onElementClick(compositeId, isTextClick);
    } else if (id) {
      // Block-level selection - pass the ID
      console.log('🔲 Block/Edge click - passing ID:', id);
      if (debugMode) {
        console.log('✅ Block click - passing ID:', id);
      }
      onElementClick(id, false);
    } else {
      console.log('⚠️ No ID found - click ignored');
    }
    console.log('=== SVG RENDERER: Click Handler Ended ===\n');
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
