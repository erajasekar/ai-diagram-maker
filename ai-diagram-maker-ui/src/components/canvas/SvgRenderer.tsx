"use client";

// Constants
const BASE64_PATTERN = /^[A-Za-z0-9+/]+=*$/;
const MIN_BASE64_LENGTH = 3;
const SVG_TEXT_TAGS = ['text', 'TEXT', 'tspan', 'TSPAN'];

// Helper function to decode HTML entities
const decodeHtmlEntities = (text: string): string => {
  const textarea = document.createElement('textarea');
  textarea.innerHTML = text;
  return textarea.value;
};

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
  viewMode?: 'chat' | 'code';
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

    // Walk up the DOM from the clicked element to find an element
    // that has an id or data-node-id/data-elem-id attribute from D2 output
    let el: HTMLElement | null = target;
    const wrapper = event.currentTarget;
    const foundIds: string[] = [];
    let textContent: string | null = null;

    // If clicking on text element, capture its content for fallback
    if (SVG_TEXT_TAGS.includes(target.tagName)) {
      textContent = target.textContent?.trim() || null;
    }

    while (el && el !== wrapper) {
      const dataId =
        el.getAttribute("data-node-id") ||
        el.getAttribute("data-elem-id") ||
        el.getAttribute("id");

      // D2 uses base64-encoded class names for node identification
      const className = el.getAttribute("class");

      if (dataId) {
        onElementClick(dataId);
        return;
      }

      // Try to decode base64 class name (D2 encodes node names as base64 in class attribute)
      if (className) {
        // Look for base64-like class names (alphanumeric with equals signs)
        const classes = className.split(' ');
        for (const cls of classes) {
          // Base64 pattern: alphanumeric + optional padding (=)
          if (BASE64_PATTERN.test(cls) && cls.length > MIN_BASE64_LENGTH) {
            try {
              const decoded = atob(cls);
              // Decode HTML entities (like &gt; -> >)
              const cleanDecoded = decodeHtmlEntities(decoded);
              // Only add unique IDs to avoid duplicates
              if (!foundIds.includes(cleanDecoded)) {
                foundIds.push(cleanDecoded);
              }
            } catch (e) {
              // Not valid base64, continue
            }
          }
        }
      }

      el = el.parentElement;
    }

    // If we found decoded IDs, determine if it's a node or edge
    if (foundIds.length > 0) {
      // Check if any ID looks like an edge pattern (contains -> or array notation)
      const edgePattern = /(?:->|<-|--)|\[\d+\]$/;
      const hasEdgePattern = foundIds.some(id => edgePattern.test(id));

      if (hasEdgePattern) {
        // It's an edge - use the first ID that matches the pattern
        const edgeId = foundIds.find(id => edgePattern.test(id)) || foundIds[0];
        onElementClick(edgeId);
        return;
      }

      // If we only have one unique ID, it's likely a node (box)
      if (foundIds.length === 1) {
        onElementClick(foundIds[0]);
        return;
      }

      // If we have exactly 2 different IDs, it's likely an edge/arrow
      if (foundIds.length === 2 && foundIds[0] !== foundIds[1]) {
        const edgeId = foundIds.join(' -> ');
        onElementClick(edgeId);
        return;
      }

      // If we have more than 2 IDs or duplicates, use the first one (likely a node)
      onElementClick(foundIds[0]);
      return;
    }

    // If we clicked on text and no IDs found, use the text content itself
    if (textContent) {
      onElementClick(textContent);
      return;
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
