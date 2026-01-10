"use client";

import { useState, useEffect } from 'react';
import type { FontSizeEditorProps } from '@/types/font-size';
import { extractFontSizeSettings, detectArrowTypesInCode } from '@/lib/d2-font-size-utils';
import { SimpleInputField } from './components/FormFields';
import { Label } from '@/components/ui/label';
import { ConnectionTypeFontInput } from './components/ConnectionTypeFontInput';
import { Separator } from '@/components/ui/separator';

export function FontSizeEditor({ d2Code, onSettingsChange }: FontSizeEditorProps) {
    const [nodeFontSize, setNodeFontSize] = useState('16');
    const [forwardFontSize, setForwardFontSize] = useState('14');
    const [backwardFontSize, setBackwardFontSize] = useState('14');
    const [undirectedFontSize, setUndirectedFontSize] = useState('14');
    const [bidirectionalFontSize, setBidirectionalFontSize] = useState('14');

    // Detect which connection types exist in the code
    const [visibleTypes, setVisibleTypes] = useState({
        forward: false,
        backward: false,
        undirected: false,
        bidirectional: false,
    });

    // Extract existing font size settings from D2 code and detect arrow types
    useEffect(() => {
        const extracted = extractFontSizeSettings(d2Code);

        // Update state with extracted values from saved code
        // Only update if extracted value exists (to preserve defaults when nothing is saved)
        if (extracted.nodeFontSize) {
            setNodeFontSize(extracted.nodeFontSize);
        }
        if (extracted.forwardFontSize) {
            setForwardFontSize(extracted.forwardFontSize);
        }
        if (extracted.backwardFontSize) {
            setBackwardFontSize(extracted.backwardFontSize);
        }
        if (extracted.undirectedFontSize) {
            setUndirectedFontSize(extracted.undirectedFontSize);
        }
        if (extracted.bidirectionalFontSize) {
            setBidirectionalFontSize(extracted.bidirectionalFontSize);
        }

        // Detect which arrow types are present in the code
        const detectedTypes = detectArrowTypesInCode(d2Code);
        setVisibleTypes(detectedTypes);
    }, [d2Code]);

    // Call onSettingsChange when user changes values
    useEffect(() => {
        onSettingsChange({
            nodeFontSize,
            forwardFontSize,
            backwardFontSize,
            undirectedFontSize,
            bidirectionalFontSize,
            enableNodeFontSize: !!nodeFontSize,
            enableForwardFontSize: !!forwardFontSize && visibleTypes.forward,
            enableBackwardFontSize: !!backwardFontSize && visibleTypes.backward,
            enableUndirectedFontSize: !!undirectedFontSize && visibleTypes.undirected,
            enableBidirectionalFontSize: !!bidirectionalFontSize && visibleTypes.bidirectional,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [nodeFontSize, forwardFontSize, backwardFontSize, undirectedFontSize, bidirectionalFontSize, visibleTypes]);

    const hasAnyConnection = visibleTypes.forward || visibleTypes.backward || visibleTypes.undirected || visibleTypes.bidirectional;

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

                        {visibleTypes.forward && (
                            <ConnectionTypeFontInput
                                type="forward"
                                value={forwardFontSize}
                                onChange={setForwardFontSize}
                                placeholder="14"
                            />
                        )}

                        {visibleTypes.backward && (
                            <ConnectionTypeFontInput
                                type="backward"
                                value={backwardFontSize}
                                onChange={setBackwardFontSize}
                                placeholder="14"
                            />
                        )}

                        {visibleTypes.undirected && (
                            <ConnectionTypeFontInput
                                type="undirected"
                                value={undirectedFontSize}
                                onChange={setUndirectedFontSize}
                                placeholder="14"
                            />
                        )}

                        {visibleTypes.bidirectional && (
                            <ConnectionTypeFontInput
                                type="bidirectional"
                                value={bidirectionalFontSize}
                                onChange={setBidirectionalFontSize}
                                placeholder="14"
                            />
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
