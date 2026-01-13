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
    exportDrawio: () => void;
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

    const exportDrawio = useCallback(() => {
        if (!compiledDiagram) {
            console.warn("No compiled diagram data available for Draw.io export");
            return;
        }

        const filename = generateExportFilename(currentDiagramTitle, 'drawio');

        try {
            exportDrawioUtil(compiledDiagram, filename);
        } catch (error) {
            console.error("Failed to export Draw.io:", error);
        }
    }, [compiledDiagram, currentDiagramTitle]);

    return {
        copySuccess,
        copyD2Code,
        exportSvg,
        exportPng,
        exportDrawio
    };
};
