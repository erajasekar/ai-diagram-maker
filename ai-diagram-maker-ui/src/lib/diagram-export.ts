/**
 * Diagram Export Utilities
 * 
 * This module provides utilities for exporting diagrams in various formats,
 * including SVG and PNG with both client-side and server-side implementations.
 */

/**
 * Aspect ratio options for PNG export
 */
export type AspectRatio = 'original' | '1:1' | '4:3' | '16:9' | 'a4-landscape' | 'a4-portrait';

/**
 * Aspect ratio configuration
 */
export interface AspectRatioConfig {
  value: AspectRatio;
  label: string;
  ratio: number | null; // null for original size
}

/**
 * Available aspect ratios for PNG export
 * A4 paper size: 210mm x 297mm (aspect ratio ~1.414)
 */
export const ASPECT_RATIOS: AspectRatioConfig[] = [
  { value: 'original', label: 'Original Size', ratio: null },
  { value: '1:1', label: '1:1 (Square)', ratio: 1 },
  { value: '4:3', label: '4:3 (Standard)', ratio: 4 / 3 },
  { value: '16:9', label: '16:9 (Widescreen)', ratio: 16 / 9 },
  { value: 'a4-landscape', label: 'A4 Landscape', ratio: 297 / 210 }, // ~1.414
  { value: 'a4-portrait', label: 'A4 Portrait', ratio: 210 / 297 }, // ~0.707
];

/**
 * Sanitizes a filename by removing invalid characters and ensuring it's safe for download
 */
