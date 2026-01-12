'use client';

import { parseSvgToIntermediateModel } from './svg-parser';
import { convertToMxGraphModel, generateMxGraphXml } from './mxgraph-generator';
import { MX_FILE_METADATA } from '@/lib/constants/drawio-constants';
import { sanitizeFilename } from '@/lib/diagram-export';

/**
 * Compress and base64 encode XML content for .drawio format
 */
async function compressAndEncodeXml(xmlContent: string): Promise<string> {
    try {
        // Dynamic import to avoid issues with bundlers
        const pako = (await import('pako')).default;

        // Convert string to Uint8Array
        const encoder = new TextEncoder();
        const data = encoder.encode(xmlContent);

        // Compress using deflate (zlib)
        const compressed = pako.deflate(data);

        // Convert to base64
        let binary = '';
        const len = compressed.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(compressed[i]);
        }

        return btoa(binary);
    } catch (error) {
        console.error('Failed to compress XML:', error);
        throw new Error('Failed to compress diagram data');
    }
}

/**
 * Generate a unique diagram ID
 */
function generateDiagramId(): string {
    return Math.random().toString(36).substring(2, 15) +
        Math.random().toString(36).substring(2, 15);
}

/**
 * Create .drawio file content with metadata
 */
function createDrawioFileContent(
    compressedDiagram: string,
    diagramName: string,
    diagramId: string
): string {
    const timestamp = new Date().toISOString();

    const mxfile = `<?xml version="1.0" encoding="UTF-8"?>
<mxfile host="${MX_FILE_METADATA.host}" modified="${timestamp}" agent="${MX_FILE_METADATA.agent}" etag="${diagramId}" version="${MX_FILE_METADATA.version}" type="${MX_FILE_METADATA.type}">
  <diagram id="${diagramId}" name="${diagramName}">
    ${compressedDiagram}
  </diagram>
</mxfile>`;

    return mxfile;
}

/**
 * Download file to user's computer
 */
function downloadFile(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

/**
 * Export SVG diagram as editable .drawio file
 * 
 * @param svgContent - The SVG content to export
 * @param filename - Optional custom filename (without extension)
 * @returns Promise that resolves when export is complete
 */
export async function exportDrawio(
    svgContent: string,
    filename?: string
): Promise<void> {
    if (!svgContent) {
        throw new Error('SVG content is required for Draw.io export');
    }

    console.log('🎨 Starting Draw.io export...');

    try {
        // Step 1: Parse SVG to intermediate model
        console.log('📊 Parsing SVG...');
        const intermediateModel = parseSvgToIntermediateModel(svgContent);

        console.log(`✓ Found ${intermediateModel.nodes.length} nodes and ${intermediateModel.edges.length} edges`);

        // Step 2: Convert to mxGraphModel
        console.log('🔄 Converting to mxGraph format...');
        const mxGraphModel = convertToMxGraphModel(intermediateModel);

        // Step 3: Generate XML
        console.log('📝 Generating XML...');
        const xmlContent = generateMxGraphXml(mxGraphModel);

        // Step 4: Compress and encode
        console.log('🗜️ Compressing diagram data...');
        const compressedData = await compressAndEncodeXml(xmlContent);

        // Step 5: Create .drawio file content
        const diagramId = generateDiagramId();
        const diagramName = filename ? sanitizeFilename(filename) : 'Diagram';
        const drawioContent = createDrawioFileContent(compressedData, diagramName, diagramId);

        // Step 6: Download file
        const finalFilename = `${diagramName}.drawio`;
        console.log(`💾 Downloading ${finalFilename}...`);
        downloadFile(drawioContent, finalFilename);

        console.log('✅ Draw.io export successful!');
    } catch (error) {
        console.error('❌ Draw.io export failed:', error);
        throw error;
    }
}

/**
 * Export with custom title (for better integration with existing export system)
 */
export async function exportDiagramAsDrawio(
    svgContent: string,
    title?: string
): Promise<void> {
    const filename = title || `diagram-${Date.now()}`;
    await exportDrawio(svgContent, filename);
}
