"use client";

import { useState, useEffect } from 'react';
import type { FontSizeEditorProps } from '@/types/font-size';
import { extractFontSizeSettings, detectArrowTypesInCode } from '@/lib/d2-font-size-utils';
import { SimpleInputField } from './components/FormFields';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

export function FontSizeEditor({ d2Code, onSettingsChange }: FontSizeEditorProps) {
    const [nodeFontSize, setNodeFontSize] = useState('16');
    const [connectionFontSize, setConnectionFontSize] = useState('14');

    useEffect(() => {
        const extracted = extractFontSizeSettings(d2Code);
        if (extracted.nodeFontSize) {
            setNodeFontSize(extracted.nodeFontSize);
        }
        if (extracted.connectionFontSize) {
            setConnectionFontSize(extracted.connectionFontSize);
        }
    }, [d2Code]);

    useEffect(() => {
        const types = detectArrowTypesInCode(d2Code);
        const hasAnyConnection = types.forward || types.backward || types.undirected || types.bidirectional;

        onSettingsChange({
            nodeFontSize,
            connectionFontSize,
            enableNodeFontSize: !!nodeFontSize,
            enableConnectionFontSize: !!connectionFontSize && hasAnyConnection,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nodeFontSize, connectionFontSize]);

    const hasAnyConnection = (() => {
        const types = detectArrowTypesInCode(d2Code);
        return types.forward || types.backward || types.undirected || types.bidirectional;
    })();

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

            {hasAnyConnection && (
                <>
                    <Separator />
                    <div className="space-y-4">
                        <Label className="text-xs text-foreground">Connection Font Size</Label>
                        <SimpleInputField
                            id="connection-font-size"
                            value={connectionFontSize}
                            onChange={setConnectionFontSize}
                            placeholder="14"
                            type="number"
                        />
                    </div>
                </>
            )}
        </div>
    );
}