export const sanitizeFilename = (filename: string): string => {
  return filename
    .replace(/[<>:"/\\|?*]/g, '') // Remove invalid filename characters
    .replace(/\s+/g, '_') // Replace spaces with underscores
    .trim()
    .substring(0, 100) // Limit length to prevent issues
    || 'diagram'; // Fallback if empty
};

/**
 * Generates a filename for diagram export based on title and format
 */
export const generateExportFilename = (title: string, format: 'svg' | 'png'): string => {
  const sanitizedTitle = sanitizeFilename(title);
  const timestamp = Date.now();
  
  // If title is empty or just whitespace, use timestamp
  if (!sanitizedTitle || sanitizedTitle === 'diagram') {
    return `diagram-${timestamp}.${format}`;
  }
  
  return `${sanitizedTitle}.${format}`;
};

/**
 * Exports SVG content as an SVG file
 */
export const exportSvg = (svgContent: string, filename?: string): void => {
  if (!svgContent) {
    throw new Error('No SVG content provided for export');
  }

  const finalFilename = filename || `diagram-${Date.now()}.svg`;
  
  const blob = new Blob([svgContent], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  link.download = finalFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
};

/**
 * Client-side PNG export using canvas
 * Works well for simple diagrams but may fail for complex ones due to security restrictions
 * 
 * @param svgContent - The SVG content to export
 * @param filename - The filename for the exported PNG
 * @param aspectRatio - The aspect ratio for the output (default: 'original')
 */
export const exportPngClientSide = async (
  svgContent: string, 
  filename: string,
  aspectRatio: AspectRatio = 'original'
): Promise<void> => {
  // Create a hidden container for SVG to avoid DOM interference
  const tempContainer = document.createElement('div');
  tempContainer.style.position = 'absolute';
  tempContainer.style.left = '-9999px';
  tempContainer.style.visibility = 'hidden';
  document.body.appendChild(tempContainer);

  try {
    // Insert SVG into hidden container
    tempContainer.innerHTML = svgContent;
    const svgElement = tempContainer.querySelector('svg');

    if (!svgElement) {
      throw new Error('Invalid SVG content - no SVG element found');
    }

    // Get device pixel ratio for high-DPI displays
    const devicePixelRatio = window.devicePixelRatio || 1;
    const scaleFactor = Math.max(devicePixelRatio, 2); // Minimum 2x for crisp images

    // Get original SVG dimensions with multiple fallback strategies
    let originalSvgWidth: number, originalSvgHeight: number;

    if (svgElement.width?.baseVal?.value && svgElement.height?.baseVal?.value) {
      originalSvgWidth = svgElement.width.baseVal.value;
      originalSvgHeight = svgElement.height.baseVal.value;
    } else if (svgElement.viewBox?.baseVal) {
      originalSvgWidth = svgElement.viewBox.baseVal.width;
      originalSvgHeight = svgElement.viewBox.baseVal.height;
    } else {
      // Fallback: get computed dimensions
      const rect = svgElement.getBoundingClientRect();
      originalSvgWidth = rect.width || 800;
      originalSvgHeight = rect.height || 600;
    }

    // Calculate canvas dimensions and SVG scaling based on aspect ratio
    let canvasWidth: number, canvasHeight: number, scaledSvgWidth: number, scaledSvgHeight: number;
    const aspectRatioConfig = ASPECT_RATIOS.find(r => r.value === aspectRatio);

    if (aspectRatioConfig?.ratio) {
      // Use aspect ratio - ensure entire SVG fits within the target ratio
      const targetRatio = aspectRatioConfig.ratio;

      // Maintain a reasonable canvas size (minimum 400px on smaller dimension)
      const minDimension = 400;
      const maxDimension = Math.max(originalSvgWidth, originalSvgHeight, 800);

      if (targetRatio > 1) {
        // Landscape ratio
        canvasWidth = maxDimension;
        canvasHeight = maxDimension / targetRatio;
        if (canvasHeight < minDimension) {
          canvasHeight = minDimension;
          canvasWidth = minDimension * targetRatio;
        }
      } else {
        // Portrait ratio
        canvasHeight = maxDimension;
        canvasWidth = maxDimension * targetRatio;
        if (canvasWidth < minDimension) {
          canvasWidth = minDimension;
          canvasHeight = minDimension / targetRatio;
        }
      }

      // Calculate how to fit the SVG within the canvas (contain behavior)
      const scaleX = canvasWidth / originalSvgWidth;
      const scaleY = canvasHeight / originalSvgHeight;
      const scale = Math.min(scaleX, scaleY); // Use smaller scale to ensure it fits

      scaledSvgWidth = originalSvgWidth * scale;
      scaledSvgHeight = originalSvgHeight * scale;
    } else {
      // Original size
      canvasWidth = originalSvgWidth;
      canvasHeight = originalSvgHeight;
      scaledSvgWidth = originalSvgWidth;
      scaledSvgHeight = originalSvgHeight;
    }

    // Create canvas with high resolution
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('Failed to get canvas context');
    }

    // Set canvas size with high resolution
    const outputWidth = canvasWidth * scaleFactor;
    const outputHeight = canvasHeight * scaleFactor;

    canvas.width = outputWidth;
    canvas.height = outputHeight;

    // Scale the context to match the device pixel ratio
    ctx.scale(scaleFactor, scaleFactor);

    // Enable high-quality rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Fill white background
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Ensure SVG has proper namespace
    let processedSvgData = new XMLSerializer().serializeToString(svgElement);
    if (!processedSvgData.includes('xmlns="http://www.w3.org/2000/svg"')) {
      processedSvgData = processedSvgData.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    // Create data URL with Base64 encoding (more reliable than blob URL)
    const dataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(processedSvgData)));

    // Load and draw the image
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      
      img.onload = function () {
        try {
          // Calculate positioning to center the SVG in the canvas
          const x = (canvasWidth - scaledSvgWidth) / 2;
          const y = (canvasHeight - scaledSvgHeight) / 2;

          // Draw image centered in the canvas
          ctx.drawImage(img, x, y, scaledSvgWidth, scaledSvgHeight);

          // Convert to PNG with high quality using toBlob (more reliable than toDataURL)
          canvas.toBlob(function (blob) {
            if (!blob) {
              reject(new Error('Failed to create PNG blob'));
              return;
            }

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = filename;
            link.href = url;
            link.click();
            URL.revokeObjectURL(url);

            console.log(`PNG generated: ${outputWidth}x${outputHeight} pixels (${scaleFactor}x scale) - ${aspectRatioConfig?.label || 'Original Size'}`);
            resolve();
          }, 'image/png', 1.0); // Maximum quality
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = function () {
        reject(new Error('Failed to load SVG as image'));
      };

      img.crossOrigin = 'anonymous';
      img.src = dataUrl;
    });
  } finally {
    // Clean up
    document.body.removeChild(tempContainer);
  }
};

/**
 * Server-side PNG export using D2 MCP server
 * More reliable and optimized for D2 diagrams
 */
export const exportPngServerSide = async (d2Code: string, filename: string): Promise<void> => {
  const response = await fetch('/api/export-png', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      d2Code,
      filename,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Server-side export failed: ${response.statusText}`);
  }

  // Create download link from the response blob
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Smart PNG export that tries client-side first, then falls back to MCP server
 * Provides optimal performance with reliable fallback
 * 
 * @param svgContent - The SVG content to export
 * @param d2Code - The D2 code for server-side fallback
 * @param filename - Optional filename for the export
 * @param aspectRatio - The aspect ratio for the output (default: 'original')
 */
export const exportPng = async (
  svgContent: string, 
  d2Code: string, 
  filename?: string,
  aspectRatio: AspectRatio = 'original'
): Promise<void> => {
  if (!svgContent && !d2Code) {
    throw new Error('Either SVG content or D2 code must be provided for export');
  }

  const finalFilename = filename || `diagram-${Date.now()}.png`;

  // Quick heuristic: if SVG is small and simple, try client-side first
  //const shouldTryClientFirst = svgContent && svgContent.length < 50000 && !svgContent.includes('foreignObject');
  const shouldTryClientFirst = true;
  try {
    if (svgContent) {
      console.log('🖼️ Attempting client-side PNG export...');
      // First, try client-side canvas approach for simple diagrams
      await exportPngClientSide(svgContent, finalFilename, aspectRatio);
      console.log('✅ Client-side PNG export successful');
    } else if (d2Code) {
      console.log('🖼️ Using MCP server for PNG export (complex diagram or no SVG)...');
      // For complex diagrams or when no SVG is available, use MCP server
      await exportPngServerSide(d2Code, finalFilename);
      console.log('✅ MCP server PNG export successful');
    } else {
      throw new Error('No suitable export method available');
    }
  } catch (error) {
    console.warn("Initial PNG export failed, trying fallback:", error);
    
    try {
      // Fallback to the other method
      if (shouldTryClientFirst && svgContent && d2Code) {
        console.log('🔄 Falling back to MCP server export...');
        await exportPngServerSide(d2Code, finalFilename);
        console.log('✅ Fallback MCP server export successful');
      } else if (!shouldTryClientFirst && svgContent) {
        console.log('🔄 Falling back to client-side export...');
        await exportPngClientSide(svgContent, finalFilename, aspectRatio);
        console.log('✅ Fallback client-side export successful');
      } else {
        throw error; // Re-throw if no fallback is possible
      }
    } catch (fallbackError) {
      console.error("Both PNG export methods failed:", fallbackError);
      throw new Error("Failed to export PNG using both client-side and server-side methods");
    }
  }
};

/**
 * Export options interface
 */
export interface ExportOptions {
  title?: string;
  format: 'svg' | 'png';
  customFilename?: string;
  aspectRatio?: AspectRatio;
}

/**
 * Main export function that handles both SVG and PNG exports
 * For SVG: requires svgContent
 * For PNG: requires both svgContent and d2Code for optimal fallback strategy
 */
export const exportDiagram = async (
  svgContent: string,
  options: ExportOptions,
  d2Code?: string
): Promise<void> => {
  const { title = '', format, customFilename, aspectRatio = 'original' } = options;
  
  const filename = customFilename || generateExportFilename(title, format);
  
  if (format === 'svg') {
    if (!svgContent) {
      throw new Error('SVG export requires SVG content');
    }
    exportSvg(svgContent, filename);
  } else if (format === 'png') {
    if (!svgContent && !d2Code) {
      throw new Error('PNG export requires either SVG content or D2 code');
    }
    await exportPng(svgContent, d2Code || '', filename, aspectRatio);
  } else {
    throw new Error(`Unsupported export format: ${format}`);
  }
};
