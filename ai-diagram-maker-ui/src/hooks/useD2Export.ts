/**
 * Hook for D2 export functionality (SVG, PNG, Draw.io, clipboard)
 * Handles all export and copy operations
 */

import { useState, useCallback } from 'react';
import {
    exportSvg as exportSvgUtil,
    exportPng as exportPngUtil,
    exportDrawio as exportDrawioUtil,
    generateExportFilename,
    type AspectRatio
} from '@/lib/diagram-export';
import type { D2Diagram } from '@/types/drawio';
import { compileD2ClientSide } from '@/lib/d2-client-compiler';

interface UseD2ExportProps {
    compiledSvg: string;
    compiledDiagram?: D2Diagram | null;
    currentDiagramTitle: string;
    currentD2Code: string;
    editableD2Code: string;
}

interface UseD2ExportReturn {
    copySuccess: boolean;
    copyD2Code: (viewMode: "chat" | "code") => Promise<void>;
    exportSvg: () => void;
    exportPng: (aspectRatio?: AspectRatio) => Promise<void>;
    exportDrawio: () => Promise<void>;
}

export const useD2Export = ({
    compiledSvg,
    compiledDiagram,
    currentDiagramTitle,
    currentD2Code,
    editableD2Code
}: UseD2ExportProps): UseD2ExportReturn => {
    const [copySuccess, setCopySuccess] = useState<boolean>(false);

    const copyD2Code = useCallback(async (viewMode: "chat" | "code") => {
        const codeToCopy = viewMode === "code" ? editableD2Code : currentD2Code;
        if (!codeToCopy) return;

        try {
            await navigator.clipboard.writeText(codeToCopy);
            setCopySuccess(true);
            setTimeout(() => setCopySuccess(false), 2000);
        } catch (error) {
            console.error("Failed to copy D2 code:", error);
        }
    }, [editableD2Code, currentD2Code]);

    const exportSvg = useCallback(() => {
        if (!compiledSvg) return;

        const filename = generateExportFilename(currentDiagramTitle, 'svg');
        exportSvgUtil(compiledSvg, filename);
    }, [compiledSvg, currentDiagramTitle]);

    const exportPng = useCallback(async (aspectRatio: AspectRatio = 'original') => {
        if (!compiledSvg) return;

        const filename = generateExportFilename(currentDiagramTitle, 'png');

        try {
            await exportPngUtil(compiledSvg, filename, aspectRatio);
        } catch (error) {
            console.error("Failed to export PNG:", error);
        }
    }, [compiledSvg, currentDiagramTitle]);

    const exportDrawio = useCallback(async () => {
        const d2CodeToCompile = editableD2Code || currentD2Code;
        
        if (!d2CodeToCompile) {
            console.warn("No D2 code available for Draw.io export");
            return;
        }

        const filename = generateExportFilename(currentDiagramTitle, 'drawio');

        // Check if this is a class diagram (contains "shape: class")
        const isClassDiagram = d2CodeToCompile.includes('shape: class');

        try {
            // For class diagrams, use existing compilation to preserve positioning
            // For other diagrams, recompile with dagre layout for consistent rendering
            if (isClassDiagram && compiledDiagram) {
                console.log('📊 Using existing compiled diagram for class diagram export...');
                exportDrawioUtil(compiledDiagram, filename);
                return;
            }

            const result = await compileD2ClientSide(d2CodeToCompile, false, true);

            if (result.error || !result.diagram) {
                console.error("Failed to compile D2 for Draw.io export:", result.error);
                // Fallback to existing diagram if available
                if (compiledDiagram) {
                    console.log('⚠️ Using existing compiled diagram as fallback');
                    exportDrawioUtil(compiledDiagram, filename);
                }
                return;
            }

            exportDrawioUtil(result.diagram, filename);
        } catch (error) {
            console.error("Failed to export Draw.io:", error);
        }
    }, [compiledDiagram, currentDiagramTitle, editableD2Code, currentD2Code]);

    return {
        copySuccess,
        copyD2Code,
        exportSvg,
        exportPng,
        exportDrawio
    };
};
