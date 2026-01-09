"use client";

import { useState, useEffect, useRef } from 'react';
import type { FontSizeEditorProps } from '@/types/font-size';
import { extractFontSizeSettings, detectArrowTypesInCode } from '@/lib/d2-font-size-utils';
import { SimpleInputField } from './components/FormFields';
import { ConnectionTypeFontInput } from './components/ConnectionTypeFontInput';
import { Separator } from '@/components/ui/separator';

export function FontSizeEditor({ d2Code, onSettingsChange }: FontSizeEditorProps) {
    const [nodeFontSize, setNodeFontSize] = useState('16');
    const [forwardFontSize, setForwardFontSize] = useState('14');
    const [backwardFontSize, setBackwardFontSize] = useState('14');
    const [undirectedFontSize, setUndirectedFontSize] = useState('14');
    const [bidirectionalFontSize, setBidirectionalFontSize] = useState('14');
    
    // Track the last extracted values from code to avoid overwriting user edits
    const lastExtractedRef = useRef<{
        nodeFontSize?: string;
        forwardFontSize?: string;
        backwardFontSize?: string;
        undirectedFontSize?: string;
        bidirectionalFontSize?: string;
    }>({});
    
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
        
        // Only update state if the extracted value changed from what we last saw in the code
        // This prevents overwriting user edits when they haven't saved yet
        if (extracted.nodeFontSize && extracted.nodeFontSize !== lastExtractedRef.current.nodeFontSize) {
            setNodeFontSize(extracted.nodeFontSize);
            lastExtractedRef.current.nodeFontSize = extracted.nodeFontSize;
        }
        if (extracted.forwardFontSize && extracted.forwardFontSize !== lastExtractedRef.current.forwardFontSize) {
            setForwardFontSize(extracted.forwardFontSize);
            lastExtractedRef.current.forwardFontSize = extracted.forwardFontSize;
        }
        if (extracted.backwardFontSize && extracted.backwardFontSize !== lastExtractedRef.current.backwardFontSize) {
            setBackwardFontSize(extracted.backwardFontSize);
            lastExtractedRef.current.backwardFontSize = extracted.backwardFontSize;
        }
        if (extracted.undirectedFontSize && extracted.undirectedFontSize !== lastExtractedRef.current.undirectedFontSize) {
            setUndirectedFontSize(extracted.undirectedFontSize);
            lastExtractedRef.current.undirectedFontSize = extracted.undirectedFontSize;
        }
        if (extracted.bidirectionalFontSize && extracted.bidirectionalFontSize !== lastExtractedRef.current.bidirectionalFontSize) {
            setBidirectionalFontSize(extracted.bidirectionalFontSize);
            lastExtractedRef.current.bidirectionalFontSize = extracted.bidirectionalFontSize;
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
                        <label className="text-sm font-medium">Connection Font Size</label>
                        
                        {visibleTypes.forward && (
                            <ConnectionTypeFontInput
                                type="forward"
                                label="Forward"
                                value={forwardFontSize}
                                onChange={setForwardFontSize}
                                placeholder="14"
                            />
                        )}
                        
                        {visibleTypes.backward && (
                            <ConnectionTypeFontInput
                                type="backward"
                                label="Backward"
                                value={backwardFontSize}
                                onChange={setBackwardFontSize}
                                placeholder="14"
                            />
                        )}
                        
                        {visibleTypes.undirected && (
                            <ConnectionTypeFontInput
                                type="undirected"
                                label="Undirected"
                                value={undirectedFontSize}
                                onChange={setUndirectedFontSize}
                                placeholder="14"
                            />
                        )}
                        
                        {visibleTypes.bidirectional && (
                            <ConnectionTypeFontInput
                                type="bidirectional"
                                label="Bidirectional"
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
