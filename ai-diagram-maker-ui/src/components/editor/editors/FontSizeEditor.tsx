"use client";

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FontSizeSettings } from '@/components/canvas/FontSizeEditor';
import { extractFontSizeSettings } from '@/lib/d2-font-size-utils';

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
            {/* Node Font Size (single input) */}
            <div className="space-y-2">
                <Label htmlFor="node-font-size" className="text-sm font-medium">
                    Node Font Size
                </Label>
                <Input
                    id="node-font-size"
                    type="number"
                    value={nodeFontSize}
                    onChange={(e) => setNodeFontSize(e.target.value)}
                    placeholder="16"
                    min="8"
                    max="72"
                    className="h-9 text-sm w-full"
                />
            </div>

            {/* Edge Font Size (single input + pattern list) */}
            <div className="space-y-2">
                <Label htmlFor="edge-font-size" className="text-sm font-medium">
                    Edge Font Size
                </Label>
                <Input
                    id="edge-font-size"
                    type="number"
                    value={edgeFontSize}
                    onChange={(e) => setEdgeFontSize(e.target.value)}
                    placeholder="14"
                    min="8"
                    max="72"
                    className="h-9 text-sm w-full"
                />
            </div>
        </div>
    );
}
