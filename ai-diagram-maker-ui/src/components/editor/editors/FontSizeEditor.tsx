"use client";

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import type { FontSizeSettings } from '@/components/canvas/FontSizeEditor';
import { extractFontSizeSettings } from '@/lib/d2-font-size-utils';

interface FontSizeEditorProps {
    d2Code: string;
    onSettingsChange: (settings: FontSizeSettings) => void;
}

export function FontSizeEditor({ d2Code, onSettingsChange }: FontSizeEditorProps) {
    const [nodeFontSize, setNodeFontSize] = useState('16');
    const [edgeFontSize, setEdgeFontSize] = useState('14');
    const [enableNodeFontSize, setEnableNodeFontSize] = useState(false);
    const [enableEdgeFontSize, setEnableEdgeFontSize] = useState(false);

    // Extract existing font size settings from D2 code
    useEffect(() => {
        const extracted = extractFontSizeSettings(d2Code);
        if (extracted.enableNodeFontSize !== undefined) {
            setEnableNodeFontSize(extracted.enableNodeFontSize);
        }
        if (extracted.nodeFontSize) {
            setNodeFontSize(extracted.nodeFontSize);
        }
        if (extracted.enableEdgeFontSize !== undefined) {
            setEnableEdgeFontSize(extracted.enableEdgeFontSize);
        }
        if (extracted.edgeFontSize) {
            setEdgeFontSize(extracted.edgeFontSize);
        }
    }, [d2Code]);

    // Only call onSettingsChange when user changes a value

    return (
        <div className="space-y-4">
            {/* Node Font Size */}
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="enable-node-font"
                        checked={enableNodeFontSize}
                        onChange={(e) => {
                            setEnableNodeFontSize(e.target.checked);
                            onSettingsChange({
                                nodeFontSize,
                                edgeFontSize,
                                enableNodeFontSize: e.target.checked,
                                enableEdgeFontSize,
                            });
                        }}
                        className="h-4 w-4 rounded border-gray-300"
                    />
                    <Label htmlFor="enable-node-font" className="text-sm font-medium cursor-pointer">
                        Node Font Size
                    </Label>
                </div>
                {enableNodeFontSize && (
                    <div className="space-y-2 pl-6">
                        <Label htmlFor="node-font-size" className="text-xs text-muted-foreground">
                            Size (px)
                        </Label>
                        <Input
                            id="node-font-size"
                            type="number"
                            value={nodeFontSize}
                            onChange={(e) => {
                                setNodeFontSize(e.target.value);
                                onSettingsChange({
                                    nodeFontSize: e.target.value,
                                    edgeFontSize,
                                    enableNodeFontSize,
                                    enableEdgeFontSize,
                                });
                            }}
                            placeholder="16"
                            min="8"
                            max="72"
                            className="h-9 text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            Applies to all nodes: <code className="bg-muted px-1 rounded">**: &#123; style.font-size: {nodeFontSize} &#125;</code>
                        </p>
                    </div>
                )}
            </div>

            <Separator />

            {/* Edge Font Size */}
            <div className="space-y-3">
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="enable-edge-font"
                        checked={enableEdgeFontSize}
                        onChange={(e) => {
                            setEnableEdgeFontSize(e.target.checked);
                            onSettingsChange({
                                nodeFontSize,
                                edgeFontSize,
                                enableNodeFontSize,
                                enableEdgeFontSize: e.target.checked,
                            });
                        }}
                        className="h-4 w-4 rounded border-gray-300"
                    />
                    <Label htmlFor="enable-edge-font" className="text-sm font-medium cursor-pointer">
                        Edge Font Size
                    </Label>
                </div>
                {enableEdgeFontSize && (
                    <div className="space-y-2 pl-6">
                        <Label htmlFor="edge-font-size" className="text-xs text-muted-foreground">
                            Size (px)
                        </Label>
                        <Input
                            id="edge-font-size"
                            type="number"
                            value={edgeFontSize}
                            onChange={(e) => {
                                setEdgeFontSize(e.target.value);
                                onSettingsChange({
                                    nodeFontSize,
                                    edgeFontSize: e.target.value,
                                    enableNodeFontSize,
                                    enableEdgeFontSize,
                                });
                            }}
                            placeholder="14"
                            min="8"
                            max="72"
                            className="h-9 text-sm"
                        />
                        <div className="text-xs text-muted-foreground space-y-1">
                            <p>Applies to all edge patterns:</p>
                            <code className="block bg-muted px-1 rounded text-[10px]">(* -&gt; *)[*]: &#123; style.font-size: {edgeFontSize} &#125;</code>
                            <code className="block bg-muted px-1 rounded text-[10px]">(* -&gt; *.*)[*]: &#123; style.font-size: {edgeFontSize} &#125;</code>
                            <code className="block bg-muted px-1 rounded text-[10px]">(*.* -&gt; *)[*]: &#123; style.font-size: {edgeFontSize} &#125;</code>
                            <code className="block bg-muted px-1 rounded text-[10px]">(*.* -&gt; *.*)[*]: &#123; style.font-size: {edgeFontSize} &#125;</code>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
