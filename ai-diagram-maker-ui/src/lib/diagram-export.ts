/**
 * Diagram Export Utilities
 * 
 * This module provides utilities for exporting diagrams in various formats,
 * including SVG, PNG, and Draw.io with both client-side and server-side implementations.
 */

import type { D2Diagram } from '@/types/drawio';
import { convertD2ToDrawio } from '@/lib/converters/d2-to-drawio';
import { inlineExternalImagesInSvg } from '@/lib/export/svg-image-inlining';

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
 * Generates a filename for diagram export based on title and extension
 */
export const generateExportFilename = (title: string, extension: string): string => {
  const sanitizedTitle = sanitizeFilename(title);
  const timestamp = Date.now();

  // If title is empty or just whitespace, use timestamp
  if (!sanitizedTitle || sanitizedTitle === 'diagram') {
    return `diagram-${timestamp}.${extension}`;
  }

  return `${sanitizedTitle}.${extension}`;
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

    // Inline any external <image> references (icons) as data URIs to avoid
    // broken icons / CORS issues when rasterizing SVG to canvas.
    await inlineExternalImagesInSvg(svgElement as SVGSVGElement);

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

const DEFAULT_PUBLISH_MAX_WIDTH = 2000;

/**
 * Renders SVG to a PNG Blob suitable for publishing (e.g. to /api/diagrams/publish).
 * Caps width at maxWidth to keep file size reasonable; aspect ratio preserved.
 *
 * @param svgContent - The SVG content to render
 * @param maxWidth - Maximum width in pixels (default 2000)
 * @returns Promise resolving to a PNG Blob
 */
export const getPngBlobForPublish = async (
  svgContent: string,
  maxWidth: number = DEFAULT_PUBLISH_MAX_WIDTH,
  aspectRatio: AspectRatio = 'original'
): Promise<Blob> => {
  const tempContainer = document.createElement('div');
  tempContainer.style.position = 'absolute';
  tempContainer.style.left = '-9999px';
  tempContainer.style.visibility = 'hidden';
  document.body.appendChild(tempContainer);

  try {
    tempContainer.innerHTML = svgContent;
    const svgElement = tempContainer.querySelector('svg');
    if (!svgElement) {
      throw new Error('Invalid SVG content - no SVG element found');
    }

    await inlineExternalImagesInSvg(svgElement as SVGSVGElement);

    let width: number, height: number;
    if (svgElement.width?.baseVal?.value && svgElement.height?.baseVal?.value) {
      width = svgElement.width.baseVal.value;
      height = svgElement.height.baseVal.value;
    } else if (svgElement.viewBox?.baseVal) {
      width = svgElement.viewBox.baseVal.width;
      height = svgElement.viewBox.baseVal.height;
    } else {
      const rect = svgElement.getBoundingClientRect();
      width = rect.width || 800;
      height = rect.height || 600;
    }

    // Compute canvas dimensions with optional aspect ratio (contain behavior)
    const aspectRatioConfig = ASPECT_RATIOS.find(r => r.value === aspectRatio);
    let canvasWidth: number;
    let canvasHeight: number;
    let drawWidth: number;
    let drawHeight: number;

    if (aspectRatioConfig?.ratio) {
      const targetRatio = aspectRatioConfig.ratio;
      const base = Math.max(width, height, 800);
      if (targetRatio > 1) {
        canvasWidth = base;
        canvasHeight = base / targetRatio;
      } else {
        canvasHeight = base;
        canvasWidth = base * targetRatio;
      }
      const scaleX = canvasWidth / width;
      const scaleY = canvasHeight / height;
      const contain = Math.min(scaleX, scaleY);
      drawWidth = width * contain;
      drawHeight = height * contain;
    } else {
      canvasWidth = width;
      canvasHeight = height;
      drawWidth = width;
      drawHeight = height;
    }

    // Cap output size for publish
    const scale = Math.min(1, maxWidth / canvasWidth);
    canvasWidth = Math.round(canvasWidth * scale);
    canvasHeight = Math.round(canvasHeight * scale);
    drawWidth = Math.round(drawWidth * scale);
    drawHeight = Math.round(drawHeight * scale);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get canvas context');

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    let processedSvgData = new XMLSerializer().serializeToString(svgElement);
    if (!processedSvgData.includes('xmlns="http://www.w3.org/2000/svg"')) {
      processedSvgData = processedSvgData.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const dataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(processedSvgData)));

    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const x = Math.round((canvasWidth - drawWidth) / 2);
        const y = Math.round((canvasHeight - drawHeight) / 2);
        ctx.drawImage(img, x, y, drawWidth, drawHeight);
        resolve();
      };
      img.onerror = () => reject(new Error('Failed to load SVG as image'));
      img.crossOrigin = 'anonymous';
      img.src = dataUrl;
    });

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
        'image/png',
        1.0
      );
    });
  } finally {
    document.body.removeChild(tempContainer);
  }
};

/**
 * PNG export using client-side canvas rendering
 * Provides high-quality PNG export with customizable aspect ratios
 * 
 * @param svgContent - The SVG content to export
 * @param filename - Optional filename for the export
 * @param aspectRatio - The aspect ratio for the output (default: 'original')
 */
export const exportPng = async (
  svgContent: string,
  filename?: string,
  aspectRatio: AspectRatio = 'original'
): Promise<void> => {
  if (!svgContent) {
    throw new Error('SVG content is required for PNG export');
  }

  const finalFilename = filename || `diagram-${Date.now()}.png`;

  console.log('🖼️ Exporting PNG client-side...');
  await exportPngClientSide(svgContent, finalFilename, aspectRatio);
  console.log('✅ PNG export successful');
};

/**
 * Draw.io export using D2 compiled diagram JSON
 * Converts D2 diagram structure to Draw.io XML format (mxGraphModel)
 * 
 * @param d2Diagram - The compiled D2 diagram JSON structure
 * @param filename - Optional filename for the export
 */
export const exportDrawio = (
  d2Diagram: D2Diagram | null | undefined,
  filename?: string
): void => {
  if (!d2Diagram) {
    throw new Error('D2 diagram data is required for Draw.io export');
  }

  console.log('🎨 Converting D2 diagram to Draw.io format...');

  try {
    // Convert D2 JSON to Draw.io XML
    const drawioXml = convertD2ToDrawio(d2Diagram);

    const finalFilename = filename || `diagram-${Date.now()}.drawio.xml`;

    // Create and download the file
    const blob = new Blob([drawioXml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = finalFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    console.log('✅ Draw.io export successful');
  } catch (error) {
    console.error('❌ Draw.io export failed:', error);
    throw new Error(`Failed to export Draw.io: ${error instanceof Error ? error.message : String(error)}`);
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
 * All exports are handled client-side for optimal performance
 */
export const exportDiagram = async (
  svgContent: string,
  options: ExportOptions
): Promise<void> => {
  const { title = '', format, customFilename, aspectRatio = 'original' } = options;

  if (!svgContent) {
    throw new Error('SVG content is required for export');
  }

  const extension = format === 'svg' ? 'svg' : 'png';
  const filename = customFilename || generateExportFilename(title, extension);

  if (format === 'svg') {
    exportSvg(svgContent, filename);
  } else if (format === 'png') {
    await exportPng(svgContent, filename, aspectRatio);
  } else {
    throw new Error(`Unsupported export format: ${format}`);
  }
};
