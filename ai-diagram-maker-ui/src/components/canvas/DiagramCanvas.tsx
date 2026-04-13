"use client";

import { Copy, Eye } from "lucide-react";
import type { DiagramCanvasProps, DiagramCanvasHeaderProps } from './types';
import { ZoomControls } from './ZoomControls';
import { RevisionNavigator } from './RevisionNavigator';
import { SvgRenderer } from './SvgRenderer';
import { ExportMenu } from './ExportMenu';
import { DiagramCanvasToolbar } from './DiagramCanvasToolbar';
import { PublishControl } from './PublishControl';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AutoFixAlert } from '@/components/ui/auto-fix-alert';
import { parseCompilationError, createAutoFixContext } from '@/lib/error-parser';
import {
  DIAGRAM_CANVAS_CONTENT_AREA_HEIGHT_CLASS,
  DIAGRAM_CANVAS_OUTER_SCROLL_HEIGHT_CLASS,
} from '@/lib/constants/diagram-page-layout';
import { cn } from '@/lib/utils';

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
        <div
          className={cn(
            "overflow-hidden bg-background",
            DIAGRAM_CANVAS_CONTENT_AREA_HEIGHT_CLASS
          )}
        >
          <div className="w-full h-full overflow-auto p-4">
            {streamingD2Html && (
              <div
                className="streaming-d2-content block w-full h-auto overflow-visible"
                dangerouslySetInnerHTML={{ __html: typeof streamingD2Html === 'string' ? streamingD2Html : '' }}
              />
            )}
          </div>
        </div>
      );
    }

    if (compiledSvg) {
      return (
        <div
          className={cn(
            "relative overflow-hidden",
            DIAGRAM_CANVAS_CONTENT_AREA_HEIGHT_CLASS
          )}
          style={
            canvasBackground ? { backgroundColor: canvasBackground } : undefined
          }
        >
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
      className={cn(
        "flex-1 overflow-auto bg-muted/30",
        DIAGRAM_CANVAS_OUTER_SCROLL_HEIGHT_CLASS
      )}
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
  onExportPdf,
  onExportDrawio,
  onExportMermaid,
  onFullscreen,
  onPublish,
  onUnpublish,
  isPublished = false,
  showRepublish = false,
  publishAspectRatio = null,
  onPublishAspectRatioChange,
  publishedUrl = null,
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
  onboardingTourAnchors = false,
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
  // Toolbar: normal when there is code; during empty-diagram tour, mount anchors for coach marks.
  const showToolbar =
    (!!currentD2Code || onboardingTourAnchors) &&
    ((!!colorTheme && colorTheme !== "none" && !!onColorThemeApply) ||
      !!onDirectionChange ||
      !!onLayoutEngineChange ||
      showLookPicker ||
      !!onFontSizeChange);

  const showCanvasHeaderActions = !!currentD2Code || onboardingTourAnchors;
  const exportTourTriggerDisabled = onboardingTourAnchors && !compiledSvg;
  const publishOnboardingPlaceholder = onboardingTourAnchors && !compiledSvg;
  const revisionTourPlaceholder =
    onboardingTourAnchors && !showRevisionNavigator;
  const showRevisionNavUi = showRevisionNavigator || revisionTourPlaceholder;
  const fullscreenTourDisabled = onboardingTourAnchors && !compiledSvg;

  const revisionNavProps = revisionTourPlaceholder
    ? {
        currentVersion: 1,
        latestVersion: 1,
        totalRevisions: 1,
        isViewingLatest: true as const,
        onPrevious: () => {},
        onNext: () => {},
        onRevert: () => {},
        isReverting: false,
      }
    : {
        currentVersion: currentRevisionVersion ?? 1,
        latestVersion: latestRevisionVersion ?? 1,
        totalRevisions: totalRevisions ?? 0,
        isViewingLatest: isViewingLatest ?? true,
        onPrevious: () => onPreviousRevision?.(),
        onNext: () => onNextRevision?.(),
        onRevert: () => onRevertRevision?.(),
        isReverting,
      };

  const renderPublishControl = (opts: {
    buttonClassName?: string;
    iconClassName?: string;
    onboardingLayout?: "mobile" | "desktop";
  }) => (
    <PublishControl
      compiledSvg={compiledSvg}
      isPublished={isPublished}
      showRepublish={showRepublish}
      publishAspectRatio={publishAspectRatio}
      publishedUrl={publishedUrl}
      onPublishAspectRatioChange={onPublishAspectRatioChange}
      onPublish={onPublish}
      onUnpublish={onUnpublish}
      buttonClassName={opts.buttonClassName}
      iconClassName={opts.iconClassName}
      onboardingLayout={opts.onboardingLayout}
      onboardingPlaceholder={publishOnboardingPlaceholder}
    />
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
              onboardingLayout="mobile"
            />
          )}

          {/* Revision Navigator (placeholder during tour when diagram not saved yet) */}
          {showRevisionNavUi && (
            <RevisionNavigator
              coachMarkId="onboarding-revision-navigator-mobile"
              {...revisionNavProps}
            />
          )}

          <div className="flex items-center space-x-1 ml-auto shrink-0">
          {/* Action Buttons */}
          {showCanvasHeaderActions && (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={onCopy}
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    disabled={!currentD2Code}
                  >
                    <Copy className={`w-3.5 h-3.5 ${copySuccess ? 'text-green-600' : ''}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom"><p>Copy D2 code</p></TooltipContent>
              </Tooltip>
              {renderPublishControl({
                buttonClassName: "h-8 w-8",
                iconClassName: "w-3.5 h-3.5",
                onboardingLayout: "mobile",
              })}
              {(compiledSvg || onboardingTourAnchors) && (
                <>
                  <ExportMenu
                    onExportSvg={onExportSvg}
                    onExportPng={onExportPng}
                    onExportPdf={onExportPdf}
                    onExportDrawio={onExportDrawio}
                    onExportMermaid={onExportMermaid}
                    onboardingLayout="mobile"
                    triggerDisabled={exportTourTriggerDisabled}
                  />
                  {onFullscreen && (compiledSvg || onboardingTourAnchors) && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          id="onboarding-fullscreen-mobile"
                          onClick={onFullscreen}
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={fullscreenTourDisabled}
                        >
                          <Eye className="w-3.5 h-3.5" />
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
              onboardingLayout="desktop"
            />
          )}
        </div>
        <div className="flex items-center space-x-2">
          {/* Revision Navigator - Always show for saved diagrams (or tour placeholder) */}
          {showRevisionNavUi && (
            <RevisionNavigator
              coachMarkId="onboarding-revision-navigator-desktop"
              {...revisionNavProps}
            />
          )}

          {/* Action Buttons */}
          {showCanvasHeaderActions && (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    onClick={onCopy}
                    variant="ghost"
                    size="icon"
                    disabled={!currentD2Code}
                  >
                    <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-600' : ''}`} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom"><p>Copy D2 code</p></TooltipContent>
              </Tooltip>
              {renderPublishControl({
                iconClassName: "w-4 h-4",
                onboardingLayout: "desktop",
              })}
              {(compiledSvg || onboardingTourAnchors) && (
                <>
                  <ExportMenu
                    onExportSvg={onExportSvg}
                    onExportPng={onExportPng}
                    onExportPdf={onExportPdf}
                    onExportDrawio={onExportDrawio}
                    onExportMermaid={onExportMermaid}
                    onboardingLayout="desktop"
                    triggerDisabled={exportTourTriggerDisabled}
                  />
                  {onFullscreen && (compiledSvg || onboardingTourAnchors) && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          id="onboarding-fullscreen-desktop"
                          onClick={onFullscreen}
                          variant="ghost"
                          size="icon"
                          disabled={fullscreenTourDisabled}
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
