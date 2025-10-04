"use client";

interface SvgRendererProps {
  compiledSvg: string;
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
  isDragging: boolean;
  onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  onDoubleClick?: () => void;
  className?: string;
}

/**
 * Shared SVG rendering component used by both DiagramCanvas and FullscreenDiagramViewer
 * Handles SVG display with proper sizing and aspect ratio
 */
export const SvgRenderer = ({
  compiledSvg,
  diagramContainerRef,
  svgWrapperRef,
  isDragging,
  onStartDrag,
  onDoubleClick,
  className = "bg-muted/30"
}: SvgRendererProps) => {
  return (
    <div 
      ref={diagramContainerRef}
      className={`svg-container ${className}`}
      style={{
        flex: 1,
        overflow: 'visible',
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        height: '100%',
        minHeight: '400px',
        padding: '20px'
      }}
      onDoubleClick={onDoubleClick}
    >
      <div 
        ref={svgWrapperRef}
        className="svg-wrapper bg-background"
        style={{
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          cursor: isDragging ? 'grabbing' : 'grab',
          transformOrigin: 'top left',
          width: 'fit-content',
          height: 'fit-content'
        }}
        onMouseDown={onStartDrag}
        onTouchStart={onStartDrag}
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
                  `<svg$1 width="${width}" height="${height}" style="display: block; max-width: none; max-height: none;">`
                );
              } else {
                modifiedSvg = modifiedSvg.replace(
                  /<svg([^>]*)>/,
                  '<svg$1 style="display: block; max-width: none; max-height: none;">'
                );
              }
              return modifiedSvg;
            })()
          }}
        />
      </div>
    </div>
  );
};
