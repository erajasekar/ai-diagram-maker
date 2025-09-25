"use client";

import { ZoomIn, ZoomOut, Maximize, RotateCw } from "lucide-react";
import { ZOOM_CONFIG } from '@/lib/diagram-types';
import { Button } from '@/components/ui/button';

interface ZoomControlsProps {
  zoomScale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToPage: () => void;
  onResetZoom: () => void;
}

export const ZoomControls = ({
  zoomScale,
  onZoomIn,
  onZoomOut,
  onFitToPage,
  onResetZoom
}: ZoomControlsProps) => {
  return (
    <div className="absolute bottom-4 right-4 flex flex-col gap-2 bg-background rounded-lg shadow-lg border border-border p-2">
      <Button
        onClick={onZoomIn}
        disabled={zoomScale >= ZOOM_CONFIG.MAX_SCALE}
        variant="outline"
        size="icon"
        className="w-10 h-10"
        title="Zoom In"
      >
        <ZoomIn className="w-4 h-4" />
      </Button>
      <Button
        onClick={onZoomOut}
        disabled={zoomScale <= ZOOM_CONFIG.MIN_SCALE}
        variant="outline"
        size="icon"
        className="w-10 h-10"
        title="Zoom Out"
      >
        <ZoomOut className="w-4 h-4" />
      </Button>
      <Button
        onClick={onFitToPage}
        variant="outline"
        size="icon"
        className="w-10 h-10"
        title="Fit to Page"
      >
        <Maximize className="w-4 h-4" />
      </Button>
      <Button
        onClick={onResetZoom}
        variant="outline"
        size="icon"
        className="w-10 h-10"
        title="Reset Zoom"
      >
        <RotateCw className="w-4 h-4" />
      </Button>
    </div>
  );
};
