"use client";

import { useRef, useEffect } from 'react';
import { X } from "lucide-react";
import { type AspectRatio } from '@/lib/diagram-export';
import { Button } from '@/components/ui/button';
import { ZoomControls } from './ZoomControls';
import { SvgRenderer } from './SvgRenderer';
import { ExportMenu } from './ExportMenu';
import { useZoomControls } from '@/hooks/useZoomControls';
import type { ColorThemePalette } from '@/config/color-themes';

interface FullscreenDiagramViewerProps {
  compiledSvg: string;
  onClose: () => void;
  onExportSvg: () => void;
  onExportPng: (aspectRatio?: AspectRatio) => Promise<void>;
  onExportDrawio?: () => void;
  canvasBackground?: string;
  colorMode?: 'light' | 'dark';
  colorThemePalette?: ColorThemePalette;
}

/**
 * Fullscreen diagram viewer component
 * Shows diagram in fullscreen mode with export and zoom controls only
 */
export const FullscreenDiagramViewer = ({
  compiledSvg,
  onClose,
  onExportSvg,
  onExportPng,
  onExportDrawio,
  canvasBackground,
  colorMode,
  colorThemePalette
}: FullscreenDiagramViewerProps) => {
  const diagramContainerRef = useRef<HTMLDivElement>(null);
  const svgWrapperRef = useRef<HTMLDivElement>(null);

  const zoomControls = useZoomControls({
    diagramContainerRef,
    svgWrapperRef
  });

  // Prevent body scroll when fullscreen is active and scroll to top
  useEffect(() => {
    // Save original overflow style and scroll position
    const originalOverflow = document.body.style.overflow;
    const originalScrollY = window.scrollY;

    // Scroll to top to ensure header is visible
    window.scrollTo(0, 0);

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Restore on cleanup
    return () => {
      document.body.style.overflow = originalOverflow;
      // Restore scroll position when exiting fullscreen
      window.scrollTo(0, originalScrollY);
    };
  }, []);

  // Handle ESC key to close fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Fit to page on mount
  useEffect(() => {
    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      zoomControls.fitToPage();
    }, 100);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 top-16 z-50 bg-background">
      {/* Header with controls */}
      <div className="absolute top-0 left-0 right-0 h-16 bg-background/95 backdrop-blur-sm border-b border-border flex items-center justify-center px-6 z-10">
        <h2 className="text-lg font-semibold text-foreground absolute left-1/2 -translate-x-1/2">
          Diagram Fullscreen View
        </h2>

        <div className="flex items-center gap-2 ml-auto">
          {/* Export Menu */}
          {compiledSvg && (
            <ExportMenu
              onExportSvg={onExportSvg}
              onExportPng={onExportPng}
              onExportDrawio={onExportDrawio}
            />
          )}

          {/* Close Button */}
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            title="Exit fullscreen (ESC)"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Diagram Canvas */}
      <div className="absolute inset-0 pt-16">
        <div className="w-full h-full overflow-auto relative" style={{ backgroundColor: canvasBackground }}>
          <SvgRenderer
            compiledSvg={compiledSvg}
            diagramContainerRef={diagramContainerRef}
            svgWrapperRef={svgWrapperRef}
            onStartDrag={zoomControls.startDrag}
            onDoubleClick={zoomControls.fitToPage}
            canvasBackground={canvasBackground}
            colorMode={colorMode}
            colorThemePalette={colorThemePalette}
          />

          {/* Zoom Controls */}
          <ZoomControls
            zoomScale={zoomControls.zoomScale}
            onZoomIn={zoomControls.zoomIn}
            onZoomOut={zoomControls.zoomOut}
            onFitToPage={zoomControls.fitToPage}
            onResetZoom={zoomControls.resetZoom}
          />
        </div>
      </div>
    </div>
  );
};
