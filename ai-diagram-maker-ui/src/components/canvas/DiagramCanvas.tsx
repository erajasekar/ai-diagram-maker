"use client";

import { Copy, Maximize2 } from "lucide-react";
import { type AspectRatio } from '@/lib/diagram-export';
import { type ViewMode } from '@/lib/diagram-types';
import { ZoomControls } from './ZoomControls';
import { RevisionNavigator } from './RevisionNavigator';
import { SvgRenderer } from './SvgRenderer';
import { ExportMenu } from './ExportMenu';
import { Button } from '@/components/ui/button';
import { AutoFixAlert } from '@/components/ui/auto-fix-alert';
import { parseCompilationError, createAutoFixContext } from '@/lib/error-parser';
import { Eye, Pencil } from 'lucide-react';

interface DiagramCanvasProps {
  compiledSvg: string;
  streamingD2Html: string;
  isStreamingD2: boolean;
  isAutoFixingError: boolean;
  compilationError: string;
  isErrorFromLLM: boolean;
  copySuccess: boolean;
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  zoomScale: number;
  isDragging: boolean;
  hasDragged?: boolean;
  viewMode?: ViewMode;
  onCopy: () => void;
  onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  onFitToPage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onElementClick?: (id: string) => void;
}

export const DiagramCanvas = ({
  compiledSvg,
  streamingD2Html,
  isStreamingD2,
  isAutoFixingError,
  compilationError,
  isErrorFromLLM,
  diagramContainerRef,
  svgWrapperRef,
  canvasRef,
  zoomScale,
  isDragging,
  hasDragged,
  viewMode = 'chat',
  onStartDrag,
  onFitToPage,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onElementClick
}: DiagramCanvasProps) => {
  // Disable dragging when in code mode to allow reliable element clicking
  const isDragEnabled = viewMode === 'chat';

  const renderCanvasContent = () => {
    if (isAutoFixingError) {
      return <AutoFixAlert state="fixing" />;
    }

    if (compilationError) {
      // Parse the error message into structured details
      // For auto-fix failures, the compilationError contains the full message
      // For regular errors, it contains the detailed error from D2 compiler
      const autoFixContext = createAutoFixContext(compilationError, isErrorFromLLM);

      let errorDetails;
      if (autoFixContext.isAutoFixFailure) {
        // Extract the original error from the auto-fix message
        const originalError = compilationError.match(/Original error: (.+)$/)?.[1] || compilationError;
        errorDetails = parseCompilationError(originalError, compilationError);
      } else {
        // For regular compilation errors, the compilationError already contains the detailed info
        errorDetails = parseCompilationError(compilationError);
      }

      // Always pass autoFixContext to handle both auto-fix failures and user-edited errors
      return (
        <AutoFixAlert
          state="failed"
          errorDetails={errorDetails}
          autoFixContext={autoFixContext}
        />
      );
    }

    if (isStreamingD2) {
      return (
        <div className="bg-background overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
          <div className="w-full h-full overflow-auto p-4">
            {streamingD2Html && (
              <div
                className="streaming-d2-content flex justify-center"
                style={{
                  display: 'block',
                  width: '100%',
                  height: 'auto',
                  overflow: 'visible'
                }}
                dangerouslySetInnerHTML={{ __html: typeof streamingD2Html === 'string' ? streamingD2Html : '' }}
              />
            )}
          </div>
        </div>
      );
    }

    if (compiledSvg) {
      return (
        <div className="bg-background overflow-hidden relative" style={{ height: 'calc(100% - 2rem)' }}>
          {/* SVG Container */}
          <SvgRenderer
            compiledSvg={compiledSvg}
            diagramContainerRef={diagramContainerRef}
            svgWrapperRef={svgWrapperRef}
            isDragging={isDragging}
            hasDragged={hasDragged}
            onStartDrag={isDragEnabled ? onStartDrag : () => { }}
            onDoubleClick={onFitToPage}
            onElementClick={onElementClick}
          />

          {/* Zoom Controls positioned at bottom-right of canvas */}
          <ZoomControls
            zoomScale={zoomScale}
            onZoomIn={onZoomIn}
            onZoomOut={onZoomOut}
            onFitToPage={onFitToPage}
            onResetZoom={onResetZoom}
          />
        </div>
      );
    }

    return (
      <div className="flex items-center justify-center h-full">
        {/* Clean empty state - no text, just a subtle visual indicator */}
      </div>
    );
  };

  return (
    <div
      ref={canvasRef}
      className="flex-1 bg-muted/30 overflow-auto"
      style={{ height: 'calc(100vh - 73px)' }}
      tabIndex={0}
      onMouseDown={isDragEnabled ? onStartDrag : undefined}
      onTouchStart={isDragEnabled ? onStartDrag : undefined}
    >
      <div className="w-full h-full p-2 lg:p-4">
        {renderCanvasContent()}
      </div>
    </div>
  );
};

