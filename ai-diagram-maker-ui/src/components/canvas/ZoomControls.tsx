"use client";

import { ZoomIn, ZoomOut, Maximize, RotateCw, Eye } from "lucide-react";
import { ZOOM_CONFIG } from '@/lib/diagram-types';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { ZoomControlsProps } from './types';

export const ZoomControls = ({
  zoomScale,
  onZoomIn,
  onZoomOut,
  onFitToPage,
  onResetZoom,
  onFullscreen,
  fullscreenDisabled,
  fullscreenButtonId,
  hideZoomButtons,
}: ZoomControlsProps) => {
  return (
    <div
      id="onboarding-canvas-zoom-controls"
      className="absolute bottom-4 left-4 flex flex-col gap-2 bg-background rounded-lg shadow-lg border border-border p-2"
    >
      {!hideZoomButtons && (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onZoomIn}
                disabled={zoomScale >= ZOOM_CONFIG.MAX_SCALE}
                variant="outline"
                size="icon"
                className="w-10 h-10"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Zoom in</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onZoomOut}
                disabled={zoomScale <= ZOOM_CONFIG.MIN_SCALE}
                variant="outline"
                size="icon"
                className="w-10 h-10"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Zoom out</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onFitToPage}
                variant="outline"
                size="icon"
                className="w-10 h-10"
                aria-label="Fit to page"
              >
                <Maximize className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Fit to page</p>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                onClick={onResetZoom}
                variant="outline"
                size="icon"
                className="w-10 h-10"
                aria-label="Reset zoom"
              >
                <RotateCw className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Reset zoom</p>
            </TooltipContent>
          </Tooltip>
        </>
      )}
      {onFullscreen && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              id={fullscreenButtonId}
              onClick={onFullscreen}
              variant="outline"
              size="icon"
              className="w-10 h-10"
              disabled={fullscreenDisabled}
              aria-label="View fullscreen"
            >
              <Eye className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">
            <p>View fullscreen</p>
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
};
