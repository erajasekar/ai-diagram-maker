"use client";

import { Eye, Copy, Download, ChevronDown, FileImage, FileText } from "lucide-react";
import { ZoomControls } from './ZoomControls';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DiagramCanvasProps {
  compiledSvg: string;
  streamingD2Html: string;
  isStreamingD2: boolean;
  isAutoFixingError: boolean;
  compilationError: string;
  copySuccess: boolean;
  diagramContainerRef: React.RefObject<HTMLDivElement | null>;
  svgWrapperRef: React.RefObject<HTMLDivElement | null>;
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
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center max-w-md">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
              <div className="flex items-center justify-center mb-3">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-yellow-200 border-t-yellow-600"></div>
              </div>
              <h3 className="text-yellow-800 font-medium mb-2">Automatically fixing errors</h3>
              <p className="text-yellow-600 text-sm">I found a small problem and I&apos;m working on fixing it for you...</p>
            </div>
          </div>
        </div>
      );
    }

    if (compilationError) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center max-w-md">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h3 className="text-red-800 font-medium mb-2">Diagram compilation failed</h3>
              <p className="text-red-600 text-sm">{compilationError}</p>
            </div>
          </div>
        </div>
      );
    }

    if (isStreamingD2) {
      return (
        <div className="bg-white overflow-hidden" style={{ height: 'calc(100% - 2rem)' }}>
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
        <div className="bg-white overflow-hidden relative" style={{ height: 'calc(100% - 2rem)' }}>
          {/* SVG Container */}
          <div 
            ref={diagramContainerRef}
            className="svg-container"
            style={{
              flex: 1,
              overflow: 'visible',
              position: 'relative',
              background: 'white',
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'flex-start',
              height: 'calc(100% - 60px)',
              minHeight: '400px',
              padding: '20px'
            }}
            onDoubleClick={onFitToPage}
          >
            <div 
              ref={svgWrapperRef}
              className="svg-wrapper"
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
            
            {/* Zoom Controls */}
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
        <div className="text-center max-w-md space-y-6">
          <div>
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Eye className="w-8 h-8 text-blue-500" />
            </div>
            <h3 className="text-gray-900 font-medium mb-2">Ready to create your diagram!</h3>
            <p className="text-blue-600 text-xs font-medium">
              💬 Use the chat panel to get started →
            </p>
          </div>
          
          {/* Usage Example Card */}
          <div className="bg-blue-50 rounded-lg p-6 max-w-md mx-auto">
            <p className="text-blue-700 text-sm mb-4">
              Describe your software architecture, and I&apos;ll create a professional diagram for you.
            </p>
            <div className="text-left text-xs text-blue-600 space-y-1">
              <p>Try examples like:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>&quot;Create a diagram for user calling API which executes database query&quot;</li>
                <li>&quot;Create a simple diagram to explain binary search algorithm&quot;</li>
                <li>&quot;Create a diagram from uploaded image&quot;</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 bg-gray-50" style={{ height: 'calc(100vh - 73px)' }}>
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
}

export const DiagramCanvasHeader = ({
  currentD2Code,
  compiledSvg,
  copySuccess,
  onCopy,
  onExportSvg,
  onExportPng
}: DiagramCanvasHeaderProps) => {
  return (
    <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <h2 className="text-lg font-semibold text-gray-900">
          Diagram Canvas
        </h2>
      </div>
      <div className="flex items-center space-x-2">
        {/* Action Buttons */}
        {currentD2Code && (
          <>
            <button
              onClick={onCopy}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Copy D2 Code"
            >
              <Copy className={`w-4 h-4 ${copySuccess ? 'text-green-600' : 'text-gray-600'}`} />
            </button>
            {compiledSvg && (
              <div className="relative">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-1 border border-gray-200"
                      title="Export diagram"
                      onClick={() => console.log('Export button clicked')}
                    >
                      <Download className="w-4 h-4 text-gray-600" />
                      <ChevronDown className="w-3 h-3 text-gray-500" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-200 rounded-md shadow-lg p-1 z-50">
                    <DropdownMenuItem 
                      onClick={() => {
                        onExportSvg();
                      }} 
                      className="cursor-pointer flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-gray-100 rounded"
                    >
                      <FileText className="w-4 h-4" />
                      Export as SVG
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => {
                        onExportPng();
                      }} 
                      className="cursor-pointer flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-gray-100 rounded"
                    >
                      <FileImage className="w-4 h-4" />
                      Export as PNG
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
