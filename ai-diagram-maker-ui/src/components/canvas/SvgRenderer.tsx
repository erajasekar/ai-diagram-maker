"use client";

import { useEffect } from 'react';
import { findElementIdInDomTree, isEdgePattern, extractIdsFromClasses } from '@/lib/svg-element-selection';
import { PRESERVE_ASPECT_RATIO_REGEX, VIEWBOX_REGEX, SVG_TAG_REGEX, STYLE_TAG_REGEX } from '@/lib/d2-parser/parser/regex-constants';
import { getNodeIdFromSvgElement, isIconElement } from '@/lib/d2-parser/svg-node-mapper';
import type { SvgRendererProps } from './types';
export const SvgRenderer = ({
  compiledSvg,
  diagramContainerRef,
  svgWrapperRef,
  hasDragged = false,
  onStartDrag,
  onDoubleClick,
  onElementClick,
  onIconClick,
  className = "bg-muted/30",
  canvasBackground,
  colorMode,
  colorThemePalette,
  viewMode = 'chat',
  diagramType,
  selectedDiagramId,
  highlightTrigger
}: SvgRendererProps) => {
  // Highlight the selected icon in the diagram
  useEffect(() => {
    if (!svgWrapperRef.current || !selectedDiagramId) {
      // Remove any existing highlights and reset styles
      const highlightedIcons = svgWrapperRef.current?.querySelectorAll('.icon-highlighted');
      highlightedIcons?.forEach(icon => {
        icon.classList.remove('icon-highlighted');
        (icon as HTMLElement).style.outline = '';
        (icon as HTMLElement).style.outlineOffset = '';
        (icon as HTMLElement).style.borderRadius = '';
      });
      return;
    }

    const wrapper = svgWrapperRef.current;

    // Remove previous highlights and reset styles
    const previousHighlights = wrapper.querySelectorAll('.icon-highlighted');
    previousHighlights.forEach(el => {
      el.classList.remove('icon-highlighted');
      // Reset inline styles
      (el as HTMLElement).style.outline = '';
      (el as HTMLElement).style.outlineOffset = '';
      (el as HTMLElement).style.borderRadius = '';
    });

    // Find all SVG image elements (icons)
    const allIcons = wrapper.querySelectorAll('image');

    // Clean selectedDiagramId (remove label if present)
    const cleanSelectedId = selectedDiagramId.indexOf('::') !== -1
      ? selectedDiagramId.substring(0, selectedDiagramId.indexOf('::'))
      : selectedDiagramId;

    // Extract local node name from nested path (e.g., aws_cloud.vpc.ec2_group.ec2_2 → ec2_2)
    const localNodeId = cleanSelectedId.includes('.')
      ? cleanSelectedId.split('.').pop()!
      : cleanSelectedId;

    console.log('🎯 [Icon Highlight] Searching for icon to highlight');
    console.log('   Selected ID:', selectedDiagramId);
    console.log('   Clean ID:', cleanSelectedId);
    console.log('   Local ID:', localNodeId);
    console.log('   Total icons found:', allIcons.length);

    let matched = false;
    for (const icon of allIcons) {
      const nodeId = getNodeIdFromSvgElement(icon as SVGElement);

      // Debug: Log all available attributes for this icon element
      if (!nodeId) {
        console.log('   ⚠️ Icon with no nodeId detected. Attributes:');
        console.log('      id:', icon.getAttribute('id'));
        console.log('      class:', icon.getAttribute('class'));
        console.log('      aria-label:', icon.getAttribute('aria-label'));
        console.log('      href:', icon.getAttribute('href') || icon.getAttribute('xlink:href'));
        console.log('      parent tag:', icon.parentElement?.tagName);
        console.log('      parent id:', icon.parentElement?.getAttribute('id'));
        console.log('      parent class:', icon.parentElement?.getAttribute('class'));
      }

      console.log('   Checking icon nodeId:', nodeId);

      // Try multiple matching strategies
      if (nodeId && (
        nodeId === cleanSelectedId ||
        nodeId === localNodeId ||
        nodeId === selectedDiagramId ||
        // Try matching with full nested path
        cleanSelectedId.endsWith(nodeId) ||
        // Try matching local node at the end of nested path
        cleanSelectedId.endsWith('.' + nodeId)
      )) {
        console.log('   ✅ MATCHED! Highlighting icon with nodeId:', nodeId);

        // Apply border box styling (SVG-compatible)
        icon.style.outline = '4px solid #8b5cf6';
        icon.style.outlineOffset = '4px';
        icon.style.borderRadius = '4px';
        icon.classList.add('icon-highlighted');

        matched = true;
        break;
      }
    }

    if (!matched) {
      console.log('   ❌ No matching icon found');
    }
  }, [selectedDiagramId, compiledSvg, svgWrapperRef, highlightTrigger]);

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (hasDragged) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (!target) return;

    const wrapper = event.currentTarget;

    // Check if clicked element is an icon (SVG image element)
    // or if we clicked on a parent containing an icon
    if (onIconClick && target instanceof SVGElement) {
      let iconElement: SVGElement | null = null;

      // Check if the target itself is an icon
      if (isIconElement(target)) {
        iconElement = target;
      } else {
        // Check if we clicked on a parent element containing an icon
        const imageChild = target.querySelector('image');
        if (imageChild instanceof SVGElement) {
          iconElement = imageChild;
        }
      }

      if (iconElement) {
        // Try to get node ID from the icon element first, then from parent
        let nodeId = getNodeIdFromSvgElement(iconElement);

        // If not found on icon, try the clicked element (parent)
        if (!nodeId && target !== iconElement) {
          nodeId = getNodeIdFromSvgElement(target);
        }

        const iconUrl = iconElement.getAttribute('href') || iconElement.getAttribute('xlink:href');

        if (nodeId && iconUrl) {
          // Prevent default element click handling for icon clicks
          event.stopPropagation();
          onIconClick(nodeId, iconUrl, iconElement);
          return;
        }
      }
    }

    // Standard element click handling
    if (!onElementClick) {
      return;
    }

    const { id, textContent, isTextClick } = findElementIdInDomTree(target, wrapper);

    // For flowchart and sequence diagrams, prefer the parent shape when clicking on label text
    const isFlowchartOrSequence = diagramType === 'flowchart' || diagramType === 'sequence';
    if (isTextClick && isFlowchartOrSequence) {
      // If an id was resolved and it's a shape (not an edge), prefer selecting the parent block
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
        // Use utilities from svg-element-selection (imported at top)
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

    // Always try to pass label text for edge blocks if available
    if (id) {
      let compositeId = id;
      // If this is an edge block click and label text is available, append it
      if (!isTextClick && textContent && textContent.length > 0) {
        compositeId = `${id}::${textContent}`;

        onElementClick(compositeId, false);
      } else if (isTextClick && textContent) {
        compositeId = `${id}::${textContent}`;

        onElementClick(compositeId, isTextClick);
      } else {
        onElementClick(id, false);
      }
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
        className="svg-wrapper"
        style={{
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          cursor: viewMode === 'chat' ? 'grab' : 'default',
          transformOrigin: 'top left',
          width: 'fit-content',
          height: 'fit-content',
          backgroundColor: canvasBackground,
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
                .replace(PRESERVE_ASPECT_RATIO_REGEX, '');

              const cursorStyle = viewMode === 'chat' ? 'grab' : 'default';

              // Extract viewBox dimensions and set explicit width/height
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

              // Add cursor style to all SVG elements
              modifiedSvg = modifiedSvg.replace(
                STYLE_TAG_REGEX,
                `<style>
                  * { cursor: ${cursorStyle} !important; }
                </style>`
              );

              // Inject dark mode CSS overrides to fix d2's hardcoded neutral colors
              // (white bg rect, near-black title/text, dark navy connections)
              if (colorMode === 'dark' && colorThemePalette) {
                const { canvasBg, textPrimary, edgeColor } = colorThemePalette;
                const darkOverrideCss = `<style>
  .fill-N7 { fill: ${canvasBg} !important; }
  .background-color-N7 { background-color: ${canvasBg} !important; }
  .fill-N1 { fill: ${textPrimary} !important; }
  .color-N1 { color: ${textPrimary} !important; }
  .stroke-B1 { stroke: ${edgeColor} !important; }
  .fill-B1 { fill: ${edgeColor} !important; }
  .fill-N2 { fill: ${edgeColor} !important; }
  .color-N2 { color: ${edgeColor} !important; }
</style>`;
                modifiedSvg = modifiedSvg.replace(/(<\/svg>\s*<\/svg>\s*)$/, `${darkOverrideCss}$1`);
              }

              return modifiedSvg;
            })()
          }}
        />
      </div>
    </div>
  );
};
