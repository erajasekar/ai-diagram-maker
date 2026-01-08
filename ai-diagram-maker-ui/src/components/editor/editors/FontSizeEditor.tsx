"use client";

import { useState, useEffect } from 'react';
import type { FontSizeSettings } from '@/types/font-size';
import { extractFontSizeSettings } from '@/lib/d2-font-size-utils';
import { SimpleInputField } from './components/FormFields';

interface FontSizeEditorProps {
    d2Code: string;
    onSettingsChange: (settings: FontSizeSettings) => void;
}

export function FontSizeEditor({ d2Code, onSettingsChange }: FontSizeEditorProps) {
    const [nodeFontSize, setNodeFontSize] = useState('16');
    const [edgeFontSize, setEdgeFontSize] = useState('14');

    // Extract existing font size settings from D2 code
    useEffect(() => {
        const extracted = extractFontSizeSettings(d2Code);
        if (extracted.nodeFontSize) {
            setNodeFontSize(extracted.nodeFontSize);
        }
        if (extracted.edgeFontSize) {
            setEdgeFontSize(extracted.edgeFontSize);
        }
    }, [d2Code]);

    // Call onSettingsChange when user changes values
    useEffect(() => {
        onSettingsChange({
            nodeFontSize,
            edgeFontSize,
            enableNodeFontSize: !!nodeFontSize,
            enableEdgeFontSize: !!edgeFontSize,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nodeFontSize, edgeFontSize]);

    return (
        <div className="space-y-4">
            <SimpleInputField
                id="node-font-size"
                label="Shape Font Size"
                value={nodeFontSize}
                onChange={setNodeFontSize}
                placeholder="16"
                type="number"
            />
            <SimpleInputField
                id="edge-font-size"
                label="Connection Font Size"
                value={edgeFontSize}
                onChange={setEdgeFontSize}
                placeholder="14"
                type="number"
            />
        </div>
    );
}
