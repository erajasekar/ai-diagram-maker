"use client";

interface SvgRendererProps {
  compiledSvg: string;
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
  isDragging: boolean;
  hasDragged?: boolean;
  onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  onDoubleClick?: () => void;
  onElementClick?: (id: string) => void;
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
  hasDragged = false,
  onStartDrag,
  onDoubleClick,
  onElementClick,
  className = "bg-muted/30"
}: SvgRendererProps) => {
  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    // Don't trigger element selection if user was dragging
    if (!onElementClick || hasDragged) {
      console.log('Click blocked - hasDragged:', hasDragged, 'onElementClick:', !!onElementClick);
      return;
    }

    const target = event.target as HTMLElement | null;
    if (!target) return;

    console.log('Click target:', target.tagName, target);

    // Walk up the DOM from the clicked element to find an element
    // that has an id or data-node-id/data-elem-id attribute from D2 output
    let el: HTMLElement | null = target;
    const wrapper = event.currentTarget;
    const foundIds: string[] = [];
    let textContent: string | null = null;

    // If clicking on text element, capture its content
    if (target.tagName === 'text' || target.tagName === 'TEXT') {
      textContent = target.textContent?.trim() || null;
      console.log('Clicked on text:', textContent);
    }

    while (el && el !== wrapper) {
      const dataId =
        el.getAttribute("data-node-id") ||
        el.getAttribute("data-elem-id") ||
        el.getAttribute("id");

      // D2 uses base64-encoded class names for node identification
      const className = el.getAttribute("class");

      console.log('Checking element:', el.tagName, 'id:', el.getAttribute('id'), 'class:', className);

      if (dataId) {
        console.log('Found element ID:', dataId);
        onElementClick(dataId);
        return;
      }

      // Try to decode base64 class name (D2 encodes node names as base64 in class attribute)
      if (className) {
        // Look for base64-like class names (alphanumeric with equals signs)
        const classes = className.split(' ');
        for (const cls of classes) {
          // Base64 pattern: alphanumeric + optional padding (=)
          if (/^[A-Za-z0-9+/]+=*$/.test(cls) && cls.length > 3) {
            try {
              const decoded = atob(cls);
              console.log('Decoded class:', cls, '->', decoded);
              foundIds.push(decoded);
            } catch (e) {
              // Not valid base64, continue
            }
          }
        }
      }

      el = el.parentElement;
    }

    // If we found any decoded IDs, use them
    // For edges/connections, we might have multiple parts, combine them
    if (foundIds.length > 0) {
      // If we have multiple IDs, it might be an edge like ["StartNew", "Process"]
      // Try to match edge syntax: "StartNew -> Process"
      if (foundIds.length >= 2) {
        const edgeId = foundIds.join(' -> ');
        console.log('Found edge:', edgeId);
        onElementClick(edgeId);
      } else {
        onElementClick(foundIds[0]);
      }
      return;
    }

    // If we clicked on text and no IDs found, use the text content itself
    if (textContent) {
      console.log('Using text content as ID:', textContent);
      onElementClick(textContent);
      return;
    }

    console.log('No element ID found in click path');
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
          cursor: isDragging ? 'grabbing' : 'grab',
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
