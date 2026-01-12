/**
 * Hook for D2 export functionality (SVG, PNG, Draw.io, clipboard)
 * Handles all export and copy operations
 */

import { useState, useCallback } from 'react';
import { exportSvg as exportSvgUtil, exportPng as exportPngUtil, generateExportFilename, type AspectRatio } from '@/lib/diagram-export';

interface UseD2ExportProps {
    compiledSvg: string;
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
        if (!compiledSvg) return;

        try {
            // Dynamic import to avoid loading drawio dependencies unless needed
            const { exportDiagramAsDrawio } = await import('@/lib/drawio');
            await exportDiagramAsDrawio(compiledSvg, currentDiagramTitle);
        } catch (error) {
            console.error("Failed to export Draw.io:", error);
        }
    }, [compiledSvg, currentDiagramTitle]);

    return {
        copySuccess,
        copyD2Code,
        exportSvg,
        exportPng,
        exportDrawio
    };
};
