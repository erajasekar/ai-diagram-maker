"use client";

import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

export interface FontSizeSettings {
    nodeFontSize: string;
    edgeFontSize: string;
    enableNodeFontSize: boolean;
    enableEdgeFontSize: boolean;
}

interface FontSizeEditorProps {
    isOpen: boolean;
    onClose: () => void;
    onApply: (settings: FontSizeSettings) => void;
    currentSettings?: FontSizeSettings;
}

export const FontSizeEditor = ({
    isOpen,
    onClose,
    onApply,
    currentSettings
}: FontSizeEditorProps) => {
    const [nodeFontSize, setNodeFontSize] = useState(currentSettings?.nodeFontSize || '16');
    const [edgeFontSize, setEdgeFontSize] = useState(currentSettings?.edgeFontSize || '14');
    const [enableNodeFontSize, setEnableNodeFontSize] = useState(currentSettings?.enableNodeFontSize ?? false);
    const [enableEdgeFontSize, setEnableEdgeFontSize] = useState(currentSettings?.enableEdgeFontSize ?? false);

    if (!isOpen) return null;

    const handleApply = () => {
        onApply({
            nodeFontSize,
            edgeFontSize,
            enableNodeFontSize,
            enableEdgeFontSize
        });
        onClose();
    };

    const handleReset = () => {
        setNodeFontSize('16');
        setEdgeFontSize('14');
        setEnableNodeFontSize(false);
        setEnableEdgeFontSize(false);
    };

    return (
        <div className="absolute bottom-4 left-20 w-80 bg-background rounded-lg shadow-lg border border-border p-4 z-50">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold">Font Size Settings</h3>
                <Button
                    onClick={onClose}
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                >
                    <X className="h-4 w-4" />
                </Button>
            </div>

            {/* Node Font Size */}
            <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="enable-node-font"
                        checked={enableNodeFontSize}
                        onChange={(e) => setEnableNodeFontSize(e.target.checked)}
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
                            onChange={(e) => setNodeFontSize(e.target.value)}
                            placeholder="16"
                            min="8"
                            max="72"
                            className="h-8 text-sm"
                        />
                        <p className="text-xs text-muted-foreground">
                            Applies to all nodes: <code className="bg-muted px-1 rounded">**: &#123; style.font-size: {nodeFontSize} &#125;</code>
                        </p>
                    </div>
                )}
            </div>

            <Separator className="my-4" />

            {/* Edge Font Size */}
            <div className="space-y-3 mb-4">
                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="enable-edge-font"
                        checked={enableEdgeFontSize}
                        onChange={(e) => setEnableEdgeFontSize(e.target.checked)}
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
                            onChange={(e) => setEdgeFontSize(e.target.value)}
                            placeholder="14"
                            min="8"
                            max="72"
                            className="h-8 text-sm"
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

            <Separator className="my-4" />

            {/* Action Buttons */}
            <div className="flex gap-2">
                <Button
                    onClick={handleReset}
                    variant="outline"
                    size="sm"
                    className="flex-1"
                >
                    Reset
                </Button>
                <Button
                    onClick={handleApply}
                    size="sm"
                    className="flex-1"
                >
                    Apply
                </Button>
            </div>
        </div>
    );
};
