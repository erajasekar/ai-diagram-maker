/**
 * D2 Widget Panel Header Component
 */

"use client";

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { D2Element } from '@/lib/d2-parser/types';

interface D2WidgetPanelHeaderProps {
    element: D2Element;
    onClose: () => void;
}

const ELEMENT_TYPE_LABELS: Record<string, string> = {
    field: 'Edit Field',
    node: 'Edit Node',
    edge: 'Edit Connection',
    markdown: 'Edit Markdown',
};

export function D2WidgetPanelHeader({ element, onClose }: D2WidgetPanelHeaderProps) {
    return (
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-semibold text-sm">
                {ELEMENT_TYPE_LABELS[element.type] || 'Edit Element'}
            </h3>
            <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={onClose}
            >
                <X className="h-4 w-4" />
            </Button>
        </div>
    );
}
