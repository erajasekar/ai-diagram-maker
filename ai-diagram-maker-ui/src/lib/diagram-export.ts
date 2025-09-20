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
 * Server-side PNG export fallback
 * More reliable for complex diagrams but requires server processing
 */
export const exportPngServerSide = async (svgContent: string, filename: string): Promise<void> => {
  const response = await fetch('/api/export-png', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      svgContent,
      filename,
    }),
  });

  if (!response.ok) {
    throw new Error(`Server-side export failed: ${response.statusText}`);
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
 * Smart PNG export that tries client-side first for simple diagrams,
 * then falls back to server-side for complex ones
 */
export const exportPng = async (svgContent: string, filename?: string): Promise<void> => {
  if (!svgContent) {
    throw new Error('No SVG content provided for export');
  }

  const finalFilename = filename || `diagram-${Date.now()}.png`;

  // Quick heuristic: if SVG is small and simple, try client-side first
  const shouldTryClientFirst = svgContent.length < 50000 && !svgContent.includes('foreignObject');

  try {
    if (shouldTryClientFirst) {
      // First, try client-side canvas approach for simple diagrams
      await exportPngClientSide(svgContent, finalFilename);
    } else {
      // For complex diagrams, go directly to server-side
      await exportPngServerSide(svgContent, finalFilename);
    }
  } catch (error) {
    console.warn("Initial PNG export failed, trying fallback:", error);
    
    try {
      // Fallback to the other method
      if (shouldTryClientFirst) {
        await exportPngServerSide(svgContent, finalFilename);
      } else {
        await exportPngClientSide(svgContent, finalFilename);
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
 */
export const exportDiagram = async (svgContent: string, options: ExportOptions): Promise<void> => {
  const { title = '', format, customFilename } = options;
  
  const filename = customFilename || generateExportFilename(title, format);
  
  if (format === 'svg') {
    exportSvg(svgContent, filename);
  } else if (format === 'png') {
    await exportPng(svgContent, filename);
  } else {
    throw new Error(`Unsupported export format: ${format}`);
  }
};
