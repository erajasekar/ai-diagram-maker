"use client";

import { useRef, useEffect } from 'react';
import { X, Download, ChevronDown, FileImage, FileText } from "lucide-react";
import { Button } from '@/components/ui/button';
import { ZoomControls } from './ZoomControls';
import { SvgRenderer } from './SvgRenderer';
import { useZoomControls } from '@/hooks/useZoomControls';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface FullscreenDiagramViewerProps {
  compiledSvg: string;
  onClose: () => void;
  onExportSvg: () => void;
  onExportPng: () => Promise<void>;
}

/**
 * Fullscreen diagram viewer component
 * Shows diagram in fullscreen mode with export and zoom controls only
 */
export const FullscreenDiagramViewer = ({
  compiledSvg,
  onClose,
  onExportSvg,
  onExportPng
}: FullscreenDiagramViewerProps) => {
  const diagramContainerRef = useRef<HTMLDivElement>(null);
  const svgWrapperRef = useRef<HTMLDivElement>(null);

  const zoomControls = useZoomControls({
    diagramContainerRef,
    svgWrapperRef
  });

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
          {/* Export Dropdown */}
          {compiledSvg && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  title="Export diagram"
                >
                  <Download className="w-4 h-4 mr-1" />
                  <ChevronDown className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={onExportSvg} className="cursor-pointer">
                  <FileText className="w-4 h-4 mr-2" />
                  Export as SVG
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onExportPng} className="cursor-pointer">
                  <FileImage className="w-4 h-4 mr-2" />
                  Export as PNG
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
        <div className="w-full h-full bg-background overflow-hidden relative">
          <SvgRenderer
            compiledSvg={compiledSvg}
            diagramContainerRef={diagramContainerRef}
            svgWrapperRef={svgWrapperRef}
            isDragging={zoomControls.isDragging}
            onStartDrag={zoomControls.startDrag}
            onDoubleClick={zoomControls.fitToPage}
            className="bg-muted/30"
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