interface DiagramCanvasHeaderProps {
  currentD2Code: string;
  compiledSvg: string;
  copySuccess: boolean;
  onCopy: () => void;
  onExportSvg: () => void;
  onExportPng: (aspectRatio?: AspectRatio) => Promise<void>;
  onFullscreen?: () => void;
  // View/Edit mode toggle
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  // Revision viewer props
  showRevisionNavigator?: boolean;
  currentRevisionVersion?: number;
  latestRevisionVersion?: number;
  totalRevisions?: number;
  isViewingLatest?: boolean;
  onPreviousRevision?: () => void;
  onNextRevision?: () => void;
  onRevertRevision?: () => void;
  isReverting?: boolean;
}

export const DiagramCanvasHeader = ({
  currentD2Code,
  compiledSvg,
  copySuccess,
  onCopy,
  onExportSvg,
  onExportPng,
  onFullscreen,
  viewMode = 'chat',
  onViewModeChange,
  showRevisionNavigator = false,
  currentRevisionVersion = 1,
  latestRevisionVersion = 1,
  totalRevisions = 0,
  isViewingLatest = true,
  onPreviousRevision,
  onNextRevision,
  onRevertRevision,
  isReverting = false
}: DiagramCanvasHeaderProps) => {
  const isViewMode = viewMode === 'chat';
  const isEditMode = viewMode === 'code';

  return (
    <div className="bg-background border-b border-border p-2 lg:p-4">
      {/* Mobile/Tablet: Stack title and buttons vertically */}
      <div className="lg:hidden">
        <h2 className="text-sm font-semibold text-foreground mb-2">
          Diagram Canvas
        </h2>
        <div className="flex items-center justify-between">
          {/* View/Edit Mode Toggle */}
          {onViewModeChange && (
            <div className="flex items-center gap-0.5 bg-muted/50 rounded-lg p-0.5 border border-border">
              <Button
                onClick={() => onViewModeChange('chat')}
                variant="ghost"
                size="sm"
                className={`h-7 px-3 text-xs font-medium transition-all ${isViewMode
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-transparent'
                  }`}
              >
                <Eye className="w-3 h-3 mr-1.5" />
                View
              </Button>
              <Button
                onClick={() => onViewModeChange('code')}
                variant="ghost"
                size="sm"
                className={`h-7 px-3 text-xs font-medium transition-all ${isEditMode
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-transparent'
                  }`}
              >
                <Pencil className="w-3 h-3 mr-1.5" />
                Edit
              </Button>
            </div>
          )}

          {/* Revision Navigator */}
          {showRevisionNavigator && (
            <RevisionNavigator
              currentVersion={currentRevisionVersion}
              latestVersion={latestRevisionVersion}
              totalRevisions={totalRevisions}
              isViewingLatest={isViewingLatest}
              onPrevious={() => onPreviousRevision?.()}
              onNext={() => onNextRevision?.()}
              onRevert={() => onRevertRevision?.()}
              isReverting={isReverting}
            />
          )}

          {/* Action Buttons */}
          {currentD2Code && (
            <div className="flex items-center space-x-1">
              <Button
                onClick={onCopy}
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                title="Copy D2 Code"
              >
                <Copy className={`w-3.5 h-3.5 ${copySuccess ? 'text-green-600' : ''}`} />
              </Button>
              {compiledSvg && (
                <>
                  <ExportMenu
                    onExportSvg={onExportSvg}
                    onExportPng={onExportPng}
                  />
                  {onFullscreen && (
                    <Button
                      onClick={onFullscreen}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Fullscreen"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Desktop: Horizontal layout */}
      <div className="hidden lg:flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <h2 className="text-lg font-semibold text-foreground">
            Diagram Canvas
          </h2>

          {/* View/Edit Mode Toggle */}
          {onViewModeChange && (
            <div className="flex items-center gap-0.5 bg-muted/50 rounded-lg p-0.5 border border-border">
              <Button
                onClick={() => onViewModeChange('chat')}
                variant="ghost"
                size="sm"
                className={`h-8 px-3 text-sm font-medium transition-all ${isViewMode
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-transparent'
                  }`}
              >
                <Eye className="w-3.5 h-3.5 mr-1.5" />
                View
              </Button>
              <Button
                onClick={() => onViewModeChange('code')}
                variant="ghost"
                size="sm"
                className={`h-8 px-3 text-sm font-medium transition-all ${isEditMode
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-transparent'
                  }`}
              >
                <Pencil className="w-3.5 h-3.5 mr-1.5" />
                Edit
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {/* Revision Navigator - Always show for saved diagrams */}
          {showRevisionNavigator && (
            <RevisionNavigator
              currentVersion={currentRevisionVersion}
              latestVersion={latestRevisionVersion}
              totalRevisions={totalRevisions}
              isViewingLatest={isViewingLatest}
              onPrevious={() => onPreviousRevision?.()}
              onNext={() => onNextRevision?.()}
              onRevert={() => onRevertRevision?.()}
              isReverting={isReverting}
            />
          )}

          {/* Action Buttons */}
          {currentD2Code && (
            <>
              <Button
                onClick={onCopy}
                variant="ghost"
                size="icon"
                title="Copy D2 Code"
              >
                <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-600' : ''}`} />
              </Button>
              {compiledSvg && (
                <>
                  <ExportMenu
                    onExportSvg={onExportSvg}
                    onExportPng={onExportPng}
                  />
                  {onFullscreen && (
                    <Button
                      onClick={onFullscreen}
                      variant="ghost"
                      size="icon"
                      title="Fullscreen"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </Button>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
