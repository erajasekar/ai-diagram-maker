/**
 * Diagram Export Utilities
 * 
 * This module provides utilities for exporting diagrams in various formats,
 * including SVG and PNG with both client-side and server-side implementations.
 */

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
 */
export const exportPngClientSide = async (svgContent: string, filename: string): Promise<void> => {
  // Find the SVG element in the DOM
  const svgEl = document.querySelector(".svg-wrapper svg") as SVGElement;
  if (!svgEl) {
    throw new Error("No SVG element found to export");
  }

  // Get viewBox dimensions
  const viewBox = svgEl.getAttribute("viewBox");
  if (!viewBox) {
    throw new Error("SVG element has no viewBox attribute");
  }

  const viewBoxValues = viewBox.split(" ");
  const width = parseFloat(viewBoxValues[2]) * window.devicePixelRatio;
  const height = parseFloat(viewBoxValues[3]) * window.devicePixelRatio;

  // Create blob from SVG
  const blob = new Blob([new XMLSerializer().serializeToString(svgEl)], {
    type: "image/svg+xml",
  });
  const encoded = URL.createObjectURL(blob);

  try {
    // Create image element to load SVG
    const tempImg = new Image();
    const loadImage = (): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        tempImg.onload = () => resolve(tempImg);
        tempImg.onerror = () => reject(new Error("Failed to load SVG as image"));
        tempImg.src = encoded;
      });
    };

    const img = await loadImage();

    // Create canvas and draw image
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    
    if (!ctx) {
      throw new Error("Failed to get canvas context");
    }

    // Set white background
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw the image
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    
    // Convert to PNG and download - this may throw SecurityError for tainted canvas
    const pngData = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = pngData;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    // Clean up
    URL.revokeObjectURL(encoded);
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
 */
export const exportPng = async (svgContent: string, d2Code: string, filename?: string): Promise<void> => {
  if (!svgContent && !d2Code) {
    throw new Error('Either SVG content or D2 code must be provided for export');
  }

  const finalFilename = filename || `diagram-${Date.now()}.png`;

  // Quick heuristic: if SVG is small and simple, try client-side first
  const shouldTryClientFirst = svgContent && svgContent.length < 50000 && !svgContent.includes('foreignObject');

  try {
    if (shouldTryClientFirst && svgContent) {
      console.log('🖼️ Attempting client-side PNG export...');
      // First, try client-side canvas approach for simple diagrams
      await exportPngClientSide(svgContent, finalFilename);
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
        await exportPngClientSide(svgContent, finalFilename);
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
  const { title = '', format, customFilename } = options;
  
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
    await exportPng(svgContent, d2Code || '', filename);
  } else {
    throw new Error(`Unsupported export format: ${format}`);
  }
};
