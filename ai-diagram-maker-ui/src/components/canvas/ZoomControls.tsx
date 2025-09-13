"use client";

import { ZoomIn, ZoomOut, Maximize, RotateCw } from "lucide-react";
import { ZOOM_CONFIG } from '@/lib/diagram-types';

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
    <div className="absolute bottom-4 right-4 flex flex-col gap-2 bg-white rounded-lg shadow-lg border border-gray-200 p-2">
      <button
        onClick={onZoomIn}
        disabled={zoomScale >= ZOOM_CONFIG.MAX_SCALE}
        className="w-10 h-10 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed border border-gray-200 rounded-md flex items-center justify-center transition-all"
        title="Zoom In"
      >
        <ZoomIn className="w-4 h-4 text-gray-700" />
      </button>
      <button
        onClick={onZoomOut}
        disabled={zoomScale <= ZOOM_CONFIG.MIN_SCALE}
        className="w-10 h-10 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed border border-gray-200 rounded-md flex items-center justify-center transition-all"
        title="Zoom Out"
      >
        <ZoomOut className="w-4 h-4 text-gray-700" />
      </button>
      <button
        onClick={onFitToPage}
        className="w-10 h-10 bg-white hover:bg-gray-50 border border-gray-200 rounded-md flex items-center justify-center transition-all"
        title="Fit to Page"
      >
        <Maximize className="w-4 h-4 text-gray-700" />
      </button>
      <button
        onClick={onResetZoom}
        className="w-10 h-10 bg-white hover:bg-gray-50 border border-gray-200 rounded-md flex items-center justify-center transition-all"
        title="Reset Zoom"
      >
        <RotateCw className="w-4 h-4 text-gray-700" />
      </button>
    </div>
  );
};
