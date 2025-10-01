"use client";

import { Copy, Download, ChevronDown, FileImage, FileText } from "lucide-react";
import { ZoomControls } from './ZoomControls';
import { RevisionNavigator } from './RevisionNavigator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from '@/components/ui/button';
import { AutoFixAlert } from '@/components/ui/auto-fix-alert';
import { parseCompilationError, createAutoFixContext } from '@/lib/error-parser';

interface DiagramCanvasProps {
  compiledSvg: string;
  streamingD2Html: string;
  isStreamingD2: boolean;
  isAutoFixingError: boolean;
  compilationError: string;
  copySuccess: boolean;
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  zoomScale: number;
  isDragging: boolean;
  onCopy: () => void;
  onStartDrag: (e: React.MouseEvent | React.TouchEvent) => void;
  onFitToPage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
}

export const DiagramCanvas = ({
  compiledSvg,
  streamingD2Html,
  isStreamingD2,
  isAutoFixingError,
  compilationError,
  diagramContainerRef,
  svgWrapperRef,
  canvasRef,
  zoomScale,
  isDragging,
  onStartDrag,
  onFitToPage,
  onZoomIn,
  onZoomOut,
  onResetZoom
}: DiagramCanvasProps) => {
  const renderCanvasContent = () => {
    if (isAutoFixingError) {
      return <AutoFixAlert state="fixing" />;
    }

    if (compilationError) {
      // Parse the error message into structured details
      // For auto-fix failures, the compilationError contains the full message
      // For regular errors, it contains the detailed error from D2 compiler
      const autoFixContext = createAutoFixContext(compilationError);
      
      let errorDetails;
      if (autoFixContext.isAutoFixFailure) {
        // Extract the original error from the auto-fix message
        const originalError = compilationError.match(/Original error: (.+)$/)?.[1] || compilationError;
        errorDetails = parseCompilationError(originalError, compilationError);
      } else {
        // For regular compilation errors, the compilationError already contains the detailed info
        errorDetails = parseCompilationError(compilationError);
      }
      
      // Check if this is an auto-fix failure
      if (autoFixContext.isAutoFixFailure) {
        return (
          <AutoFixAlert 
            state="failed" 
            errorDetails={errorDetails}
            autoFixContext={autoFixContext}
          />
        );
      }
      
      // Regular compilation error - use the improved AutoFixAlert for consistency
      return (
        <AutoFixAlert 
          state="failed" 
          errorDetails={errorDetails}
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
          <div 
            ref={diagramContainerRef}
            className="svg-container bg-muted/30"
            style={{
              flex: 1,
              overflow: 'visible',
              position: 'relative',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'flex-start',
              height: '100%',
              minHeight: '400px',
              padding: '20px'
            }}
            onDoubleClick={onFitToPage}
          >
            <div 
              ref={svgWrapperRef}
              className="svg-wrapper bg-background"
              style={{
                transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: isDragging ? 'grabbing' : 'grab',
                transformOrigin: 'top left',
                width: 'fit-content',
                height: 'fit-content'
              }}
              onMouseDown={onStartDrag}
              onTouchStart={onStartDrag}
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
                        `<svg$1 width="${width}" height="${height}" style="display: block; max-width: none; max-height: none;">`
                      );
                    } else {
                      modifiedSvg = modifiedSvg.replace(
                        /<svg([^>]*)>/,
                        '<svg$1 style="display: block; max-width: none; max-height: none;">'
                      );
                    }
                    return modifiedSvg;
                  })()
                }}
              />
            </div>
            
            {/* Zoom Controls positioned at bottom-right of canvas */}
            <ZoomControls
              zoomScale={zoomScale}
              onZoomIn={onZoomIn}
              onZoomOut={onZoomOut}
              onFitToPage={onFitToPage}
              onResetZoom={onResetZoom}
            />
          </div>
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
      className="flex-1 bg-muted/30" 
      style={{ height: 'calc(100vh - 73px)' }}
      tabIndex={0}
      onMouseDown={onStartDrag}
      onTouchStart={onStartDrag}
    >
      <div className="w-full h-full p-4">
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
  onExportPng: () => Promise<void>;
  // Workspace info
  workspaceName?: string;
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
  workspaceName,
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
  return (
    <div className="bg-background border-b border-border p-4 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          {workspaceName && (
            <>
              <span className="text-muted-foreground font-normal">{workspaceName}</span>
              <span className="text-muted-foreground">›</span>
            </>
          )}
          <span>Diagram Canvas</span>
        </h2>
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
          </>
        )}
      </div>
    </div>
  );
};
