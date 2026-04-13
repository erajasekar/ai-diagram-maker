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

/** PDF page orientation (A4) */
export type PdfPageOrientation = 'portrait' | 'landscape';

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
 * Exports plain text content as a downloadable file.
 * Useful for non-binary exports like Mermaid.
 */
export const exportText = (
  textContent: string,
  filename: string,
  mimeType: string = 'text/plain;charset=utf-8'
): void => {
  if (!textContent) {
    throw new Error('No text content provided for export');
  }

  const blob = new Blob([textContent], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

/** Options for the shared SVG-to-PNG renderer */
interface RenderSvgToPngOptions {
  aspectRatio: AspectRatio;
  /** Scale factor for high-DPI (e.g. devicePixelRatio). Default 1. */
  scaleFactor?: number;
  /** Cap output width (for publish). When set, scales down to fit. */
  maxWidth?: number;
  /** Min dimension when using aspect ratio (for export). Default 0. */
  minDimension?: number;
  /** Background fill color for padded canvas areas. Default white. */
  backgroundColor?: string;
}

/**
 * Shared core: Renders SVG to a PNG Blob. Used by both export and publish flows.
 * Runs in the browser (requires DOM and canvas).
 */
async function renderSvgToPngBlob(
  svgContent: string,
  options: RenderSvgToPngOptions
): Promise<Blob> {
  const {
    aspectRatio,
    scaleFactor = 1,
    maxWidth,
    minDimension = 0,
    backgroundColor = 'white',
  } = options;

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

    const aspectRatioConfig = ASPECT_RATIOS.find((r) => r.value === aspectRatio);
    let canvasWidth: number;
    let canvasHeight: number;
    let drawWidth: number;
    let drawHeight: number;

    if (aspectRatioConfig?.ratio) {
      const targetRatio = aspectRatioConfig.ratio;
      const maxDimension = Math.max(width, height, 800);

      if (targetRatio > 1) {
        canvasWidth = maxDimension;
        canvasHeight = maxDimension / targetRatio;
        if (minDimension > 0 && canvasHeight < minDimension) {
          canvasHeight = minDimension;
          canvasWidth = minDimension * targetRatio;
        }
      } else {
        canvasHeight = maxDimension;
        canvasWidth = maxDimension * targetRatio;
        if (minDimension > 0 && canvasWidth < minDimension) {
          canvasWidth = minDimension;
          canvasHeight = minDimension / targetRatio;
        }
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

    if (maxWidth !== undefined && maxWidth > 0 && canvasWidth > maxWidth) {
      const scale = maxWidth / canvasWidth;
      canvasWidth = Math.round(canvasWidth * scale);
      canvasHeight = Math.round(canvasHeight * scale);
      drawWidth = Math.round(drawWidth * scale);
      drawHeight = Math.round(drawHeight * scale);
    } else if (scaleFactor !== 1) {
      canvasWidth = Math.round(canvasWidth * scaleFactor);
      canvasHeight = Math.round(canvasHeight * scaleFactor);
      drawWidth = Math.round(drawWidth * scaleFactor);
      drawHeight = Math.round(drawHeight * scaleFactor);
    } else {
      canvasWidth = Math.round(canvasWidth);
      canvasHeight = Math.round(canvasHeight);
      drawWidth = Math.round(drawWidth);
      drawHeight = Math.round(drawHeight);
    }

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to get canvas context');

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    let processedSvgData = new XMLSerializer().serializeToString(svgElement);
    if (!processedSvgData.includes('xmlns="http://www.w3.org/2000/svg"')) {
      processedSvgData = processedSvgData.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const dataUrl =
      'data:image/svg+xml;base64,' +
      btoa(unescape(encodeURIComponent(processedSvgData)));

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
}

/**
 * Client-side PNG export using canvas.
 * Works well for simple diagrams but may fail for complex ones due to security restrictions.
 *
 * @param svgContent - The SVG content to export
 * @param filename - The filename for the exported PNG
 * @param aspectRatio - The aspect ratio for the output (default: 'original')
 */
export const exportPngClientSide = async (
  svgContent: string,
  filename: string,
  aspectRatio: AspectRatio = 'original',
  backgroundColor?: string
): Promise<void> => {
  const scaleFactor = Math.max(window.devicePixelRatio || 1, 2);
  const blob = await renderSvgToPngBlob(svgContent, {
    aspectRatio,
    scaleFactor,
    minDimension: 400,
    backgroundColor,
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);

  const aspectRatioConfig = ASPECT_RATIOS.find((r) => r.value === aspectRatio);
  console.log(
    `PNG generated (${scaleFactor}x scale) - ${aspectRatioConfig?.label ?? 'Original Size'}`
  );
};

const DEFAULT_PUBLISH_MAX_WIDTH = 2000;

/**
 * Renders SVG to a PNG Blob suitable for publishing (e.g. to /api/diagrams/publish).
 * Caps width at maxWidth to keep file size reasonable; aspect ratio preserved.
 *
 * @param svgContent - The SVG content to render
 * @param maxWidth - Maximum width in pixels (default 2000)
 * @param aspectRatio - The aspect ratio for the output
 * @returns Promise resolving to a PNG Blob
 */
export const getPngBlobForPublish = async (
  svgContent: string,
  maxWidth: number = DEFAULT_PUBLISH_MAX_WIDTH,
  aspectRatio: AspectRatio = 'original',
  backgroundColor?: string
): Promise<Blob> => {
  return renderSvgToPngBlob(svgContent, {
    aspectRatio,
    maxWidth,
    backgroundColor,
  });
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
  aspectRatio: AspectRatio = 'original',
  backgroundColor?: string
): Promise<void> => {
  if (!svgContent) {
    throw new Error('SVG content is required for PNG export');
  }

  const finalFilename = filename || `diagram-${Date.now()}.png`;

  console.log('🖼️ Exporting PNG client-side...');
  await exportPngClientSide(svgContent, finalFilename, aspectRatio, backgroundColor);
  console.log('✅ PNG export successful');
};

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result === 'string') resolve(result);
      else reject(new Error('Failed to read image blob'));
    };
    reader.onerror = () => reject(new Error('Failed to read image blob'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Exports the diagram as a single-page A4 PDF. Renders the SVG to a PNG at the
 * same aspect ratio as the page, then embeds it edge-to-edge on the PDF.
 * Uses a dynamic import of jsPDF so API routes that only import constants stay lean.
 */
export const exportPdf = async (
  svgContent: string,
  filename: string,
  orientation: PdfPageOrientation,
  backgroundColor?: string
): Promise<void> => {
  if (!svgContent) {
    throw new Error('SVG content is required for PDF export');
  }

  const aspectRatio: AspectRatio =
    orientation === 'portrait' ? 'a4-portrait' : 'a4-landscape';
  const scaleFactor = Math.max(window.devicePixelRatio || 1, 2);

  const blob = await renderSvgToPngBlob(svgContent, {
    aspectRatio,
    scaleFactor,
    minDimension: 400,
    backgroundColor,
  });

  const { jsPDF } = await import('jspdf');
  const dataUrl = await readBlobAsDataUrl(blob);

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  pdf.addImage(dataUrl, 'PNG', 0, 0, pageW, pageH);
  pdf.save(filename);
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
