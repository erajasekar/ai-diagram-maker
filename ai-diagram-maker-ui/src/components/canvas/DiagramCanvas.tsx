"use client";

import { Copy, Eye, Link2Off, Share2 } from "lucide-react";
import type { DiagramCanvasProps, DiagramCanvasHeaderProps } from './types';
import { ZoomControls } from './ZoomControls';
import { RevisionNavigator } from './RevisionNavigator';
import { SvgRenderer } from './SvgRenderer';
import { ExportMenu } from './ExportMenu';
import { DiagramCanvasToolbar } from './DiagramCanvasToolbar';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AutoFixAlert } from '@/components/ui/auto-fix-alert';
import { parseCompilationError, createAutoFixContext } from '@/lib/error-parser';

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
  canvasBackground,
  onFitToPage,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onElementClick,
  onIconClick,
  diagramType,
  selectedDiagramId,
  highlightTrigger,
  hoveredDiagramId,
  onElementHover,
  onAddChildNode,
  onConnectToNode,
}: DiagramCanvasProps) => {
  const renderCanvasContent = () => {
    if (isAutoFixingError) {
      return <AutoFixAlert state="fixing" />;
    }

    if (compilationError) {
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
        <div className="overflow-hidden relative" style={{ height: 'calc(100% - 2rem)', backgroundColor: canvasBackground }}>
          {/* SVG Container */}
          <SvgRenderer
            compiledSvg={compiledSvg}
            diagramContainerRef={diagramContainerRef}
            svgWrapperRef={svgWrapperRef}
            onDoubleClick={onFitToPage}
            onElementClick={onElementClick}
            onIconClick={onIconClick}
            canvasBackground={canvasBackground}
            diagramType={diagramType}
            selectedDiagramId={selectedDiagramId}
            highlightTrigger={highlightTrigger}
            hoveredDiagramId={hoveredDiagramId}
            onElementHover={onElementHover}
            onAddChildNode={onAddChildNode}
            onConnectToNode={onConnectToNode}
            zoomScale={zoomScale}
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
    >
      <div className="w-full h-full p-2 lg:p-4">
        {renderCanvasContent()}
      </div>
    </div>
  );
};

export const DiagramCanvasHeader = ({
  currentD2Code,
  compiledSvg,
  copySuccess,
  onCopy,
  onExportSvg,
  onExportPng,
  onExportDrawio,
  onFullscreen,
  onPublish,
  onUnpublish,
  isPublished = false,
  showRepublish = false,
  diagramTitle = 'New Diagram',
  showRevisionNavigator = false,
  currentRevisionVersion = 1,
  latestRevisionVersion = 1,
  totalRevisions = 0,
  isViewingLatest = true,
  onPreviousRevision,
  onNextRevision,
  onRevertRevision,
  isReverting = false,
  onFontSizeChange,
  colorTheme,
  diagramColorMode = 'light',
  onColorThemeApply,
  onDirectionChange,
  selectedLayoutEngine,
  onLayoutEngineChange,
  selectedLook,
  onLookChange,
}: DiagramCanvasHeaderProps) => {
  const showLookPicker = !!onLookChange;
  // Show the canvas toolbar when there is D2 code and at least one tool is available
  const showToolbar = !!currentD2Code && (
    (!!colorTheme && colorTheme !== 'none' && !!onColorThemeApply) ||
    !!onDirectionChange ||
    !!onLayoutEngineChange ||
    showLookPicker ||
    !!onFontSizeChange
  );

  return (
    <div className="bg-background border-b border-border p-2 lg:p-4">
      {/* Mobile/Tablet: Stack title and buttons vertically */}
      <div className="lg:hidden">
        <h2 className="text-sm font-semibold text-foreground mb-2 truncate">
          {diagramTitle}
        </h2>
        <div className="flex items-center justify-between gap-2">
          {/* Canvas Toolbar (color theme + direction + layout engine + font size) */}
          {showToolbar && (
            <DiagramCanvasToolbar
              colorTheme={colorTheme}
              diagramColorMode={diagramColorMode}
              onColorThemeApply={onColorThemeApply}
              currentD2Code={currentD2Code}
              onDirectionChange={onDirectionChange}
              selectedLayoutEngine={selectedLayoutEngine}
              onLayoutEngineChange={onLayoutEngineChange}
              selectedLook={selectedLook}
              onLookChange={onLookChange}
              onFontSizeChange={onFontSizeChange}
            />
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
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={onCopy}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                  >
                    <Copy className={`w-3.5 h-3.5 ${copySuccess ? 'text-green-600' : ''}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom"><p>Copy D2 code</p></TooltipContent>
              </Tooltip>
              {compiledSvg && isPublished && showRepublish && onPublish && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={() => onPublish()}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom"><p>Republish (update public image)</p></TooltipContent>
                </Tooltip>
              )}
              {compiledSvg && isPublished && onUnpublish && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={() => onUnpublish()}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                    >
                      <Link2Off className="w-3.5 h-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom"><p>Unpublish (remove public image link)</p></TooltipContent>
                </Tooltip>
              )}
              {compiledSvg && !isPublished && onPublish && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={() => onPublish()}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom"><p>Publish as public image link</p></TooltipContent>
                </Tooltip>
              )}
              {compiledSvg && (
                <>
                  <ExportMenu
                    onExportSvg={onExportSvg}
                    onExportPng={onExportPng}
                    onExportDrawio={onExportDrawio}
                  />
                  {onFullscreen && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          onClick={onFullscreen}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom"><p>View fullscreen</p></TooltipContent>
                    </Tooltip>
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
          <h2 className="text-lg font-semibold text-foreground truncate max-w-xs">
            {diagramTitle}
          </h2>

          {/* Canvas Toolbar (color theme + direction + layout engine + Look + font size) */}
          {showToolbar && (
            <DiagramCanvasToolbar
              colorTheme={colorTheme}
              diagramColorMode={diagramColorMode}
              onColorThemeApply={onColorThemeApply}
              currentD2Code={currentD2Code}
              onDirectionChange={onDirectionChange}
              selectedLayoutEngine={selectedLayoutEngine}
              onLayoutEngineChange={onLayoutEngineChange}
              selectedLook={selectedLook}
              onLookChange={onLookChange}
              onFontSizeChange={onFontSizeChange}
            />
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
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={onCopy}
                    variant="ghost"
                    size="icon"
                  >
                    <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-600' : ''}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom"><p>Copy D2 code</p></TooltipContent>
              </Tooltip>
              {compiledSvg && isPublished && showRepublish && onPublish && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button onClick={() => onPublish()} variant="ghost" size="icon">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom"><p>Republish (update public image)</p></TooltipContent>
                </Tooltip>
              )}
              {compiledSvg && isPublished && onUnpublish && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button onClick={() => onUnpublish()} variant="ghost" size="icon">
                      <Link2Off className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom"><p>Unpublish (remove public image link)</p></TooltipContent>
                </Tooltip>
              )}
              {compiledSvg && !isPublished && onPublish && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button onClick={() => onPublish()} variant="ghost" size="icon">
                      <Share2 className="w-4 h-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom"><p>Publish as public image link</p></TooltipContent>
                </Tooltip>
              )}
              {compiledSvg && (
                <>
                  <ExportMenu
                    onExportSvg={onExportSvg}
                    onExportPng={onExportPng}
                    onExportDrawio={onExportDrawio}
                  />
                  {onFullscreen && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          onClick={onFullscreen}
                          variant="ghost"
                          size="icon"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom"><p>View fullscreen</p></TooltipContent>
                    </Tooltip>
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
